import numpy as np
from sklearn.dummy import DummyRegressor

from pedon09.data import load_split
from pedon09.preprocessing import build_pipeline, validation_folds, coordinate_groups
from pedon09.settings import FEATURES, TARGET


def test_group_folds_have_no_overlap() -> None:
    frame = load_split("calibration")
    groups = coordinate_groups(frame)
    held_out = []
    for train, valid in validation_folds(frame):
        assert set(groups[train]).isdisjoint(groups[valid])
        held_out.extend(valid)
    assert sorted(held_out) == list(range(len(frame)))


def test_preprocessing_is_fold_local_and_orders_columns() -> None:
    frame = load_split("calibration")
    train, valid = validation_folds(frame)[0]
    pipeline = build_pipeline(DummyRegressor(), scale=True)
    pipeline.fit(frame.iloc[train], frame.iloc[train][TARGET])
    transform = pipeline.named_steps["preprocess"]
    numeric = transform.named_transformers_["numeric"]
    np.testing.assert_allclose(numeric.named_steps["impute"].statistics_, frame.iloc[train][FEATURES].median())
    assert list(transform.transform(frame.iloc[valid]).columns) == FEATURES
    np.testing.assert_allclose(pipeline.predict(frame.iloc[valid]), pipeline.predict(frame.iloc[valid][list(reversed(frame.columns))]))
    assert TARGET not in transform.get_feature_names_out()
