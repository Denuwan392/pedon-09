# PEDON-09 model card

## Identity and intended use

Version 0.1.0, frozen configuration `ebm_interactions_3`, InterpretML 0.6.10.
Research and teaching use for Sri Lankan paddy environments comparable to the
source data. Not validated for other land uses, soil-health classification,
agricultural recommendations or carbon-credit accounting.

## Data and method

888 original calibration observations from Mendeley V3, DOI
10.17632/dnw2v82r8y.3; 99 independent evaluation sites. Nine numeric environmental
features and verified units appear in `DATA_CARD.md`. Output: total carbon (%)
at 0–15 cm. pH, X/Y, zone, identifiers and split metadata are not predictors.

Five GroupKFold folds over 108 blocks, width 25,000 source-coordinate units.
Physical CRS/distance are unverified. Median imputation is fold-local; the source
has no missing values. Seven EBM candidates were compared using mean CV RMSE.
CV is not nested, so its tuning estimates can be optimistic. The independent set
provides the final evaluation. Full calibration data fit the frozen model.

Key parameters: learning_rate 0.04, max_bins 128, max_leaves 3,
min_samples_leaf 12, interactions 3, outer_bags 4, max_rounds 3000,
max_interaction_bins 32, seed 42, n_jobs 2. Complete parameters are saved in
`reports/ebm_interactions_3_parameters.json`.

## Performance

Mean fold CV RMSE: 1.0681 pp. Independent MAE 0.8523 pp, MSE 1.8859 pp²,
RMSE 1.3733 pp, R² 0.6106, median absolute error 0.5302 pp, signed mean error
(prediction minus observation) -0.0153 pp. Approximate block-bootstrap 95%
intervals: MAE [0.6459, 1.1639], RMSE [0.8192, 2.0301]. These condition on fixed
models and are neither individual prediction nor design-weighted population intervals.

Independent RMSE is 3.30% below the fixed Random Forest comparator. This modest
difference does not prove statistical or algorithmic superiority. Initial EBM
MAE is slightly lower. See `reports/model_comparison.csv`.

## Explanations and limitations

Native `eval_terms` contributions plus the 2.413153% intercept reconstruct
predictions to tolerance 1e-10 across all 888 calibration rows. Largest main-term
importances: rainfall, elevation, maximum temperature, mean temperature.
Interactions: elevation × mean temperature, rainfall × minimum temperature,
rainfall × VPD. Contributions are percentage points, not causal effects.

Among eight independent observations with TC1 ≥ 5%, mean signed error is
-2.3074 pp. The largest observed TC1, 17.26%, is underestimated by about 9.00 pp.
This post-evaluation diagnostic did not guide model development. Strong
temperature multicollinearity can redistribute importance. The small evaluation
sample, uncertain spatial metadata, historical covariates and omitted management
variables limit interpretation and transportability.

Inference rejects missing/nonfinite inputs and inconsistent temperatures, and
warns outside observed ranges. In-range combinations may still be unfamiliar.
Boundary-bin predictions do not justify extrapolation. No individual uncertainty,
soil-health class, carbon stock or laboratory equivalence is claimed.

Joblib artifacts are SHA-256 checked. Linux CI tests loading and explanations.
Local one-row median inference time, about 1.37 ms, is environment-specific.
Reproduction/deployment instructions are in the README and `docs/DEPLOYMENT.md`.
