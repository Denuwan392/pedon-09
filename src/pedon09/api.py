"""Production-oriented FastAPI model-serving service for PEDON-09."""
from contextlib import asynccontextmanager
import math
import time
from typing import Literal
import uuid

from fastapi import FastAPI, HTTPException, Request
import pandas as pd
from pydantic import BaseModel, ConfigDict, Field, field_validator

from pedon09.inference import load_model, predict
from pedon09.logging_utils import get_structured_logger, log_inference_event
from pedon09.settings import REPORTS
from pedon09.versioning import load_release_metadata

logger = get_structured_logger()


class EnvironmentalInputs(BaseModel):
    """Nine verified environmental covariates for Sri Lankan paddy soil carbon estimation."""

    model_config = ConfigDict(extra="forbid")

    DEM_N: float = Field(..., description="Elevation (m)")
    Slope_d_N: float = Field(..., description="Slope angle (degrees)")
    SAGA_WI_N: float = Field(..., description="SAGA wetness index (dimensionless)")
    Rainfal_N: float = Field(..., description="Mean annual rainfall (mm/year)")
    Temp_N: float = Field(..., description="Annual mean temperature (°C)")
    Temp_Min_N: float = Field(..., description="Annual minimum temperature (°C)")
    Temp_Max_N: float = Field(..., description="Annual maximum temperature (°C)")
    VPD_N: float = Field(..., description="Vapour pressure deficit, source label (kPa)")
    Modis_N: float = Field(..., description="MODIS enhanced vegetation index (dimensionless)")

    @field_validator("*", mode="before")
    @classmethod
    def reject_bool_and_non_finite(cls, value):
        if isinstance(value, bool):
            raise ValueError("Boolean values are not valid numeric inputs")
        if isinstance(value, str):
            raise ValueError("String values are not valid numeric inputs")
        try:
            numeric = float(value)
        except (TypeError, ValueError) as exc:
            raise ValueError("Input must be a finite number") from exc
        if not math.isfinite(numeric):
            raise ValueError("Input must be a finite number")
        return numeric


class PredictResponse(BaseModel):
    request_id: str
    model_name: str
    model_version: str
    prediction: float
    units: str = "% dry soil mass"
    warnings: list[str]


class ContributionItem(BaseModel):
    term: str
    contribution: float
    kind: Literal["feature", "interaction"]


class ExplainResponse(BaseModel):
    request_id: str
    model_name: str
    model_version: str
    prediction: float
    intercept: float
    reconstructed: float
    units: str = "% dry soil mass"
    contributions: list[ContributionItem]
    warnings: list[str]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str


class ReadyResponse(BaseModel):
    status: Literal["ready"]
    model_name: str
    model_version: str
    model_artifact_sha256: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.ready = False
    pipeline, selection = load_model()
    release = load_release_metadata()
    if release["model_artifact_sha256"] != selection["selected_model_sha256"]:
        raise RuntimeError("Release metadata checksum does not match frozen selection")
    app.state.pipeline = pipeline
    app.state.selection = selection
    app.state.release = release
    app.state.metrics = pd.read_csv(REPORTS / "independent_metrics.csv").to_dict(orient="records")
    app.state.importance = pd.read_csv(REPORTS / "global_importance.csv").to_dict(orient="records")
    app.state.ready = True
    yield
    app.state.ready = False


app = FastAPI(
    title="PEDON-09 Model Serving API",
    description=(
        "Explainable Boosting Machine (EBM) inference and native additive explanation service "
        "for topsoil total carbon concentration (%) in Sri Lankan paddy ecosystems."
    ),
    version="1.0.0",
    lifespan=lifespan,
)


def _request_id(request: Request) -> str:
    return request.headers.get("X-Request-ID") or uuid.uuid4().hex


@app.get("/health", response_model=HealthResponse, tags=["Operations"])
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="pedon-09-api")


