"""One locked independent evaluation after calibration-only model selection."""
import json
import time

import joblib
import mlflow
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from pedon09.data import load_split, checksum, save_json
from pedon09.eda import style, save_figure
from pedon09.metrics import regression_metrics
from pedon09.preprocessing import coordinate_groups
from pedon09.settings import MODELS, REPORTS, PROCESSED, FEATURES, TARGET, SEED
from pedon09.tracking import configure_tracking


def bootstrap_intervals(y: np.ndarray, prediction: np.ndarray, groups: np.ndarray) -> dict:
    """Resample coordinate blocks, conditional on fixed models, for 95% intervals."""
    rng = np.random.default_rng(SEED)
    unique = np.unique(groups)
    indices = [np.flatnonzero(groups == group) for group in unique]
    errors = prediction - y
    mae, rmse = [], []
    for _ in range(1000):
        sampled = np.concatenate([indices[i] for i in rng.integers(0, len(unique), len(unique))])
        mae.append(np.abs(errors[sampled]).mean())
        rmse.append(np.sqrt(np.mean(errors[sampled] ** 2)))
    return {"mae_ci_low": float(np.quantile(mae, .025)), "mae_ci_high": float(np.quantile(mae, .975)),
            "rmse_ci_low": float(np.quantile(rmse, .025)), "rmse_ci_high": float(np.quantile(rmse, .975))}


