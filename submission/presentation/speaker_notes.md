# PEDON-09 five-minute speaker notes

Total: 300 seconds.

## Slide 1 (25 seconds)

Introduce the research question: accuracy matters, but so does knowing how an environmental model reaches its estimate. This is an application of EBM, not a new algorithm.

Sources: Research report, introduction; https://github.com/Denuwan392/pedon-09

## Slide 2 (35 seconds)

Explain that total carbon is a concentration, distinct from organic carbon or carbon stock. The source already provides all nine covariates. The original dataset supplies the 888/99 split; our cross-validation does not create it.

Sources: DATA_CARD.md; https://doi.org/10.17632/dnw2v82r8y.3

## Slide 3 (40 seconds)

The same folds make model comparisons fairer. Coordinates define groups but never enter the predictor set. Explain why imputation must fit inside each training fold. Selection is not nested, and the unknown CRS limits spatial claims.

Sources: src/pedon09/preprocessing.py; models/selection.json; reports/cv_assignments.csv

## Slide 4 (40 seconds)

For squared error, boosting updates follow residual errors. Binning controls resolution and bagging stabilizes fits. The installed version combines greedy updates with cyclic gain calculations and smoothing. The reduced-temperature trial did not improve CV enough to replace the selected model.

Sources: reports/ebm_interactions_3_parameters.json; reports/cv_results.csv; https://interpret.ml/docs/python/api/ExplainableBoostingRegressor.html

## Slide 5 (45 seconds)

State the independent RMSE, then explain the modest relative reduction against the tested forest. Do not conflate these test results with calibration CV. The selected and initial EBM are nearly tied, and unequal tuning budgets limit the comparison. Bootstrap intervals are broad and are not a paired significance test.

Sources: reports/model_comparison.csv; reports/independent_metrics.csv; selection frozen before final evaluation

## Slide 6 (40 seconds)

Global importance averages absolute contribution magnitude; it is not a signed environmental effect. For this real row, the intercept plus nine main effects plus three interactions gives the displayed prediction. The report includes all individual contributions. This is native EBM arithmetic, not SHAP.

Sources: reports/global_importance.csv; reports/local_example.json; reports/explanation_validation.json

## Slide 7 (45 seconds)

Explain that a Docker image packages the saved model and dependencies. CI validates it before CD publishes to GHCR and deploys. GitHub uses short-lived OIDC tokens to obtain Azure deployment access. This does not mean end users must authenticate to the public API. Logs track operations; production accuracy still needs new laboratory observations. The React frontend on Vercel proxies /api/* requests to this Azure API.

Sources: .github/workflows/deploy-azure.yml; models/release.json; src/pedon09/api.py; https://github.com/Denuwan392/pedon-09/actions/runs/47645109214; https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io/docs; https://pedon-09-frontend.vercel.app

## Slide 8 (30 seconds)

Close on both findings: the EBM is competitive and decomposes each prediction, but its limitations remain material. High-carbon samples can be substantially underestimated. Open the live Vercel frontend or Swagger API for demonstration if time permits.

Sources: Report limitations; reports/independent_predictions.csv; https://pedon-09-frontend.vercel.app; https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io/docs; https://github.com/Denuwan392/pedon-09
