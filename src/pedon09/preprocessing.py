"""Fold-local transformations and shared coordinate-block validation."""
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import GroupKFold

from pedon09.settings import FEATURES, CONFIG


def coordinate_groups(frame: pd.DataFrame) -> np.ndarray:
    """Group in the original coordinate plane; do not infer a physical CRS."""
    xy = frame[["X", "Y"]].to_numpy(dtype=float)
    if not np.isfinite(xy).all():
        raise ValueError("Finite source coordinates required for grouped CV")
    blocks = np.floor(xy / CONFIG["validation"]["coordinate_block_width"]).astype(int)
    return np.array([f"{x}_{y}" for x, y in blocks])


def validation_folds(frame: pd.DataFrame) -> list[tuple[np.ndarray, np.ndarray]]:
    groups = coordinate_groups(frame)
    splitter = GroupKFold(n_splits=CONFIG["validation"]["folds"])
    return list(splitter.split(frame, groups=groups))


def build_pipeline(estimator, features: list[str] | None = None, scale: bool = False) -> Pipeline:
    """Select and order explicit columns; fit medians/scaling inside each fold."""
    transformations = [("impute", SimpleImputer(strategy="median", keep_empty_features=True))]
    if scale:
        transformations.append(("scale", StandardScaler()))
    columns = ColumnTransformer(
        [("numeric", Pipeline(transformations), features or FEATURES)],
        remainder="drop", verbose_feature_names_out=False,
    ).set_output(transform="pandas")
    return Pipeline([("preprocess", columns), ("model", estimator)])
