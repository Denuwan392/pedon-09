"""Validated inference and exact native EBM additive explanations."""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from pedon09.data import checksum
from pedon09.settings import FEATURES, MODELS


def load_model(path: Path | None = None):
    """Load only the project's trusted, checksum-verified trained artifact."""
    path = path or MODELS / "selected_ebm.joblib"
    selection = json.loads((MODELS / "selection.json").read_text())
    if checksum(path) != selection["selected_model_sha256"]:
        raise ValueError("Model checksum does not match the frozen selection")
    model = joblib.load(path)
    return model, selection


def validate_inputs(values: dict, bounds: dict) -> tuple[pd.DataFrame, list[str]]:
    """Require all nine original covariates; reject invalid numbers and warn on OOD."""
    if set(values) != set(FEATURES):
        raise ValueError(f"Provide exactly these features: {', '.join(FEATURES)}")
    for name, value in values.items():
        if isinstance(value, (bool, str)) or not isinstance(value, (int, float, np.number)) or not np.isfinite(value):
            raise ValueError(f"{name} must be a finite number")
    if not values["Temp_Min_N"] <= values["Temp_N"] <= values["Temp_Max_N"]:
        raise ValueError("Minimum temperature must not exceed mean or maximum temperature")
    for name in ["Rainfal_N", "Slope_d_N", "VPD_N"]:
        if values[name] < 0:
            raise ValueError(f"{name} cannot be negative")
    if values["Slope_d_N"] > 90 or not -1 <= values["Modis_N"] <= 1:
        raise ValueError("Slope must be at most 90 degrees and EVI between -1 and 1")
    warnings = [f"{name}: outside calibration range [{bounds[name]['min']:.4g}, {bounds[name]['max']:.4g}]"
                for name in FEATURES if not bounds[name]["min"] <= values[name] <= bounds[name]["max"]]
    return pd.DataFrame([[float(values[name]) for name in FEATURES]], columns=FEATURES), warnings


def explain_prediction(pipeline, frame: pd.DataFrame) -> dict:
    """Return per-term contributions in percentage points, including interactions."""
    if len(frame) != 1:
        raise ValueError("Local explanation requires one observation")
    ebm = pipeline.named_steps["model"]
    transformed = pipeline.named_steps["preprocess"].transform(frame)
    contributions = np.asarray(ebm.eval_terms(transformed))[0]
    base = float(np.asarray(ebm.intercept_).item())
    prediction = float(pipeline.predict(frame)[0])
    reconstructed = base + float(contributions.sum())
    if not np.isfinite(prediction) or not np.isclose(prediction, reconstructed, atol=1e-10, rtol=1e-10):
        raise RuntimeError("Native contribution reconstruction failed")
    return {"prediction": prediction, "intercept": base, "reconstructed": reconstructed,
            "contributions": [{"term": name, "contribution": float(value),
                               "kind": "interaction" if len(indices) > 1 else "feature"}
                              for name, value, indices in zip(ebm.term_names_, contributions, ebm.term_features_)]}


def predict(values: dict, pipeline=None, selection=None) -> dict:
    if pipeline is None or selection is None:
        pipeline, selection = load_model()
    frame, warnings = validate_inputs(values, selection["input_bounds"])
    result = explain_prediction(pipeline, frame)
    if not 0 <= result["prediction"] <= 100:
        warnings.append("Prediction is outside the physical concentration range; do not use it.")
    return {**result, "warnings": warnings}
