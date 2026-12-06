# PEDON-09 viva study guide

## 1. Your opening explanation

“PEDON-09 estimates laboratory-measured topsoil total carbon concentration in
Sri Lankan paddy soils using nine environmental variables. I compared an
Explainable Boosting Machine with dummy, linear and Random Forest regressors.
I preserved the original 888 calibration and 99 independent evaluation samples,
selected hyperparameters using calibration-only grouped cross-validation, and
then evaluated the frozen models. The selected EBM achieved RMSE 1.3733 percentage
points and R² 0.6106. Its native additive terms explain each prediction. The
improvement over the tested Random Forest is modest, and high-carbon sites can
be substantially underestimated.”

Be able to say this naturally, then explain one code path and one real prediction.

## 2. Soil carbon fundamentals

**What is the output?** `TC1`: total carbon concentration (%) in topsoil sampled
at 0–15 cm. A prediction of 3% describes a concentration, not three tonnes per hectare.

**How do TC, SOC and stock differ?** TC includes organic and inorganic forms.
SOC is the organic component. Stock is carbon mass per area and additionally
depends on soil mass, bulk density, depth and potentially coarse fragments.
The model does not estimate stock or directly isolate SOC.

**Why paddy soils?** They are relevant to Sri Lankan agriculture and have varying
climatic, terrain and vegetation conditions. The dataset is specifically sampled
from paddy-growing environments; this does not justify predictions for forests,
urban soils or other countries.

**Does this replace laboratory testing?** No. Laboratory values train and evaluate
the model. Its errors, especially at high concentrations, make replacement claims
inappropriate. No soil-health categories or management recommendations are provided.

## 3. Dataset provenance and preparation

Source: Paranavithana, Karunaratne, Wimalathunge, Malone, Macdonald, Bishop and
Ratnayake (2023), Mendeley Data V3, DOI 10.17632/dnw2v82r8y.3, CC BY 4.0.
Related paper: Geoderma Regional 36 (2024), e00745.

The workbook has 987 rows, 15 original columns and an abbreviation sheet. It
already contains all nine predictors. No synthetic observations or raster-derived
substitutes were created. Original workbook and R script are preserved.

**How were splits determined?** The source R script uses calibration labels Cal
and Addi, and evaluation labels Val. Preparation normalizes case and whitespace
for membership only, preserving original labels. Counts: 787 Cal, one `Cal `,
100 Addi, 82 Val and 17 val. These yield 888 / 99.

**Missing values and duplicates?** No missing cells or exact duplicate rows.
Two calibration records share coordinates and features but have different carbon
and pH measurements. They remain separate and stay in the same CV group. No
coordinate overlaps the independent partition. Valid unusual observations are retained.

**What changed in the derived CSVs?** Partitioned rows plus stable `sample_id`,
`source_excel_row` and normalized `split`. No scientific measurements were changed.
SHA-256 hashes identify the source and prepared datasets.

## 4. Environmental covariates

| Feature | Meaning and unit | Interpretation caution |
|---|---|---|
| Rainfal_N | Mean annual rainfall, mm/year | Climate association, not a causal rainfall intervention |
| Temp_N | Annual mean temperature, °C | Strongly correlated with other temperatures |
| Temp_Min_N | Annual minimum temperature, °C | Contributes to multicollinearity |
| Temp_Max_N | Annual maximum temperature, °C | Contributes to multicollinearity |
| VPD_N | Source-labelled vapour pressure deficit, kPa | Exact derivation is not supplied |
| Modis_N | MODIS enhanced vegetation index | Dimensionless vegetation proxy |
| SAGA_WI_N | SAGA wetness index | Dimensionless terrain-derived index |
| Slope_d_N | Slope angle, degrees | Terrain proxy |
| DEM_N | Elevation, metres | Correlated with climate |

pH is excluded because this project focuses on environmental covariates rather
than another laboratory soil measurement. Zone, coordinates, IDs and split labels
are excluded from predictors. X/Y are used only for validation grouping.

