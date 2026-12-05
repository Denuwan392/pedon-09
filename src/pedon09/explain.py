"""Save native EBM explanations and verify additive reconstruction."""
import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from pedon09.data import load_split, save_json
from pedon09.eda import style, save_figure
from pedon09.inference import load_model, predict
from pedon09.settings import FEATURES, REPORTS


def main() -> None:
    style()
    pipeline, selection = load_model()
    ebm = pipeline.named_steps["model"]
    frame = load_split("calibration")
    transformed = pipeline.named_steps["preprocess"].transform(frame)
    reconstructed = ebm.intercept_ + ebm.eval_terms(transformed).sum(axis=1)
    np.testing.assert_allclose(reconstructed, pipeline.predict(frame), atol=1e-10, rtol=1e-10)
    importance = pd.DataFrame({"term": ebm.term_names_, "importance": ebm.term_importances(),
                               "kind": ["interaction" if len(t) > 1 else "feature" for t in ebm.term_features_]})
    importance.to_csv(REPORTS / "global_importance.csv", index=False)
    fig, ax = plt.subplots(figsize=(9, 6))
    ordered = importance.sort_values("importance")
    ax.barh(ordered.term, ordered.importance, color=["#a76b46" if k == "interaction" else "#426b50" for k in ordered.kind])
    ax.set(xlabel="Mean absolute term contribution (percentage points)", title="Selected EBM · native global importance")
    save_figure(fig, "global_importance")
    global_explanation = ebm.explain_global()
    effects = []
    for i, term in enumerate(ebm.term_names_):
        raw = global_explanation.data(i)
        fig, ax = plt.subplots(figsize=(7, 4))
        if len(ebm.term_features_[i]) == 1:
            edges = np.asarray(raw["names"], dtype=float)
            values = np.asarray(raw["scores"])
            ax.stairs(values, edges, color="#426b50")
            ax.axhline(0, color="gray", lw=.7)
            ax.set(xlabel=term, ylabel="Contribution (percentage points)", title=f"Learned feature effect · {term}")
            effects.append({"term": term, "kind": "feature", "edges": edges.tolist(), "scores": values.tolist()})
        else:
            left, right = np.asarray(raw["left_names"], dtype=float), np.asarray(raw["right_names"], dtype=float)
            scores = np.asarray(raw["scores"])
            maximum = float(np.abs(scores).max())
            color = ax.pcolormesh(left, right, scores.T, cmap="BrBG", vmin=-maximum, vmax=maximum)
            labels = term.split(" & ")
            ax.set(xlabel=labels[0], ylabel=labels[1], title="Learned pairwise interaction")
            fig.colorbar(color, ax=ax, label="Contribution (pp)")
            effects.append({"term": term, "kind": "interaction", "left_edges": left.tolist(),
                            "right_edges": right.tolist(), "scores": scores.tolist()})
        save_figure(fig, f"effect_{i:02d}")
    save_json(REPORTS / "global_effects.json", effects)
    local = predict(frame.iloc[0][FEATURES].to_dict(), pipeline, selection)
    save_json(REPORTS / "local_example.json", {"sample_id": frame.iloc[0].sample_id, **local})
    contributions = pd.DataFrame(local["contributions"]).sort_values("contribution")
    fig, ax = plt.subplots(figsize=(9, 6))
    ax.barh(contributions.term, contributions.contribution,
            color=["#426b50" if v >= 0 else "#a76b46" for v in contributions.contribution])
    ax.axvline(0, color="gray", lw=.7)
    ax.set(xlabel="Contribution (percentage points)",
           title=f"{frame.iloc[0].sample_id}: base {local['intercept']:.3f}% → prediction {local['prediction']:.3f}%")
    save_figure(fig, "local_explanation")
    save_json(REPORTS / "explanation_validation.json", {
        "calibration_rows_checked": len(frame), "absolute_tolerance": 1e-10,
        "max_absolute_reconstruction_error": float(np.max(np.abs(reconstructed - pipeline.predict(frame)))),
        "selected_ebm": selection["selected_ebm"], "association_not_causation": True})
    print(importance.sort_values("importance", ascending=False).to_string(index=False))


if __name__ == "__main__":
    main()
