import numpy as np
import pandas as pd
import pytest

from pedon09.data import load_split, validate_table
from pedon09.settings import ROOT, FEATURES, TARGET


def test_source_measurements_and_partitions_preserved() -> None:
    source = pd.read_excel(ROOT / "data/raw/Mapping_SC_dataset_20210911.xlsx")
    cal, evaluation = load_split("calibration"), load_split("evaluation")
    assert (len(cal), len(evaluation)) == (888, 99)
    assert set(cal.sample_id).isdisjoint(evaluation.sample_id)
    combined = pd.concat([cal, evaluation]).sort_values("source_excel_row")
    np.testing.assert_allclose(combined[FEATURES + [TARGET, "X", "Y", "pH"]],
                               source[FEATURES + [TARGET, "X", "Y", "pH"]], rtol=1e-12)
    assert evaluation.Sample_status.str.lower().str.strip().eq("val").all()
    assert cal.Sample_status.str.lower().str.strip().isin(["cal", "addi"]).all()


@pytest.mark.parametrize("fault", ["missing_column", "string", "infinity", "missing_target", "negative_target"])
def test_invalid_schema_rejected(fault: str) -> None:
    frame = load_split("calibration").head(2).copy()
    if fault == "missing_column":
        frame = frame.drop(columns=FEATURES[0])
    elif fault == "string":
        frame[FEATURES[0]] = "bad"
    elif fault == "infinity":
        frame[FEATURES[0]] = np.inf
    elif fault == "missing_target":
        frame[TARGET] = np.nan
    else:
        frame[TARGET] = -1
    with pytest.raises(ValueError):
        validate_table(frame)
