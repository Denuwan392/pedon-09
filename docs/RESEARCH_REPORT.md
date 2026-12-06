# PEDON-09

## Explainable Estimation of Topsoil Carbon Concentration in Sri Lankan Paddy Ecosystems Using Explainable Boosting Machines

CM3720 – Machine Learning, Faculty of Information Technology, University of Moratuwa

## Abstract

This study applies an Explainable Boosting Machine (EBM) to estimate laboratory
topsoil total carbon concentration from nine environmental covariates in Sri Lankan
paddy soils. The original 888 calibration and 99 independent evaluation records
were preserved. Seven EBM configurations were compared using identical five-fold
coordinate-block validation, alongside dummy, linear and fixed Random Forest
baselines. The selected EBM achieved independent RMSE 1.3733 percentage points,
MAE 0.8523 and R² 0.6106. Its RMSE was 3.30% below the Random Forest comparator,
but this modest gap does not establish statistical superiority. Native additive
explanations identified rainfall as the largest main-term contribution. Strong
multicollinearity, high-carbon underestimation, uncertain coordinate metadata
and unequal tuning budgets limit conclusions. A tested Streamlit application
loads the saved model; public deployment remains unverified at this report revision.

## 1. Introduction and problem statement

Environmental covariates can help estimate spatial variation in soil properties
where laboratory sampling is costly. For Sri Lankan paddy systems, interpretable
models can support research into patterns across contrasting environmental
conditions. PEDON-09 asks whether a transparent EBM can provide competitive
prediction while revealing its learned associations. It does not propose a new
algorithm, infer causal environmental effects or replace laboratory analysis.

Total carbon includes organic and inorganic carbon. Soil organic carbon is a
component of total carbon, while carbon stock expresses a mass per area and
requires additional information such as bulk density and soil depth. The present
target is concentration (%) in 0–15 cm topsoil, not carbon stock.

## 2. Objectives and related work

The objectives are to compare EBM with conventional regressors, inspect nonlinear
feature contributions, test a small number of pairwise-interaction configurations,
and deliver a reproducible research application. The original dataset study used
Random Forest for Sri Lankan paddy carbon mapping [1,2]. PEDON-09 is a separate
experimental implementation, not an exact replication of that study's full
mapping, feature-selection or applicability analyses.

Generalized additive models represent outcomes through sums of feature functions.
Lou et al. introduced intelligible models with selected pairwise interactions [3].
InterpretML supplies EBM implementations and native explanations [4,5]. This
project evaluates an existing implementation rather than claiming algorithmic novelty.

## 3. Dataset and provenance

The Mendeley V3 workbook contains 987 rows and 15 original columns, plus a sheet
of abbreviations [1]. All nine environmental predictors are already tabulated,
so no raster extraction is necessary. The authors' R script identifies `TC1` as
the target and partitions records by `Sample_status`: 888 calibration records
(`Cal`, `Cal ` and `Addi`) and 99 independent records (`Val` and `val`). Original
labels and scientific values are preserved; added identifiers trace source rows.

The source describes conditioned Latin hypercube calibration sampling, nearby
additional samples, and independent stratified random sampling. Laboratory total
carbon uses dry combustion, with oven-dry correction described in the paper [2].
Data are redistributed under CC BY 4.0 with all seven contributors credited.
The complete dictionary, original workbook, R script and SHA-256 checksums are
included in the repository. `DATA_CARD.md` supplies the full attribution.

| Predictor | Environmental quantity | Unit |
|---|---|---|
| Rainfal_N | Mean annual rainfall | mm/year |
| Temp_N, Temp_Min_N, Temp_Max_N | Mean, minimum, maximum annual temperature | °C |
| VPD_N | Vapour pressure deficit, source label | kPa |
| Modis_N | MODIS enhanced vegetation index | dimensionless |
| SAGA_WI_N | SAGA wetness index | dimensionless |
| Slope_d_N | Slope angle | degrees |
| DEM_N | Elevation | m |

Units follow original article Table 1. The source labels VPD as “vapour pressure
deficient” and references WorldClim without a complete derivation, so its exact
construction is not independently confirmed. The workbook and R script do not
declare the X/Y CRS; all nine supplied TIFFs also lack readable CRS metadata.
No EPSG code, latitude/longitude transformation or physical block distance is assumed.

## 4. Exploratory analysis and preprocessing

Calibration-only EDA found no missing values or exact duplicate records. Two
calibration observations share coordinates and covariates but differ in carbon
and pH; both are retained and grouped together. No coordinate overlaps the two
original partitions. No observation is removed solely for being statistically
unusual. Calibration carbon spans 0.30–17.85%, with median 2.03% and skewness 3.38.

Pearson rainfall–carbon correlation is approximately 0.64. Temperature features
are strongly collinear; variance inflation factors are about 13,211 for mean
temperature, 4,206 for minimum temperature and 3,305 for maximum temperature.
This can destabilize linear coefficients and redistribute EBM attribution.
Both Pearson and Spearman matrices, distributions, boxplots, feature relationships
and a source-coordinate sampling plot are saved reproducibly.

