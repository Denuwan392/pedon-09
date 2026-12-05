"""Shared schema, paths and reproducibility settings."""
from pathlib import Path
import tomllib
import os

ROOT = Path(__file__).resolve().parents[2]
with (ROOT / "configs/default.toml").open("rb") as stream:
    CONFIG = tomllib.load(stream)
SEED = CONFIG["project"]["random_seed"]
FEATURES = ["DEM_N", "Slope_d_N", "SAGA_WI_N", "Rainfal_N", "Temp_N",
            "Temp_Min_N", "Temp_Max_N", "VPD_N", "Modis_N"]
TARGET = "TC1"
LABELS = ["Elevation", "Slope angle", "SAGA wetness index", "Mean annual rainfall",
          "Annual mean temperature", "Annual minimum temperature",
          "Annual maximum temperature", "Vapour pressure deficit (source label)",
          "MODIS enhanced vegetation index"]
UNITS = ["m", "degrees", "dimensionless", "mm/year", "°C", "°C", "°C", "kPa", "dimensionless"]
PROCESSED = ROOT / "data/processed"
# Isolate reproduction runs from the published frozen experiment.
OUTPUT_ROOT = ROOT / os.environ.get("PEDON_OUTPUT_DIR", ".")
REPORTS = OUTPUT_ROOT / "reports"
MODELS = OUTPUT_ROOT / "models"

