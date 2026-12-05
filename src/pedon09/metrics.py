"""Regression metrics in target units; errors are prediction minus observation."""
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score, median_absolute_error


def regression_metrics(y, prediction) -> dict[str, float]:
    mse = mean_squared_error(y, prediction)
    return {"mae": float(mean_absolute_error(y, prediction)), "mse": float(mse),
            "rmse": float(np.sqrt(mse)), "r2": float(r2_score(y, prediction)),
            "median_ae": float(median_absolute_error(y, prediction)),
            "mean_signed_error": float(np.mean(np.asarray(prediction) - np.asarray(y)))}