![Calibration carbon distribution](../reports/figures/carbon_distribution.png)

Explicit numeric feature selection excludes pH, zone, identifiers, coordinates
and split fields from predictions. Median imputation is fitted within each
training fold, although this dataset has no missing inputs. Linear Regression
also uses fold-local standardization. Tree models are not scaled. Feature order
is controlled by a ColumnTransformer. The target is neither transformed nor clipped.

## 5. Experimental design and baseline models

All candidates use the same eligible calibration rows and five GroupKFold splits
over 108 blocks in the original X/Y plane. Blocks have width 25,000 source units;
without a verified CRS this is an approximate grouping strategy, not a validated
25 km spatial design. There is no exclusion buffer between blocks, so nearby
sites and residual spatial dependence may remain across fold boundaries.

Baselines are a training-mean DummyRegressor, Linear Regression, and Random Forest
with 300 trees, minimum leaf size 2 and all features eligible per split. Random
Forest was not tuned. Thus the comparison supports claims against this specific
configuration, not against the best achievable Random Forest. All random seeds
are 42, and the implemented estimators use CPU execution.

CV is used for both candidate comparison and hyperparameter selection and is not
nested. Its winning score can therefore be optimistic. The original independent
set remains untouched for fitting and tuning; model selection was committed before
the one final evaluation stage. Finalists were fit on all 888 calibration records.

## 6. EBM methodology and tuning

The identity-link regression model is:

```text
y_hat(x) = beta_0 + sum_j f_j(x_j) + sum_(j,k in S) f_jk(x_j, x_k)
L = (1/n) sum_i (y_i - y_hat_i)^2
```

Binned features and small boosted trees learn nonlinear functions. With squared
error, negative gradients are proportional to residuals; shrinkage controls each
update's size. Outer bagging averages fits to stabilize effects. Pairwise terms
capture additional joint patterns beyond the main effects. InterpretML 0.6.10
also includes greedy updates and smoothing; the procedure is not described here
as exclusively round-robin boosting. Internal early stopping uses a fraction of
each training partition and is not itself spatially blocked [5].

The bounded search includes an initial EBM, two additive configurations, three
interaction configurations and one predeclared temperature-reduction experiment.
Parameters are verified against the installed estimator. Lowest mean fold RMSE,
with MAE as a tie-breaker, selected `ebm_interactions_3`. Its settings are
learning_rate 0.04, max_bins 128, max_leaves 3, min_samples_leaf 12,
interactions 3, outer_bags 4, max_rounds 3000 and max_interaction_bins 32.
The reduced-temperature candidate's CV RMSE was 1.0874, so it did not displace
the chosen model and all nine inputs were retained. No new feature-selection
experiment was conducted after inspecting independent outcomes.

## 7. Results and discussion

| Model | Mean CV RMSE | Independent MAE | Independent RMSE | Independent R² |
|---|---:|---:|---:|---:|
| Dummy | 1.6464 | 1.2039 | 2.2138 | -0.0119 |
| Linear regression | 1.1228 | 0.8578 | 1.4807 | 0.5473 |
| Random Forest | 1.1208 | 0.8654 | 1.4201 | 0.5836 |
| Initial EBM | 1.0888 | 0.8509 | 1.3741 | 0.6102 |
| Best additive EBM | 1.1023 | 0.8574 | 1.4787 | 0.5486 |
| Selected interaction EBM | 1.0681 | 0.8523 | 1.3733 | 0.6106 |

MAE and RMSE are percentage points of carbon concentration; R² is unitless.
Selected EBM independent MSE is 1.8859 pp², median absolute error 0.5302 pp,
and mean signed error (prediction minus observation) -0.0153 pp. Its 3.30%
relative RMSE improvement over the fixed Random Forest is modest. The initial
EBM has slightly lower independent MAE. Interaction and additive configurations
also differ in hyperparameters, so their comparison does not isolate a pure
causal effect of enabling interactions.

![Model comparison](../reports/figures/model_comparison.png)

Approximate 95% percentile intervals from 1,000 source-coordinate block bootstrap
replicates are [0.6459, 1.1639] for selected-model MAE and [0.8192, 2.0301] for
RMSE. They condition on fixed trained models, are not design-weighted and do not
include training uncertainty. Overlapping marginal intervals do not constitute
a paired significance test. No statistically significant advantage is claimed.

The near-zero aggregate signed error masks substantial high-carbon underestimation.
Among eight evaluation records with observed TC1 ≥ 5%, mean signed error is
-2.3074 pp. The highest observed concentration, 17.26%, receives a prediction of
about 8.26%. This subgroup is a post-evaluation diagnostic, not a tuning criterion.
Residual plots and all record-level predictions are retained for inspection.

![Selected EBM residual diagnostics](../reports/figures/evaluation_ebm_interactions_3.png)