**What does `_N` mean?** Do not infer normalization from the suffix. Values and
units are used as supplied; the source does not justify silently rescaling them.

## 5. EDA and multicollinearity

Calibration TC ranges from 0.30 to 17.85%, median 2.03%, skewness 3.38. The long
right tail helps explain why RMSE is larger than MAE. Pearson rainfall–carbon
correlation is about 0.64. Correlation alone does not establish causation.

Pearson correlation measures linear association; Spearman correlation measures
rank-based monotonic association. Neither is a proof of independent feature
importance. Both are saved in the reports.

Variance inflation factor: `VIF_j = 1 / (1 - R_j²)`, where `R_j²` comes from
regressing feature j on the other predictors. Temperature VIFs are extremely
large: mean approximately 13,211, minimum 4,206 and maximum 3,305. This can make
linear coefficients unstable and can redistribute importance among EBM terms.
Scaling changes feature units but does not remove multicollinearity.

Why retain temperature variables? A predeclared reduced-temperature candidate
had CV RMSE 1.0874 versus 1.0681 for the selected model. It did not justify
replacing the selected configuration. This comparison does not prove that every
temperature feature is essential in other datasets.

## 6. EBM theory and mathematics

```text
y_hat(x) = beta_0 + sum_j f_j(x_j) + sum_(j,k in S) f_jk(x_j, x_k)
```

A GAM replaces a single linear coefficient per variable with a learned feature
function. EBM learns these functions with boosted small trees on binned inputs.
Selected pairwise functions add joint effects beyond the univariate functions.
The identity regression link means the components add directly in target units.

For squared-error regression:

```text
L = (1/n) sum_i (y_i - y_hat_i)^2
negative gradient is proportional to y_i - y_hat_i
new prediction = old prediction + learning_rate × fitted update
```

**Gradient boosting:** sequential updates correct remaining error. Unlike bagging,
successive boosting steps depend on earlier fits. **Outer bagging:** multiple
fits are averaged to stabilize effects. EBM uses both ideas. Version 0.6.10 also
has smoothing and greedy updates, so “only round-robin boosting” is incomplete.

**Binning:** discretizes continuous variables into intervals, improving efficiency
and controlling effect resolution. More bins can capture detail but can increase
variance. **Interactions:** a rainfall effect may depend on another feature.
Pairwise terms remain visualizable as surfaces/heatmaps. They are not higher-order
black-box interactions or causal evidence.

| Parameter | Role | Selected value |
|---|---|---:|
| learning_rate | Shrinkage per boosting update | 0.04 |
| max_bins | Maximum main-effect bins | 128 |
| max_leaves | Small-tree complexity | 3 |
| min_samples_leaf | Minimum samples in a leaf | 12 |
| interactions | Number of selected pairwise terms | 3 |
| outer_bags | Stabilizing outer fits | 4 |
| max_rounds | Boosting cap, not guaranteed rounds used | 3000 |
| max_interaction_bins | Pairwise resolution | 32 |

Internal early stopping reserves part of the current training partition. It does
not see the independent holdout, but its internal split is not spatially blocked.

## 7. Validation and leakage prevention

The same five GroupKFold splits are used by all candidates. Groups are 108 grid
blocks in the source X/Y plane, with width 25,000 source units. Do not call these
25 km blocks: the CRS and physical units are unverified. No boundary buffer is
applied. This reduces some local mixing but does not eliminate spatial dependence.

Median imputers and the linear model's StandardScaler fit only the training
indices of each fold. ColumnTransformer selects the predictor order and drops
all other columns. Tree-based models do not require scaling. No full-dataset
scaling, independent-target-based outlier removal or holdout-driven feature
selection occurs.

Seven EBM configurations are a small manual search. They use the same folds for
tuning and comparison; this is not nested CV. Selecting the best CV score can
make it optimistic. After selection was frozen, full calibration fits were
evaluated once on the original 99 evaluation records. Do not tune again using
those results. Reported post-evaluation subgroup findings are diagnostic only.

