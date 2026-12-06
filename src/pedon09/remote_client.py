"""HTTP client for remote Cloud Run FastAPI inference and explanations."""
import math
import os

import requests


def resolve_api_url(secrets=None) -> str | None:
    """Return configured remote API URL from env or Streamlit secrets, or None for local mode."""
    env_url = os.environ.get("PEDON_API_URL", "").strip()
    if env_url:
        return env_url.rstrip("/")
    if secrets is not None:
        try:
            secret_url = str(secrets.get("PEDON_API_URL", "")).strip()
            if secret_url:
                return secret_url.rstrip("/")
        except Exception:
            return None
    return None


def fetch_remote_status(api_url: str, timeout: float = 5.0) -> dict:
    """Query /ready and /model/info on the remote FastAPI service."""
    base = api_url.rstrip("/")
    try:
        ready_resp = requests.get(f"{base}/ready", timeout=timeout)
        ready_resp.raise_for_status()
        info_resp = requests.get(f"{base}/model/info", timeout=timeout)
        info_resp.raise_for_status()
        ready_data = ready_resp.json()
        info_data = info_resp.json()
    except requests.Timeout as exc:
        raise RuntimeError(f"Remote API status check timed out after {timeout:.0f}s") from exc
    except requests.RequestException as exc:
        raise RuntimeError(f"Remote API unavailable: {exc}") from exc
    except ValueError as exc:
        raise RuntimeError("Remote API returned invalid JSON for status check") from exc

    return {
        "status": ready_data.get("status", "unknown"),
        "model_name": info_data.get("model_name", ready_data.get("model_name", "unknown")),
        "model_version": info_data.get("model_version", ready_data.get("model_version", "unknown")),
        "deployment_revision": info_data.get("deployment_revision", "unknown"),
        "model_artifact_sha256": info_data.get("model_artifact_sha256", ""),
    }


def predict_remote(values: dict, api_url: str, timeout: float = 10.0) -> dict:
    """Call POST /explain on the remote FastAPI service and validate the response."""
    base = api_url.rstrip("/")
    payload = {k: float(v) for k, v in values.items()}
    try:
        response = requests.post(f"{base}/explain", json=payload, timeout=timeout)
    except requests.Timeout as exc:
        raise RuntimeError(f"Remote prediction timed out after {timeout:.0f}s. Local fallback is disabled.") from exc
    except requests.RequestException as exc:
        raise RuntimeError(f"Remote prediction failed ({exc}). Local fallback is disabled.") from exc

    if response.status_code == 422:
        try:
            detail = response.json().get("detail", "Invalid input values")
        except ValueError:
            detail = "Invalid input values"
        raise ValueError(f"Remote API rejected inputs: {detail}")
    if response.status_code >= 400:
        raise RuntimeError(f"Remote API error (HTTP {response.status_code}). Local fallback is disabled.")

    try:
        data = response.json()
    except ValueError as exc:
        raise RuntimeError("Remote API returned invalid JSON") from exc

    required = {"prediction", "intercept", "reconstructed", "contributions", "warnings"}
    if not required.issubset(data):
        raise RuntimeError("Remote API response is missing required explanation fields")

    prediction = float(data["prediction"])
    intercept = float(data["intercept"])
    reconstructed = float(data["reconstructed"])
    contrib_sum = sum(float(item["contribution"]) for item in data["contributions"])
    if not (
        math.isfinite(prediction)
        and math.isfinite(reconstructed)
        and math.isclose(prediction, reconstructed, abs_tol=1e-10, rel_tol=1e-10)
        and math.isclose(prediction, intercept + contrib_sum, abs_tol=1e-10, rel_tol=1e-10)
    ):
        raise RuntimeError("Remote API explanation failed additive reconstruction check")

    return {
        "prediction": prediction,
        "intercept": intercept,
        "reconstructed": reconstructed,
        "contributions": data["contributions"],
        "warnings": list(data["warnings"]),
        "model_version": data.get("model_version", "unknown"),
        "request_id": data.get("request_id", ""),
    }
