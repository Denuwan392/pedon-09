"""PEDON-09 scientific application; loads frozen artifacts and never trains."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

REPOSITORY = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPOSITORY / "src"))
from pedon09.inference import load_model, predict
from pedon09.remote_client import fetch_remote_status, predict_remote, resolve_api_url
from pedon09.settings import FEATURES, LABELS, UNITS, PROCESSED, REPORTS, MODELS

st.set_page_config(page_title="PEDON-09 | Explainable Soil Carbon", page_icon=None, layout="wide")
px.defaults.template = "plotly_white"
px.defaults.color_discrete_sequence = ["#426b50", "#a76b46", "#5f7e91"]


@st.cache_resource
def frozen_model():
    return load_model()


@st.cache_data
def table(name: str) -> pd.DataFrame:
    return pd.read_csv(REPOSITORY / name)


@st.cache_data
def document(name: str):
    return json.loads((REPOSITORY / name).read_text())


def local_chart(result: dict) -> go.Figure:
    contributions = result["contributions"]
    figure = go.Figure(go.Waterfall(
        orientation="v", measure=["absolute"] + ["relative"] * len(contributions) + ["total"],
        x=["Base"] + [r["term"] for r in contributions] + ["Prediction"],
        y=[result["intercept"]] + [r["contribution"] for r in contributions] + [0],
        increasing={"marker": {"color": "#426b50"}}, decreasing={"marker": {"color": "#a76b46"}},
        totals={"marker": {"color": "#354039"}}, connector={"line": {"color": "#b7bbb3"}}))
    figure.update_layout(yaxis_title="Total carbon / additive contribution (percentage points)",
                         height=500, margin=dict(b=130), showlegend=False)
    return figure


def show_explanation(result: dict) -> None:
    a, b, c = st.columns(3)
    a.metric("Base prediction", f"{result['intercept']:.3f}%")
    b.metric("Net contribution", f"{result['prediction'] - result['intercept']:+.3f} pp")
    c.metric("Final prediction", f"{result['prediction']:.3f}%")
    st.plotly_chart(local_chart(result), use_container_width=True)
    st.dataframe(pd.DataFrame(result["contributions"]), use_container_width=True, hide_index=True)
    st.caption("Base + feature effects + pairwise effects reconstructs the prediction to numerical precision. Contributions are percentage points of carbon concentration, not causal changes or carbon stocks.")


@st.cache_data(ttl=60)
def remote_service_status(api_url: str) -> dict:
    return fetch_remote_status(api_url)


def run_inference(values: dict, api_url: str | None, pipeline, selection: dict) -> dict:
    if api_url:
        return predict_remote(values, api_url)
    return predict(values, pipeline, selection)


st.title("PEDON-09")
st.caption("EXPLAINABLE SOIL CARBON ESTIMATION  ·  CM3720, UNIVERSITY OF MORATUWA")
page = st.sidebar.radio("Research workspace", ["Overview", "Soil carbon prediction", "Prediction explanation",
                                                "Global model insights", "Model evaluation", "Dataset explorer", "About and methodology"])
api_url = resolve_api_url(getattr(st, "secrets", None))
if api_url:
    st.sidebar.markdown("**Inference mode:** Remote Cloud Run API")
    try:
        status_info = remote_service_status(api_url)
        st.sidebar.success(
            f"API {status_info['status']} · {status_info['model_name']} v{status_info['model_version']} "
            f"(rev `{status_info['deployment_revision']}`)"
        )
    except RuntimeError as error:
        st.sidebar.error(f"Remote API unreachable: {error}")
else:
    st.sidebar.markdown("**Inference mode:** Local frozen artifact")
st.sidebar.markdown("[Source code](https://github.com/Denuwan392/pedon-09) · [Original dataset](https://doi.org/10.17632/dnw2v82r8y.3)")
st.sidebar.caption("Research prototype. Total carbon in 0–15 cm topsoil. Predictions do not replace laboratory measurements.")

try:
    pipeline, selection = frozen_model()
    calibration = table("data/processed/calibration.csv")
except (OSError, ValueError) as error:
    st.error(f"Required research artifacts could not be loaded: {error}")
    st.stop()

if page == "Overview":
    st.header("Transparent estimates for Sri Lankan paddy soils")
    st.write("Can an Explainable Boosting Machine estimate laboratory-measured topsoil total carbon competitively while exposing how environmental variables contribute to each prediction?")
    a, b, c = st.columns(3)
    a.metric("Calibration observations", len(calibration))
    b.metric("Independent evaluation", document("data/processed/metadata.json")["counts"]["evaluation"])
    c.metric("Environmental predictors", len(FEATURES))
    st.write("The model uses climate, terrain and vegetation covariates. It represents a prediction as an intercept plus learned feature effects and selected pairwise interactions.")
    st.image(str(REPORTS / "figures/model_comparison.png"), caption="Recorded performance: calibration CV and final independent evaluation are distinct experiments.")
    st.warning("This is an environmental research estimate, not a soil-health category or agronomic recommendation. Total carbon includes organic and inorganic forms; carbon stock additionally requires soil mass information.")

elif page == "Soil carbon prediction":
    st.header("Estimate topsoil total carbon")
    st.write("Start with an actual calibration observation, then adjust verified environmental inputs. Ranges below describe the calibration data, not universal physical limits.")
    sample_id = st.selectbox("Example observation", calibration.sample_id.tolist())
    sample = calibration.set_index("sample_id").loc[sample_id]
    if st.session_state.get("input_sample_id") != sample_id:
        for name in FEATURES:
            st.session_state[f"input_{name}"] = float(sample[name])
        st.session_state["input_sample_id"] = sample_id
    with st.form("environmental_inputs"):
        columns = st.columns(3)
        values = {}
        for i, (name, label, unit) in enumerate(zip(FEATURES, LABELS, UNITS)):
            bounds = selection["input_bounds"][name]
            help_text = f"{name}. Calibration range: {bounds['min']:.4g}–{bounds['max']:.4g} {unit}."
            if name == "VPD_N":
                help_text += " Original source label; exact WorldClim derivation is not supplied."
            with columns[i % 3]:
                values[name] = st.number_input(f"{label} ({unit})", key=f"input_{name}", format="%.5f", help=help_text)
        submitted = st.form_submit_button("Estimate carbon", type="primary")
    if submitted:
        try:
            result = run_inference(values, api_url, pipeline, selection)
            st.session_state["prediction_result"] = result
            st.session_state["prediction_inputs"] = values
            source_note = "via remote Cloud Run API" if api_url else "via local frozen artifact"
            st.success(f"Estimated topsoil total carbon: {result['prediction']:.3f}% ({source_note})")
            for warning in result["warnings"]:
                st.warning(warning)
            st.caption("Range checks do not detect every unfamiliar combination of inputs. No individual prediction interval is asserted.")
            with st.expander("Input summary"):
                st.dataframe(pd.DataFrame({"feature": FEATURES, "value": [values[f] for f in FEATURES], "unit": UNITS}), hide_index=True)
            show_explanation(result)
        except (ValueError, RuntimeError) as error:
            st.error(str(error))

elif page == "Prediction explanation":
    st.header("Trace an individual estimate")
    result = st.session_state.get("prediction_result")
    if result is None:
        try:
            result = run_inference(calibration.iloc[0][FEATURES].to_dict(), api_url, pipeline, selection)
            st.info(f"Showing actual calibration example {calibration.iloc[0].sample_id}. Submit the prediction form to inspect your own inputs.")
            show_explanation(result)
        except (ValueError, RuntimeError) as error:
            st.error(str(error))
    else:
        st.caption("Showing the most recently submitted valid prediction.")
        show_explanation(result)

elif page == "Global model insights":
    st.header("Environmental associations learned by the model")
    importance = table("reports/global_importance.csv").sort_values("importance")
    st.plotly_chart(px.bar(importance, x="importance", y="term", color="kind", orientation="h",
                           labels={"importance": "Mean absolute contribution (percentage points)", "term": "Term"}), use_container_width=True)
    st.caption("Importance describes the average magnitude of fitted term contributions. Correlated temperature variables can share or redistribute importance.")
    effects = document("reports/global_effects.json")
    term = st.selectbox("Inspect a learned effect", [effect["term"] for effect in effects])
    effect = next(e for e in effects if e["term"] == term)
    if effect["kind"] == "feature":
        edges, scores = effect["edges"], effect["scores"]
        fig = go.Figure(go.Scatter(x=edges, y=scores + [scores[-1]], mode="lines", line_shape="hv", line_color="#426b50"))
        fig.update_layout(xaxis_title=term, yaxis_title="Contribution (percentage points)")
        st.plotly_chart(fig, use_container_width=True)
        st.plotly_chart(px.histogram(calibration, x=term, nbins=30, labels={term: "Calibration support: " + term}), use_container_width=True)
    else:
        left = (np.asarray(effect["left_edges"][:-1]) + np.asarray(effect["left_edges"][1:])) / 2
        right = (np.asarray(effect["right_edges"][:-1]) + np.asarray(effect["right_edges"][1:])) / 2
        figure = go.Figure(go.Heatmap(x=left, y=right, z=np.asarray(effect["scores"]).T,
                                    colorscale="BrBG", zmid=0, colorbar_title="pp"))
        names = term.split(" & ")
        figure.update_layout(xaxis_title=names[0], yaxis_title=names[1])
        st.plotly_chart(figure, use_container_width=True)
        st.caption("Cells show the additional joint contribution beyond main effects. Some combinations have little or no observed support.")
    st.warning("Changing a plotted feature is not a causal intervention. Sparse regions and correlated predictors require cautious interpretation.")

elif page == "Model evaluation":
    st.header("Recorded generalization performance")
    results = table("reports/model_comparison.csv")
    st.subheader("Calibration-only model selection")
    st.write("Identical five-fold GroupKFold partitions use 108 source-coordinate blocks. The CRS and physical block distance are unverified. Models never use coordinates as prediction inputs. CV estimates are also used for tuning, so they are not an unbiased final estimate.")
    st.dataframe(table("reports/cv_results.csv")[["model", "cv_mae_mean", "cv_rmse_mean", "cv_r2_mean", "cv_rmse_std"]], hide_index=True)
    st.subheader("Independent evaluation · 99 observations")
    st.write("Original evaluation sites were held out until selection was frozen. No subsequent tuning uses these results. Errors in MAE and RMSE are percentage points of total carbon.")
    st.dataframe(results[["model", "mae", "rmse", "r2", "mse", "median_ae", "mean_signed_error"]], hide_index=True)
    chosen = st.selectbox("Inspect evaluated model", results.model.tolist(), index=results.model.tolist().index(selection["selected_ebm"]))
    predictions = table("reports/independent_predictions.csv")
    predictions = predictions[predictions.model == chosen]
    left, right = st.columns(2)
    with left:
        fig = px.scatter(predictions, x="TC1", y="predicted", color="Zone", hover_data=["sample_id"],
                         labels={"TC1": "Observed total carbon (%)", "predicted": "Predicted total carbon (%)"})
        limit = max(predictions.TC1.max(), predictions.predicted.max())
        fig.add_shape(type="line", x0=0, y0=0, x1=limit, y1=limit, line=dict(dash="dash", color="gray"))
        st.plotly_chart(fig, use_container_width=True)
    with right:
        st.plotly_chart(px.scatter(predictions, x="predicted", y="residual", color="Zone",
                                   labels={"residual": "Prediction − observation (pp)", "predicted": "Prediction (%)"}), use_container_width=True)
    st.plotly_chart(px.histogram(predictions, x="residual", nbins=20, labels={"residual": "Prediction − observation (pp)"}), use_container_width=True)
    with st.expander("Uncertainty and computational cost"):
        st.dataframe(results[["model", "mae_ci_low", "mae_ci_high", "rmse_ci_low", "rmse_ci_high", "fit_seconds", "inference_ms_median", "artifact_bytes"]], hide_index=True)
        st.write("95% percentile intervals use 1,000 source-coordinate block bootstrap replicates, conditional on fixed models. They are not individual prediction intervals, do not include training uncertainty, and are not design-weighted population intervals.")

elif page == "Dataset explorer":
    st.header("Source data and verified measurements")
    st.markdown("[Mendeley Data V3](https://doi.org/10.17632/dnw2v82r8y.3) · [Public processed dataset](https://github.com/Denuwan392/pedon-09/tree/main/data/processed) · CC BY 4.0")
    st.write("Paranavithana, Karunaratne, Wimalathunge, Malone, Macdonald, Bishop and Ratnayake (2023). Calibration uses conditioned Latin hypercube sampling plus nearby additional sites; the independent partition uses stratified random sampling.")
    st.dataframe(table("data/processed/data_dictionary.csv"), hide_index=True)
    split = st.selectbox("Partition", ["calibration", "evaluation"])
    dataset = table(f"data/processed/{split}.csv")
    st.dataframe(dataset.head(20), hide_index=True)
    st.dataframe(dataset[FEATURES + ["TC1"]].describe())
    variable = st.selectbox("Distribution", ["TC1"] + FEATURES)
    st.plotly_chart(px.histogram(dataset, x=variable, nbins=30), use_container_width=True)
    st.download_button("Download this partition (CSV)", data=(PROCESSED / f"{split}.csv").read_bytes(),
                       file_name=f"pedon09_{split}.csv", mime="text/csv")
    st.caption("All original observations are retained. Two calibration measurements share coordinates. CRS is unverified; coordinates are not geographic latitude/longitude. No raw rasters are needed for this tabular model.")

else:
    st.header("Methodology and limitations")
    st.latex(r"\hat{y}(x)=\beta_0+\sum_j f_j(x_j)+\sum_{(j,k)\in S}f_{jk}(x_j,x_k)")
    st.write("EBM combines binned feature functions, gradient boosting and bagging. Small trees learn nonlinear associations; selected pairwise terms represent additional joint patterns. The regression link is identity, so contributions add directly to carbon concentration.")
    st.write("Workflow: validate source → preserve split → calibration EDA → grouped CV → freeze selection → independent evaluation → save artifacts → inference and native explanations. Local MLflow tracks configurations, data hashes, metrics and artifacts. The application never retrains on startup.")
    st.json(document(f"reports/{selection['selected_ebm']}_parameters.json"), expanded=False)
    st.markdown("""
Limitations: 99 evaluation sites; correlated covariates; uncertain coordinate CRS;
unmeasured management and soil properties; historical covariates; sparse high-carbon
observations; no causal interpretation or individual prediction uncertainty.

**References**
- [Dataset and attribution](https://doi.org/10.17632/dnw2v82r8y.3)
- [Original research, Paranavithana et al. (2024)](https://doi.org/10.1016/j.geodrs.2023.e00745)
- [InterpretML / EBM documentation](https://interpret.ml/docs/ebm.html)
- [PEDON-09 source and reproducibility instructions](https://github.com/Denuwan392/pedon-09)

CM3720 – Machine Learning, Faculty of Information Technology, University of Moratuwa.
""")