## 8. Baselines and actual results

Dummy regression predicts the training-fold mean and tests whether covariates
add value. Linear Regression tests an additive linear relationship. Random Forest
models nonlinear relationships and interactions by averaging trees. Its fixed
configuration is 300 trees, minimum leaf size 2 and all features available per split.
It was not tuned, so this is not an equal-search-budget benchmark.

| Model | Independent MAE | Independent RMSE | Independent R² |
|---|---:|---:|---:|
| Dummy | 1.2039 | 2.2138 | -0.0119 |
| Linear | 0.8578 | 1.4807 | 0.5473 |
| Random Forest | 0.8654 | 1.4201 | 0.5836 |
| Initial EBM | 0.8509 | 1.3741 | 0.6102 |
| Best additive EBM | 0.8574 | 1.4787 | 0.5486 |
| Selected EBM | 0.8523 | 1.3733 | 0.6106 |

The selected model minimizes calibration CV RMSE. Do not retrospectively choose
the initial EBM because its independent MAE is slightly better. The interaction
and additive configurations also differ in other settings, so their comparison
does not isolate the effect of interactions alone.

## 9. Metrics and uncertainty

Let error `e_i = prediction_i - observation_i`.

- MAE = mean absolute error; same units as target, less sensitive to extremes than RMSE.
- MSE = mean squared error; units are squared percentage points.
- RMSE = square root of MSE; emphasizes large errors and restores target units.
- R² = `1 - SSE/SST`; fraction of variability accounted for relative to the evaluation-mean reference, and can be negative.
- Median absolute error = median of absolute errors; robust central error.
- Mean signed error = average error; detects overall bias but cancellation can hide failures.

A one-percentage-point error differs from a 1% relative error. MAPE is not used:
low concentrations can make percentage-relative errors unstable or misleading.

For the selected model, MAE 95% interval [0.6459, 1.1639] and RMSE interval
[0.8192, 2.0301] come from 1,000 coordinate-block bootstrap replicates. They
condition on fixed models, omit training uncertainty and are not design-weighted.
They are not individual prediction intervals. Overlapping intervals alone do
not establish the outcome of a paired significance test.

## 10. Explainability

Global importance is the training-weighted mean absolute term contribution.
Rainfall ranks first (0.4747 pp), then elevation (0.3036 pp), maximum temperature
(0.2378 pp) and mean temperature (0.2343 pp). Magnitude does not tell the sign
of an effect. Feature functions show direction and shape across input bins.

Selected pairwise terms are DEM_N × Temp_N, Rainfal_N × Temp_Min_N and
Rainfal_N × VPD_N. Heatmaps show the extra joint contribution beyond main effects.
Sparse regions or unobserved combinations deserve caution.

SL-0001: base 2.413153%, net contribution about +0.774494 pp, prediction 3.187648%.
`eval_terms` gives the actual native terms; all 888 calibration decompositions
reconstruct within 1e-10 tolerance. These are not SHAP values. Mathematical
faithfulness does not imply causal validity or stable attribution under correlated inputs.

## 11. Important weaknesses to explain honestly

The model's near-zero mean signed error (-0.0153 pp) conceals high-carbon
underestimation. For the eight holdout records with TC1 ≥ 5%, average signed
error is -2.3074 pp. A 17.26% observation is predicted at approximately 8.26%.
This is not solved by clipping, deleting difficult observations or claiming the
aggregate score makes all predictions reliable.

Other limitations: severe multicollinearity, uncertain CRS, spatial dependence,
small holdout, historical covariates, uncertain VPD derivation, unmeasured soil
management, non-nested tuning and the fixed Random Forest comparator. The 3.30%
RMSE improvement is modest. It is evidence of competitiveness in this experiment,
not universal superiority or statistical significance.

## 12. MLOps and software architecture