def main() -> None:
    selection_path = MODELS / "selection.json"
    if not selection_path.exists():
        raise RuntimeError("Complete calibration-only training and freeze selection first")
    selected = json.loads(selection_path.read_text())
    manifest = json.loads((MODELS / "training_manifest.json").read_text())
    signatures = {"selection_sha256": checksum(selection_path),
                  "evaluation_sha256": checksum(PROCESSED / "evaluation.csv"),
                  "calibration_sha256": checksum(PROCESSED / "calibration.csv")}
    existing = REPORTS / "evaluation_manifest.json"
    if existing.exists():
        recorded = json.loads(existing.read_text())
        if any(recorded[key] != value for key, value in signatures.items()):
            raise RuntimeError("Evaluation inputs changed after the study was frozen")
        print("Evaluation already recorded for these exact inputs; returning saved results.")
        print(pd.read_csv(REPORTS / "independent_metrics.csv").to_string(index=False))
        return
    if selected["dataset_sha256"] != signatures["calibration_sha256"]:
        raise RuntimeError("Calibration dataset changed after training")
    for name in selected["finalists"]:
        if checksum(MODELS / f"{name}.joblib") != manifest["models"][name]["sha256"]:
            raise RuntimeError(f"Changed finalist artifact: {name}")
    style()
    configure_tracking()
    (REPORTS / "tables").mkdir(parents=True, exist_ok=True)
    evaluation = load_split("evaluation")  # First independent target access for model assessment.
    y = evaluation[TARGET].to_numpy()
    rows, all_predictions = [], []
    groups = coordinate_groups(evaluation)
    for name in selected["finalists"]:
        pipeline = joblib.load(MODELS / f"{name}.joblib")
        prediction = pipeline.predict(evaluation)
        timings = []
        for _ in range(20):
            started = time.perf_counter()
            pipeline.predict(evaluation.iloc[:1])
            timings.append((time.perf_counter() - started) * 1000)
        result = {"model": name, **regression_metrics(y, prediction),
                  **bootstrap_intervals(y, prediction, groups),
                  "fit_seconds": manifest["models"][name]["fit_seconds"],
                  "inference_ms_median": float(np.median(timings)),
                  "artifact_bytes": manifest["models"][name]["artifact_bytes"]}
        rows.append(result)
        predictions = evaluation[["sample_id", "Zone", "X", "Y", TARGET]].copy()
        predictions["model"] = name
        predictions["predicted"] = prediction
        predictions["residual"] = prediction - y
        all_predictions.append(predictions)
        with mlflow.start_run(run_id=manifest["models"][name]["run_id"]):
            mlflow.log_metrics({f"independent_{k}": v for k, v in result.items() if k != "model"})
            mlflow.log_param("evaluation_sha256", signatures["evaluation_sha256"])
        fig, axes = plt.subplots(1, 3, figsize=(14, 4))
        axes[0].scatter(y, prediction, alpha=.65, s=22)
        low, high = min(y.min(), prediction.min()), max(y.max(), prediction.max())
        axes[0].plot([low, high], [low, high], "--", color="#a76b46")
        axes[0].set(xlabel="Observed total carbon (%)", ylabel="Predicted total carbon (%)")
        axes[1].hist(prediction - y, bins=20, edgecolor="white")
        axes[1].axvline(0, color="#a76b46", linestyle="--")
        axes[1].set(xlabel="Prediction − observation (percentage points)", ylabel="Count")
        axes[2].scatter(prediction, prediction - y, alpha=.65, s=22)
        axes[2].axhline(0, color="#a76b46", linestyle="--")
        axes[2].set(xlabel="Predicted total carbon (%)", ylabel="Prediction − observation (pp)")
        fig.suptitle(f"Independent evaluation · {name} · n = {len(y)}")
        save_figure(fig, f"evaluation_{name}")
    metrics = pd.DataFrame(rows)
    metrics.to_csv(REPORTS / "independent_metrics.csv", index=False)
    predictions = pd.concat(all_predictions)
    predictions.to_csv(REPORTS / "independent_predictions.csv", index=False)
    cv = pd.read_csv(REPORTS / "cv_results.csv")
    comparison = metrics.merge(cv, on="model")
    comparison.to_csv(REPORTS / "model_comparison.csv", index=False)
    fig, axes = plt.subplots(1, 2, figsize=(13, 5))
    ordered = comparison.sort_values("cv_rmse_mean")
    axes[0].barh(ordered.model, ordered.cv_rmse_mean, xerr=ordered.cv_rmse_std, color="#426b50")
    axes[0].set(xlabel="RMSE (percentage points); error bars = fold SD", title="Calibration coordinate-block CV")
    axes[1].barh(ordered.model, ordered.rmse, color="#a76b46")
    axes[1].set(xlabel="RMSE (percentage points)", title="Independent evaluation · n = 99")
    save_figure(fig, "model_comparison")
    cal = load_split("calibration")
    # Descriptive comparisons only after final model choices have been frozen.
    shift = []
    for column in FEATURES + [TARGET]:
        shift.append({"column": column, "calibration_mean": float(cal[column].mean()),
                      "evaluation_mean": float(evaluation[column].mean()),
                      "calibration_std": float(cal[column].std()),
                      "evaluation_std": float(evaluation[column].std())})
    pd.DataFrame(shift).to_csv(REPORTS / "tables/split_comparison.csv", index=False)
    evaluation.describe().to_csv(REPORTS / "tables/evaluation_descriptive.csv")
    fig, ax = plt.subplots(figsize=(7, 4))
    bins = np.linspace(0, max(cal[TARGET].max(), y.max()), 25)
    ax.hist(cal[TARGET], bins=bins, density=True, alpha=.55, label="Calibration")
    ax.hist(y, bins=bins, density=True, alpha=.55, label="Independent evaluation")
    ax.set(xlabel="Total carbon (%)", ylabel="Density", title="Post-selection distribution comparison")
    ax.legend()
    save_figure(fig, "split_carbon_distributions")
    save_json(existing, {**signatures, "finalists": selected["finalists"], "rows": len(evaluation),
                        "selection_frozen_before_evaluation": True, "bootstrap_replicates": 1000,
                        "bootstrap_groups": len(np.unique(groups)),
                        "bootstrap_limitations": "Approximate source-coordinate block bootstrap, not design-weighted; no training uncertainty or guarantee of independent blocks."})
    with mlflow.start_run(run_id=manifest["models"][selected["selected_ebm"]]["run_id"]):
        mlflow.log_artifact(str(REPORTS / "model_comparison.csv"), "evaluation")
        mlflow.log_artifacts(str(REPORTS / "figures"), "figures")
    print(metrics[["model", "mae", "rmse", "r2", "mean_signed_error"]].to_string(index=False))


if __name__ == "__main__":
    main()