@app.get("/ready", response_model=ReadyResponse, tags=["Operations"])
def ready(request: Request) -> ReadyResponse:
    if not getattr(request.app.state, "ready", False):
        raise HTTPException(status_code=503, detail="Model artifact is not loaded")
    release = request.app.state.release
    return ReadyResponse(
        status="ready",
        model_name=release["model_name"],
        model_version=release["model_version"],
        model_artifact_sha256=release["model_artifact_sha256"],
    )


@app.get("/model/info", tags=["Model Metadata"])
def model_info(request: Request) -> dict:
    if not getattr(request.app.state, "ready", False):
        raise HTTPException(status_code=503, detail="Model artifact is not loaded")
    return {
        **request.app.state.release,
        "features": request.app.state.selection["features"],
        "input_bounds": request.app.state.selection["input_bounds"],
    }


@app.get("/model/metrics", tags=["Model Metadata"])
def model_metrics(request: Request) -> dict:
    if not getattr(request.app.state, "ready", False):
        raise HTTPException(status_code=503, detail="Model artifact is not loaded")
    release = request.app.state.release
    return {
        "model_name": release["model_name"],
        "model_version": release["model_version"],
        "recorded_evaluation_metrics": release["recorded_evaluation_metrics"],
        "comparators": request.app.state.metrics,
    }


@app.get("/model/importance", tags=["Model Metadata"])
def model_importance(request: Request) -> dict:
    if not getattr(request.app.state, "ready", False):
        raise HTTPException(status_code=503, detail="Model artifact is not loaded")
    release = request.app.state.release
    return {
        "model_name": release["model_name"],
        "model_version": release["model_version"],
        "terms": request.app.state.importance,
    }


def _run_inference(request: Request, payload: EnvironmentalInputs, endpoint: str) -> tuple[str, dict, dict]:
    request_id = _request_id(request)
    if not getattr(request.app.state, "ready", False):
        raise HTTPException(status_code=503, detail="Model artifact is not loaded")
    release = request.app.state.release
    started = time.perf_counter()
    try:
        result = predict(
            payload.model_dump(),
            pipeline=request.app.state.pipeline,
            selection=request.app.state.selection,
        )
    except ValueError as exc:
        duration_ms = (time.perf_counter() - started) * 1000
        log_inference_event(
            logger,
            request_id=request_id,
            model_version=release["model_version"],
            endpoint=endpoint,
            duration_ms=duration_ms,
            success=False,
            http_status=422,
            error_type="ValidationError",
        )
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        duration_ms = (time.perf_counter() - started) * 1000
        log_inference_event(
            logger,
            request_id=request_id,
            model_version=release["model_version"],
            endpoint=endpoint,
            duration_ms=duration_ms,
            success=False,
            http_status=500,
            error_type=type(exc).__name__,
        )
        raise HTTPException(status_code=500, detail="Internal inference error") from exc

    duration_ms = (time.perf_counter() - started) * 1000
    log_inference_event(
        logger,
        request_id=request_id,
        model_version=release["model_version"],
        endpoint=endpoint,
        duration_ms=duration_ms,
        success=True,
        http_status=200,
        ood_warning=bool(result["warnings"]),
        warning_count=len(result["warnings"]),
    )
    return request_id, release, result


@app.post("/predict", response_model=PredictResponse, tags=["Inference"])
def predict_endpoint(request: Request, payload: EnvironmentalInputs) -> PredictResponse:
    request_id, release, result = _run_inference(request, payload, "/predict")
    return PredictResponse(
        request_id=request_id,
        model_name=release["model_name"],
        model_version=release["model_version"],
        prediction=result["prediction"],
        warnings=result["warnings"],
    )


@app.post("/explain", response_model=ExplainResponse, tags=["Inference"])
def explain_endpoint(request: Request, payload: EnvironmentalInputs) -> ExplainResponse:
    request_id, release, result = _run_inference(request, payload, "/explain")
    return ExplainResponse(
        request_id=request_id,
        model_name=release["model_name"],
        model_version=release["model_version"],
        prediction=result["prediction"],
        intercept=result["intercept"],
        reconstructed=result["reconstructed"],
        contributions=[ContributionItem(**item) for item in result["contributions"]],
        warnings=result["warnings"],
    )