Read the code in this order: `data.py`, `preprocessing.py`, `train.py`,
`evaluate.py`, `inference.py`, `explain.py`, then `app/streamlit_app.py`.
Settings and feature order live in `settings.py` and the TOML configuration.

MLflow experiment PEDON-09 logs parameters, dataset/code hashes, run IDs, metrics
and artifacts. A Git hash is provenance, but a run may occur with uncommitted
code; the training-code checksum provides additional traceability. Portable
metrics and manifests are tracked even when local MLflow files are not.

Joblib stores fitted preprocessing and the estimator together. The application
verifies the selected artifact checksum and caches loading. It never retrains on
startup. Only trusted serialized models should be loaded. Tests validate source
preservation, grouping, preprocessing, invalid inputs, feature order, model
loading, reconstruction and all app sections. GitHub Actions runs them on Linux.

`PEDON_OUTPUT_DIR` isolates a new reproduction from the frozen experiment. Do not
overwrite the existing reproduction directory. No new model training is needed
for the presentation or application demo.

## 13. Application and deployment

The seven sections are Overview, Soil carbon prediction, Prediction explanation,
Global model insights, Model evaluation, Dataset explorer, and About/methodology.
Inputs use verified labels/units and actual calibration defaults. Missing/nonfinite
values and inconsistent temperature ordering are rejected. Out-of-range values
trigger warnings, but in-range combinations may still be out of distribution.

Local command: `streamlit run app/streamlit_app.py` after activating `.venv`.
Cloud settings: Denuwan392/pedon-09, main, app/streamlit_app.py, Python 3.11.
No secrets or generative AI APIs are required. Use the exact verified status in
`docs/DEPLOYMENT.md`; a working local app is not proof of public deployment.

## 14. Likely questions and concise answers

**Why EBM?** It supports nonlinear estimation while exposing native feature and
pairwise functions and exact local decomposition.

**What is novel here?** The project-specific empirical application and reproducible
workflow. The algorithm and dataset are established resources.

**Why not deep learning?** This small tabular dataset and the interpretability
objective make EBM and conventional regressors suitable; no claim is made that
deep learning could never work.

**Did EBM win?** It has the lowest independent RMSE among the tested finalists,
but the gain over the fixed Random Forest is small and the initial EBM has
slightly better MAE. No general superiority claim is justified.

**Why is CV RMSE lower than holdout RMSE?** Different sample composition and
extreme observations can affect error, and selection uses the CV folds. The two
estimates answer related but different questions; do not modify the holdout to match CV.

**Why is dummy R² negative?** It predicts the calibration mean, which differs
from the holdout mean, and performs slightly worse than the holdout-mean reference.

**Why not remove outliers?** They may be valid high-carbon observations. Removing
them without measurement evidence changes the scientific population and can
artificially improve results.

**Does importance imply environmental causation?** No. Observational sampling,
confounding and correlated inputs prevent that interpretation.

**How would you improve the study?** Confirm CRS and VPD provenance, use buffered
spatial validation, tune comparators fairly, assess explanation stability and
collect fresh external/high-carbon observations. Do not tune against this holdout.

**What does the application do with unfamiliar inputs?** Rejects invalid values,
warns outside calibration ranges and retains limitations. It does not provide
a calibrated applicability guarantee or individual prediction interval.

## 15. Five-minute demonstration and study order

Rehearse with `docs/PRESENTATION_NOTES.md`. Start from the README and dataset
card, then trace data and validation code. Learn the EBM equation and selected
parameters. Explain the comparison table and high-carbon residuals. Reconstruct
SL-0001 with the app. Finish with MLOps and limitations. Be ready to open actual
metrics, selection manifest and tests rather than relying only on slide claims.

Core references: dataset DOI 10.17632/dnw2v82r8y.3; original article DOI
10.1016/j.geodrs.2023.e00745; Nori et al. (2019), arXiv:1909.09223;
Lou et al. (2013), Accurate Intelligible Models with Pairwise Interactions;
https://interpret.ml/docs/ebm.html.
