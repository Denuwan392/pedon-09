"""Calibration-only model comparison, EBM tuning and frozen final model fitting."""
import argparse
import json
import time
from importlib.metadata import version

import joblib
import mlflow
import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from interpret.glassbox import ExplainableBoostingRegressor

from pedon09.data import load_split, checksum, save_json
from pedon09.metrics import regression_metrics
from pedon09.preprocessing import build_pipeline, validation_folds, coordinate_groups
from pedon09.settings import FEATURES, TARGET, SEED, REPORTS, MODELS, PROCESSED, ROOT
from pedon09.tracking import configure_tracking, git_commit


def candidates(stage: str) -> dict:
    """A bounded, declared candidate set; all EBM parameters verified in 0.6.10."""
    result = {}
    if stage in {"baselines", "all"}:
        result.update({
            "dummy": build_pipeline(DummyRegressor(strategy="mean")),
            "linear": build_pipeline(LinearRegression(), scale=True),
            "random_forest": build_pipeline(RandomForestRegressor(
                n_estimators=300, min_samples_leaf=2, max_features=1.0, n_jobs=2, random_state=SEED)),
        })
    if stage in {"ebm", "all"}:
        common = dict(random_state=SEED, n_jobs=2, outer_bags=4, max_rounds=3000,
                      early_stopping_rounds=100, smoothing_rounds=200,
                      interaction_smoothing_rounds=100, max_interaction_bins=32)
        specifications = {
            "ebm_initial": dict(interactions=3, max_bins=256, learning_rate=.04, max_leaves=2, min_samples_leaf=4),
            "ebm_additive_1": dict(interactions=0, max_bins=128, learning_rate=.02, max_leaves=2, min_samples_leaf=4),
            "ebm_additive_2": dict(interactions=0, max_bins=256, learning_rate=.04, max_leaves=3, min_samples_leaf=8),
            "ebm_interactions_1": dict(interactions=3, max_bins=128, learning_rate=.02, max_leaves=2, min_samples_leaf=8),
            "ebm_interactions_2": dict(interactions=5, max_bins=256, learning_rate=.02, max_leaves=3, min_samples_leaf=8),
            "ebm_interactions_3": dict(interactions=3, max_bins=128, learning_rate=.04, max_leaves=3, min_samples_leaf=12),
        }
        for name, params in specifications.items():
            result[name] = build_pipeline(ExplainableBoostingRegressor(**common, **params))
        # Predeclared redundancy ablation; never prompted by independent outcomes.
        reduced = [f for f in FEATURES if f not in {"Temp_Min_N", "Temp_Max_N"}]
        result["ebm_reduced_temperatures"] = build_pipeline(
            ExplainableBoostingRegressor(**common, **specifications["ebm_initial"]), features=reduced)
    return result


