"""Structured JSON logging for Cloud Run / Cloud Logging."""
from datetime import datetime, timezone
import json
import logging
import sys


def get_structured_logger(name: str = "pedon09.api") -> logging.Logger:
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(logging.Formatter("%(message)s"))
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
        logger.propagate = False
    return logger


def log_inference_event(
    logger: logging.Logger,
    *,
    request_id: str,
    model_version: str,
    endpoint: str,
    duration_ms: float,
    success: bool,
    http_status: int,
    ood_warning: bool = False,
    warning_count: int = 0,
    error_type: str | None = None,
) -> None:
    """Emit structured operational metadata without logging raw feature payloads."""
    payload = {
        "severity": "INFO" if success else ("WARNING" if http_status < 500 else "ERROR"),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "request_id": request_id,
        "model_version": model_version,
        "endpoint": endpoint,
        "duration_ms": round(duration_ms, 3),
        "success": success,
        "http_status": http_status,
        "ood_warning": ood_warning,
        "warning_count": warning_count,
    }
    if error_type is not None:
        payload["error_type"] = error_type
    logger.info(json.dumps(payload, ensure_ascii=False))
