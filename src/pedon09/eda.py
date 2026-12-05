"""Reproduce calibration-only EDA; no independent target access."""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression

from pedon09.data import load_split, save_json
from pedon09.preprocessing import coordinate_groups
from pedon09.settings import FEATURES, TARGET, REPORTS, UNITS


def style() -> None:
    plt.rcParams.update({"figure.dpi": 120, "savefig.dpi": 220, "font.size": 10,
                         "axes.spines.top": False, "axes.spines.right": False,
                         "axes.prop_cycle": plt.cycler(color=["#426b50", "#a76b46", "#4f6f88"])})


def save_figure(fig, name: str) -> None:
    (REPORTS / "figures").mkdir(parents=True, exist_ok=True)
    fig.tight_layout()
    fig.savefig(REPORTS / "figures" / f"{name}.png", bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    style()
    frame = load_split("calibration")
    tables = REPORTS / "tables"
    tables.mkdir(parents=True, exist_ok=True)
    frame.describe(include="all").to_csv(tables / "calibration_descriptive.csv")
    for method in ["pearson", "spearman"]:
        corr = frame[FEATURES + [TARGET]].corr(method=method)
        corr.to_csv(tables / f"{method}_correlations.csv")
        fig, ax = plt.subplots(figsize=(10, 8))
        im = ax.imshow(corr, vmin=-1, vmax=1, cmap="BrBG")
        ax.set_xticks(range(len(corr)), corr.columns, rotation=45, ha="right")
        ax.set_yticks(range(len(corr)), corr.columns)
        for i in range(len(corr)):
            for j in range(len(corr)):
                ax.text(j, i, f"{corr.iloc[i,j]:.2f}", ha="center", va="center", fontsize=7,
                        color="white" if abs(corr.iloc[i,j]) > .6 else "black")
        fig.colorbar(im, ax=ax, label="Correlation")
        ax.set_title(f"Calibration data · {method.title()} correlation")
        save_figure(fig, f"correlation_{method}")
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(frame[TARGET], bins=35, color="#426b50", edgecolor="white")
    ax.set(xlabel="Topsoil total carbon (%)", ylabel="Calibration observations", title="Carbon concentration is right-skewed")
    save_figure(fig, "carbon_distribution")
    for kind in ["distributions", "relationships", "boxplots"]:
        fig, axes = plt.subplots(3, 3, figsize=(12, 9))
        for ax, column, unit in zip(axes.flat, FEATURES, UNITS):
            if kind == "distributions":
                ax.hist(frame[column], bins=25, color="#426b50", edgecolor="white")
                ax.set_ylabel("Count")
            elif kind == "relationships":
                ax.scatter(frame[column], frame[TARGET], s=9, alpha=.35)
                ax.set_ylabel("Total carbon (%)")
            else:
                ax.boxplot(frame[column], vert=False)
            ax.set_xlabel(f"{column} ({unit})")
        save_figure(fig, f"feature_{kind}")
    fig, ax = plt.subplots(figsize=(6, 8))
    sc = ax.scatter(frame.X, frame.Y, c=frame[TARGET], cmap="YlGn", s=12, edgecolor="none")
    ax.set(xlabel="X (source units)", ylabel="Y (source units)", title="Calibration sampling plane · CRS unverified")
    ax.set_aspect("equal")
    fig.colorbar(sc, ax=ax, label="Total carbon (%)")
    save_figure(fig, "calibration_sampling_plane")
    vif = []
    for feature in FEATURES:
        r2 = LinearRegression().fit(frame[[f for f in FEATURES if f != feature]], frame[feature]).score(
            frame[[f for f in FEATURES if f != feature]], frame[feature])
        vif.append({"feature": feature, "VIF": 1 / max(1 - r2, 1e-15)})
    pd.DataFrame(vif).to_csv(tables / "variance_inflation_factors.csv", index=False)
    q1, q3 = frame[FEATURES + [TARGET]].quantile(.25), frame[FEATURES + [TARGET]].quantile(.75)
    iqr = q3 - q1
    outliers = ((frame[FEATURES + [TARGET]] < q1 - 1.5 * iqr) | (frame[FEATURES + [TARGET]] > q3 + 1.5 * iqr)).sum()
    save_json(tables / "eda_summary.json", {
        "calibration_rows": len(frame), "coordinate_blocks": len(np.unique(coordinate_groups(frame))),
        "target_skew": float(frame[TARGET].skew()), "target_median": float(frame[TARGET].median()),
        "target_min": float(frame[TARGET].min()), "target_max": float(frame[TARGET].max()),
        "iqr_flag_counts_retained": outliers.to_dict(),
        "dtypes": frame.dtypes.astype(str).to_dict(), "missing": frame.isna().sum().to_dict(),
        "evaluation_targets_accessed": False,
    })
    print("Calibration-only EDA saved to reports/figures and reports/tables")


if __name__ == "__main__":
    main()