def train(stage: str) -> None:
    if (REPORTS / "evaluation_manifest.json").exists():
        raise RuntimeError("Independent evaluation already exists. Archive the complete experiment before a new training study; do not retune using its outcomes.")
    frame = load_split("calibration")  # Deliberately no evaluation-table reader here.
    folds = validation_folds(frame)
    y = frame[TARGET]
    REPORTS.mkdir(parents=True, exist_ok=True)
    MODELS.mkdir(parents=True, exist_ok=True)
    configure_tracking()
    dataset_hash = checksum(PROCESSED / "calibration.csv")
    code_hash = checksum(ROOT / "src/pedon09/train.py")
    split_frame = frame[["sample_id"]].copy()
    split_frame["group"] = coordinate_groups(frame)
    split_frame["fold"] = -1
    for fold, (_, valid) in enumerate(folds):
        split_frame.loc[valid, "fold"] = fold
    split_frame.to_csv(REPORTS / "cv_assignments.csv", index=False)
    records, summaries, model_info = [], [], {}
    for name, pipeline in candidates(stage).items():
        print(f"Cross-validating {name}", flush=True)
        params = pipeline.named_steps["model"].get_params()
        with mlflow.start_run(run_name=name) as run:
            mlflow.log_params({"model": name, "random_seed": SEED, "dataset_sha256": dataset_hash,
                               "git_commit": git_commit(), "training_code_sha256": code_hash,
                               "validation": "5-fold GroupKFold; 25000 source-coordinate-unit blocks"})
            mlflow.log_dict(params, "parameters.json")
            # Log individual parameters for convenient filtering in the MLflow UI.
            mlflow.log_params({f"model_{k}": str(v)[:250] for k, v in params.items()})
            oof = np.empty(len(frame))
            fold_records = []
            for fold, (train_indices, valid_indices) in enumerate(folds):
                fitted = clone(pipeline)
                started = time.perf_counter()
                fitted.fit(frame.iloc[train_indices], y.iloc[train_indices])
                fit_seconds = time.perf_counter() - started
                prediction = fitted.predict(frame.iloc[valid_indices])
                oof[valid_indices] = prediction
                values = regression_metrics(y.iloc[valid_indices], prediction)
                fold_records.append({"model": name, "fold": fold, "train_rows": len(train_indices),
                                     "valid_rows": len(valid_indices), "fit_seconds": fit_seconds, **values})
            records.extend(fold_records)
            fold_table = pd.DataFrame(fold_records)
            summary = {"model": name}
            for metric in ["mae", "rmse", "r2", "fit_seconds"]:
                summary[f"cv_{metric}_mean"] = float(fold_table[metric].mean())
                summary[f"cv_{metric}_std"] = float(fold_table[metric].std())
            summary.update({f"oof_{k}": v for k, v in regression_metrics(y, oof).items()})
            summaries.append(summary)
            mlflow.log_metrics({k: v for k, v in summary.items() if k != "model"})
            save_json(REPORTS / f"{name}_parameters.json", params)
            pd.DataFrame({"sample_id": frame.sample_id, "observed": y, "predicted": oof}).to_csv(
                REPORTS / f"{name}_oof.csv", index=False)
            started = time.perf_counter()
            pipeline.fit(frame, y)
            final_fit_seconds = time.perf_counter() - started
            path = MODELS / f"{name}.joblib"
            joblib.dump(pipeline, path, compress=3)
            mlflow.log_metric("final_fit_seconds", final_fit_seconds)
            mlflow.log_artifact(str(path), "models")
            mlflow.log_artifact(str(REPORTS / f"{name}_oof.csv"), "cross_validation")
            mlflow.log_artifact(str(PROCESSED / "metadata.json"), "data")
            model_info[name] = {"run_id": run.info.run_id, "parameters": params,
                                "features": list(pipeline.named_steps["preprocess"].get_feature_names_out()),
                                "fit_seconds": final_fit_seconds, "sha256": checksum(path),
                                "artifact_bytes": path.stat().st_size}
            print(f"{name}: CV RMSE {summary['cv_rmse_mean']:.4f}, MAE {summary['cv_mae_mean']:.4f}", flush=True)
    for filename, new_rows, keys in [("cv_results.csv", summaries, ["model"]), ("cv_folds.csv", records, ["model", "fold"])]:
        path = REPORTS / filename
        table = pd.concat([pd.read_csv(path), pd.DataFrame(new_rows)]) if path.exists() else pd.DataFrame(new_rows)
        table.drop_duplicates(keys, keep="last").to_csv(path, index=False)
    manifest_path = MODELS / "training_manifest.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {"models": {}}
    manifest.update(dataset_sha256=dataset_hash, git_commit=git_commit(), training_code_sha256=code_hash,
                    random_seed=SEED, versions={p: version(p) for p in ["scikit-learn", "interpret-core", "numpy", "pandas", "joblib"]})
    manifest["models"].update(model_info)
    save_json(manifest_path, manifest)
    if stage in {"ebm", "all"}:
        table = pd.read_csv(REPORTS / "cv_results.csv")
        ebms = table[table.model.str.startswith("ebm_")].sort_values(["cv_rmse_mean", "cv_mae_mean"])
        best = str(ebms.iloc[0].model)
        additive = str(ebms[ebms.model.str.startswith("ebm_additive")].iloc[0].model)
        interactions = str(ebms[ebms.model.str.startswith("ebm_interactions")].iloc[0].model)
        finalists = list(dict.fromkeys(["dummy", "linear", "random_forest", "ebm_initial", additive, interactions, best]))
        if not set(finalists).issubset(manifest["models"]):
            raise RuntimeError("Run baselines before finalizing the EBM study")
        selected = joblib.load(MODELS / f"{best}.joblib")
        joblib.dump(selected, MODELS / "selected_ebm.joblib", compress=3)
        bounds = {f: {"min": float(frame[f].min()), "max": float(frame[f].max()),
                      "median": float(frame[f].median())} for f in FEATURES}
        selection = {"selected_ebm": best, "best_comparator_by_cv": str(table.sort_values("cv_rmse_mean").iloc[0].model),
                     "finalists": finalists, "criterion": "Lowest mean coordinate-block CV RMSE; MAE breaks ties",
                     "dataset_sha256": dataset_hash, "evaluation_used_for_selection": False,
                     "selected_model_sha256": checksum(MODELS / "selected_ebm.joblib"), "input_bounds": bounds,
                     "features": manifest["models"][best]["features"],
                     "note": "Research app deploys the selected EBM for native explanations even if a comparator wins."}
        save_json(MODELS / "selection.json", selection)
        print(f"Frozen selection: {best}; independent evaluation has not been opened.", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stage", choices=["baselines", "ebm", "all"], default="all")
    train(parser.parse_args().stage)


if __name__ == "__main__":
    main()
