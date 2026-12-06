import asyncio
import json

import pytest

from pedon09.api import app
from pedon09.data import load_split
from pedon09.inference import load_model
from pedon09.settings import FEATURES


def _asgi_call(method: str, path: str, body: dict | None = None) -> tuple[int, dict]:
    """Invoke the FastAPI ASGI app in-process without requiring socket port binding."""

    async def _run():
        raw_body = json.dumps(body).encode("utf-8") if body is not None else b""
        headers = [(b"content-type", b"application/json")] if body is not None else []
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": method.upper(),
            "scheme": "http",
            "path": path,
            "raw_path": path.encode("ascii"),
            "query_string": b"",
            "headers": headers,
            "client": ("127.0.0.1", 0),
            "server": ("testserver", 80),
        }
        sent = False
        status_code = 500
        chunks: list[bytes] = []

        async def receive():
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": raw_body, "more_body": False}
            return {"type": "http.disconnect"}

        async def send(message):
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
            elif message["type"] == "http.response.body":
                chunks.append(message.get("body", b""))

        async with app.router.lifespan_context(app):
            await app(scope, receive, send)
        return status_code, json.loads(b"".join(chunks).decode("utf-8"))

    return asyncio.run(_run())


def test_health_ready_and_metadata_endpoints() -> None:
    _, selection = load_model()

    status, health = _asgi_call("GET", "/health")
    assert status == 200
    assert health == {"status": "ok", "service": "pedon-09-api"}

    status, ready = _asgi_call("GET", "/ready")
    assert status == 200
    assert ready["status"] == "ready"
    assert ready["model_name"] == selection["selected_ebm"]
    assert ready["model_artifact_sha256"] == selection["selected_model_sha256"]

    status, info = _asgi_call("GET", "/model/info")
    assert status == 200
    assert info["model_version"] == "1.0.0"
    assert info["features"] == FEATURES
    assert info["cloud_platform"] in {"local", "azure-container-apps", "google-cloud-run"}

    status, metrics = _asgi_call("GET", "/model/metrics")
    assert status == 200
    rec = metrics["recorded_evaluation_metrics"]
    assert rec["rmse"] == pytest.approx(1.3732783847658456, abs=1e-6)
    assert rec["r2"] == pytest.approx(0.6106350079890894, abs=1e-6)

    status, importance = _asgi_call("GET", "/model/importance")
    assert status == 200
    assert len(importance["terms"]) == 12

    status, openapi = _asgi_call("GET", "/openapi.json")
    assert status == 200
    assert "/predict" in openapi["paths"]
    assert "/explain" in openapi["paths"]


def test_predict_and_explain_sl0001_regression() -> None:
    import sys
    from pedon09.settings import ROOT

    sys.path.insert(0, str(ROOT / "scripts"))
    from smoke_test import EXPECTED_MODEL_SHA256, EXPECTED_SL0001_PREDICTION, SL0001_PAYLOAD

    _, selection = load_model()
    assert selection["selected_model_sha256"] == EXPECTED_MODEL_SHA256

    calibration = load_split("calibration")
    sl0001 = calibration.loc[calibration["sample_id"] == "SL-0001", FEATURES].iloc[0].to_dict()
    payload = {k: float(v) for k, v in sl0001.items()}
    assert payload == pytest.approx(SL0001_PAYLOAD, rel=1e-12, abs=1e-12)

    status, pred_data = _asgi_call("POST", "/predict", payload)
    assert status == 200
    assert pred_data["prediction"] == pytest.approx(EXPECTED_SL0001_PREDICTION, abs=1e-6)
    assert pred_data["warnings"] == []
    assert pred_data["request_id"]

    status, exp_data = _asgi_call("POST", "/explain", payload)
    assert status == 200
    assert exp_data["prediction"] == pytest.approx(pred_data["prediction"], abs=1e-12)
    total = exp_data["intercept"] + sum(item["contribution"] for item in exp_data["contributions"])
    assert total == pytest.approx(exp_data["prediction"], abs=1e-10)
    assert len(exp_data["contributions"]) == 12


def test_ood_warning_and_invalid_inputs() -> None:
    _, selection = load_model()
    calibration = load_split("calibration")
    base_payload = {k: float(v) for k, v in calibration.iloc[0][FEATURES].to_dict().items()}

    ood_payload = {**base_payload, "Rainfal_N": selection["input_bounds"]["Rainfal_N"]["max"] + 100.0}
    status, ood_data = _asgi_call("POST", "/predict", ood_payload)
    assert status == 200
    assert len(ood_data["warnings"]) >= 1

    invalid_payloads = [
        {k: v for k, v in base_payload.items() if k != "DEM_N"},
        {**base_payload, "TC1": 2.5},
        {**base_payload, "Temp_N": True},
        {**base_payload, "Temp_Min_N": 50.0},
        {**base_payload, "Rainfal_N": -10.0},
    ]
    for bad in invalid_payloads:
        status, _ = _asgi_call("POST", "/predict", bad)
        assert status == 422
