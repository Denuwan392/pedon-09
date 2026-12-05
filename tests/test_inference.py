import numpy as np
import pytest

from pedon09.data import load_split
from pedon09.inference import load_model, predict, validate_inputs
from pedon09.settings import FEATURES


@pytest.fixture(scope="module")
def model_and_selection():
    return load_model()


def test_saved_model_and_native_explanations(model_and_selection) -> None:
    model, selection = model_and_selection
    frame = load_split("calibration")
    prediction = model.predict(frame)
    assert np.isfinite(prediction).all()
    ebm = model.named_steps["model"]
    contributions = ebm.eval_terms(model.named_steps["preprocess"].transform(frame))
    np.testing.assert_allclose(prediction, ebm.intercept_ + contributions.sum(axis=1), atol=1e-10)
    values = frame.iloc[0][FEATURES].to_dict()
    result = predict(values, model, selection)
    reordered = predict(dict(reversed(list(values.items()))), model, selection)
    assert result["prediction"] == reordered["prediction"]
    assert result["prediction"] == pytest.approx(result["reconstructed"], abs=1e-10)


@pytest.mark.parametrize("bad", [np.nan, np.inf, "27", None, True])
def test_invalid_numbers_rejected(model_and_selection, bad) -> None:
    _, selection = model_and_selection
    values = load_split("calibration").iloc[0][FEATURES].to_dict()
    values["Temp_N"] = bad
    with pytest.raises(ValueError):
        validate_inputs(values, selection["input_bounds"])


def test_missing_extra_and_inconsistent_inputs(model_and_selection) -> None:
    _, selection = model_and_selection
    values = load_split("calibration").iloc[0][FEATURES].to_dict()
    for wrong in [{k: v for k, v in values.items() if k != "DEM_N"}, {**values, "TC1": 2},
                  {**values, "Temp_Min_N": 50}, {**values, "Rainfal_N": -1}]:
        with pytest.raises(ValueError):
            validate_inputs(wrong, selection["input_bounds"])


def test_ood_input_is_flagged(model_and_selection) -> None:
    model, selection = model_and_selection
    values = load_split("calibration").iloc[0][FEATURES].to_dict()
    values["Rainfal_N"] = selection["input_bounds"]["Rainfal_N"]["max"] + 100
    assert predict(values, model, selection)["warnings"]


def test_tampered_model_rejected(tmp_path) -> None:
    path = tmp_path / "untrusted.joblib"
    path.write_bytes(b"not a model")
    with pytest.raises(ValueError, match="checksum"):
        load_model(path)