Selected-model full-data fitting took approximately 0.40 seconds and median
single-row prediction 1.37 milliseconds on the development machine. The trained
candidate artifact is approximately 193 kB compressed. These local measurements
exclude environment setup and are not hosted-performance guarantees.

## 8. Explainable AI findings

Native mean absolute term importance ranks rainfall (0.4747 pp), elevation
(0.3036 pp), maximum temperature (0.2378 pp) and mean temperature (0.2343 pp)
highest. The selected pairwise terms are elevation–mean temperature,
rainfall–minimum temperature, and rainfall–VPD. Importance measures contribution
magnitude, not monotonic direction or a causal mechanism. Correlated predictors
and sparse combinations can make explanations unstable or difficult to interpret.

![Native EBM importance](../reports/figures/global_importance.png)

For calibration example SL-0001, intercept 2.413153% plus a net contribution
of approximately 0.774494 pp yields prediction 3.187648%. Native feature and
interaction contributions reconstruct all 888 calibration predictions within
1e-10 tolerance. These are the fitted model's own additive terms, not post-hoc
surrogate or SHAP estimates. Feature curves and interaction heatmaps are available
in the app, with explicit warnings against causal interpretation.

## 9. MLOps, application and deployment

The modular Python package separates preparation, EDA, preprocessing, training,
evaluation, explanation and inference. Local MLflow logs candidate parameters,
checksums, Git identifiers where available, fold metrics, independent metrics,
serialized models and figures. Portable CSV/JSON reports and model manifests
remain versioned even though local MLflow storage is excluded from Git.

The Streamlit interface loads the checksum-verified trained EBM without fitting.
It validates finite numeric inputs, temperature ordering and basic physical
constraints, and warns when values exceed calibration ranges. Seven sections
cover the research overview, predictions, local and global explanations,
evaluation, data exploration and methodology. No LLM or generative API participates
in prediction. Nineteen automated tests cover data preservation, grouping,
fold-local preprocessing, model loading, input handling, reconstruction and UI
navigation; Ubuntu CI has passed.

Public application status: unverified. The repository has no recorded deployment
or homepage URL, and authenticated browser deployment could not be completed in
the available session. `docs/DEPLOYMENT.md` gives the exact settings: repository
`Denuwan392/pedon-09`, branch `main`, entry point `app/streamlit_app.py`, Python
3.11. A verified public URL must be added before claiming public deployment.

## 10. Limitations, future work and conclusion

Limitations include severe temperature multicollinearity, unverified CRS,
remaining spatial dependence, only 99 independent samples, high-carbon
underestimation, incomplete environmental-layer provenance and omitted management
or soil properties. Range checks do not detect every unfamiliar multivariate
combination. Unequal tuning budgets and non-nested selection limit benchmark
claims. The study does not establish causal drivers, prediction intervals for
individual sites, transferability outside the sampled domain or laboratory equivalence.

Future work should first verify the coordinate reference system and VPD derivation,
then use buffered spatial validation, equally tuned baselines, additional external
evaluation and targeted sampling of high-carbon environments. Explanation stability
under correlated inputs deserves explicit study. Such changes require a new
experimental protocol and fresh evaluation data rather than retuning on this holdout.

Within these limits, the EBM provides competitive performance against the tested
baselines and exact, accessible prediction decomposition. Its main contribution
here is a transparent, reproducible environmental ML workflow, not evidence of
universal algorithmic superiority.

## References and public resources

1. Paranavithana, T.; Karunaratne, S.; Wimalathunge, N.; Malone, B.; Macdonald, B.; Bishop, T.; Ratnayake, R. (2023). Raw dataset and R scripts for: Unravelling spatial drivers of topsoil total carbon variability in tropical paddy soils of Sri Lanka. Mendeley Data V3. https://doi.org/10.17632/dnw2v82r8y.3
2. Paranavithana et al. (2024). Unravelling spatial drivers of topsoil total carbon variability in tropical paddy soils of Sri Lanka. Geoderma Regional 36, e00745. https://doi.org/10.1016/j.geodrs.2023.e00745
3. Lou, Y.; Caruana, R.; Gehrke, J.; Hooker, G. (2013). Accurate Intelligible Models with Pairwise Interactions. KDD. https://www.microsoft.com/en-us/research/wp-content/uploads/2017/06/kdd13.pdf
4. Nori, H.; Jenkins, S.; Koch, P.; Caruana, R. (2019). InterpretML: A Unified Framework for Machine Learning Interpretability. https://arxiv.org/abs/1909.09223
5. InterpretML documentation. https://interpret.ml/docs/ebm.html
6. Software: https://scikit-learn.org/stable/ ; https://mlflow.org/docs/latest/ ; https://docs.streamlit.io/

Repository: https://github.com/Denuwan392/pedon-09

Published tables: https://github.com/Denuwan392/pedon-09/tree/main/data/processed

Public application: pending verification; no unverified URL is supplied.
