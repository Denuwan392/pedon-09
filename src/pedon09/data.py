"""Prepare the published table without altering the author's sampling partitions."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from pandas.api.types import is_numeric_dtype

from pedon09.settings import FEATURES, LABELS, UNITS, TARGET, ROOT, PROCESSED


def checksum(path: Path) -> str:
    """Return a streaming SHA-256 checksum."""
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def save_json(path: Path, value: dict | list) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False, allow_nan=False) + "\n")


def validate_table(frame: pd.DataFrame, require_target: bool = True) -> None:
    """Reject missing columns, nonnumeric values, infinity and invalid targets."""
    columns = FEATURES + ([TARGET] if require_target else [])
    missing = set(columns) - set(frame.columns)
    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")
    if frame.empty or frame.columns.duplicated().any():
        raise ValueError("Empty table or duplicate column names")
    for column in columns:
        if not is_numeric_dtype(frame[column]) or frame[column].dtype == bool:
            raise ValueError(f"{column} must be numeric")
        values = frame[column].to_numpy(dtype=float)
        if np.isinf(values).any():
            raise ValueError(f"{column} contains infinity")
        if np.isnan(values).all():
            raise ValueError(f"{column} is entirely missing")
    if require_target and (frame[TARGET].isna().any() or not frame[TARGET].between(0, 100).all()):
        raise ValueError("TC1 must be observed and within 0–100 percent")


def load_split(split: str) -> pd.DataFrame:
    if split not in {"calibration", "evaluation"}:
        raise ValueError("Unknown split")
    frame = pd.read_csv(PROCESSED / f"{split}.csv")
    validate_table(frame)
    return frame


def prepare(source_dir: Path) -> dict:
    """Read source values, normalize split labels and publish lossless CSV tables."""
    workbook = source_dir / "Mapping_SC_dataset_20210911.xlsx"
    frame = pd.read_excel(workbook, sheet_name="Mappling_SC_dataset_20210911")
    abbreviations = pd.read_excel(workbook, sheet_name="Abbreviations")
    validate_table(frame)
    expected = {"Zone", "X", "Y", "Sample_status", "pH", TARGET, *FEATURES}
    if set(frame.columns) != expected or len(frame) != 987:
        raise ValueError("Source differs from verified V3 schema; inspect before proceeding")
    if frame.duplicated().any():
        raise ValueError("Exact duplicate source records require manual investigation")
    statuses = frame.Sample_status.str.strip().str.lower()
    if not statuses.isin(["cal", "addi", "val"]).all():
        raise ValueError("Unknown original sampling status")
    frame.insert(0, "sample_id", [f"SL-{i:04d}" for i in range(1, len(frame) + 1)])
    frame["source_excel_row"] = np.arange(2, len(frame) + 2)
    frame["split"] = np.where(statuses == "val", "evaluation", "calibration")
    cal = frame[frame.split == "calibration"]
    evaluation = frame[frame.split == "evaluation"]
    if len(cal) != 888 or len(evaluation) != 99:
        raise ValueError("Unexpected partition sizes")
    overlap = set(map(tuple, cal[["X", "Y"]].values)) & set(map(tuple, evaluation[["X", "Y"]].values))
    if overlap:
        raise ValueError("Coordinate overlap across original partitions")
    PROCESSED.mkdir(parents=True, exist_ok=True)
    for name, part in [("calibration", cal), ("evaluation", evaluation)]:
        part.to_csv(PROCESSED / f"{name}.csv", index=False, float_format="%.15g")
    dictionary = []
    for name, label, unit in zip(FEATURES, LABELS, UNITS):
        dictionary.append({"column": name, "description": label, "unit": unit,
                           "role": "predictor", "unit_source": "Original article Table 1"})
    for name, description, unit, role in [
        (TARGET, "Topsoil total carbon concentration, 0–15 cm", "% dry soil mass", "target"),
        ("X", "Source X coordinate; CRS not supplied", "unverified source units", "grouping only"),
        ("Y", "Source Y coordinate; CRS not supplied", "unverified source units", "grouping only"),
        ("Zone", "D: Dry; I: Intermediate; W: Wet", "category", "metadata"),
        ("Sample_status", "Original label, preserved including case and whitespace", "category", "partition metadata"),
        ("pH", "Laboratory soil pH; excluded to restrict inputs to environmental covariates", "pH", "unused"),
        ("sample_id", "Stable identifier derived from source row order", "identifier", "metadata"),
        ("source_excel_row", "Original worksheet row including header", "row number", "provenance"),
        ("split", "Normalized original sampling partition", "category", "partition metadata"),
    ]:
        dictionary.append({"column": name, "description": description, "unit": unit, "role": role, "unit_source": "Workbook / original article"})
    pd.DataFrame(dictionary).to_csv(PROCESSED / "data_dictionary.csv", index=False)
    abbreviations.to_csv(PROCESSED / "source_abbreviations.csv", index=False)
    metadata = {
        "doi": "10.17632/dnw2v82r8y.3", "license": "CC-BY-4.0", "source_sha256": checksum(workbook),
        "source_file": workbook.name, "sheet": "Mappling_SC_dataset_20210911",
        "counts": {"calibration": len(cal), "evaluation": len(evaluation)},
        "features": FEATURES, "target": TARGET, "coordinate_crs": None,
        "raw_status_counts": frame.Sample_status.value_counts().to_dict(),
        "missing_counts": frame.isna().sum().to_dict(),
        "exact_duplicate_rows": 0, "duplicate_coordinate_rows": int(frame.duplicated(["X", "Y"]).sum()),
        "cross_partition_coordinate_overlap": len(overlap),
        "processed_sha256": {name: checksum(PROCESSED / f"{name}.csv") for name in ["calibration", "evaluation"]},
        "decisions": ["No observations removed or targets transformed", "Covariates already in workbook; no raster extraction",
                      "Keep distinct observations sharing coordinates; group together during CV", "No pH, coordinates, zone or identifiers used as predictors"],
    }
    save_json(PROCESSED / "metadata.json", metadata)
    return metadata


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, default=ROOT / "data/raw")
    args = parser.parse_args()
    print(json.dumps(prepare(args.source_dir), indent=2))


if __name__ == "__main__":
    main()
