"""Lightweight model-release metadata loader (no separate model registry)."""
import json
import os
from functools import lru_cache

from pedon09.settings import MODELS


def _detect_cloud_platform() -> str:
    if os.environ.get("CONTAINER_APP_NAME") or os.environ.get("CONTAINER_APP_REVISION"):
        return "azure-container-apps"
    if os.environ.get("K_SERVICE") or os.environ.get("K_REVISION"):
        return "google-cloud-run"
    return "local"


@lru_cache(maxsize=1)
def load_release_metadata() -> dict:
    """Load frozen model-release metadata and enrich with runtime deployment env."""
    release = json.loads((MODELS / "release.json").read_text())
    return {
        **release,
        "container_image_tag": os.environ.get("PEDON_IMAGE_TAG", "local"),
        "container_image_digest": os.environ.get("PEDON_IMAGE_DIGEST", "unavailable"),
        "deployment_revision": (
            os.environ.get("CONTAINER_APP_REVISION")
            or os.environ.get("K_REVISION")
            or "local"
        ),
        "cloud_service": (
            os.environ.get("CONTAINER_APP_NAME")
            or os.environ.get("K_SERVICE")
            or "local"
        ),
        "cloud_platform": _detect_cloud_platform(),
    }
