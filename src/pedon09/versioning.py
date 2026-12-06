"""Lightweight model-release metadata loader (no separate model registry)."""
import json
import os
from functools import lru_cache

from pedon09.settings import MODELS


@lru_cache(maxsize=1)
def load_release_metadata() -> dict:
    """Load frozen model-release metadata and enrich with runtime deployment env."""
    release = json.loads((MODELS / "release.json").read_text())
    return {
        **release,
        "container_image_tag": os.environ.get("PEDON_IMAGE_TAG", "local"),
        "container_image_digest": os.environ.get("PEDON_IMAGE_DIGEST", "unavailable"),
        "deployment_revision": os.environ.get("K_REVISION", "local"),
        "cloud_service": os.environ.get("K_SERVICE", "local"),
    }
