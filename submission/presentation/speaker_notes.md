# PEDON-09 five-minute speaker notes

Total: 300 seconds.

## Slide 1 (25 seconds)

Introduce PEDON-09: estimating topsoil total carbon concentration in Sri Lankan paddy soils using nine environmental covariates.

Highlight the core question: accuracy matters, and native interpretability exposes how each estimate is formed without using a black-box post-hoc explainer.

Sources: Research report, Title & Introduction; https://github.com/Denuwan392/pedon-09

## Slide 2 (35 seconds)

Clarify that TC1 is topsoil total carbon concentration (0–15 cm), distinct from organic carbon or carbon stock per hectare.

All 9 covariates come directly from the published dataset; the 888/99 partition is preserved from the original study rather than randomly re-split.

Sources: DATA_CARD.md; https://doi.org/10.17632/dnw2v82r8y.3

## Slide 3 (40 seconds)

Walk through the four-stage pipeline: coordinates define CV groups so nearby points do not leak across train and validation folds, yet coordinates never enter the model.

Emphasize fold-local preprocessing and honest caveats: CRS is unverified and CV selection is non-nested.

Sources: src/pedon09/preprocessing.py; models/selection.json; reports/cv_assignments.csv

## Slide 4 (40 seconds)

Explain the identity-link EBM equation: each feature learns a binned shape function f_j(x_j), and three pairwise terms capture joint climate-terrain effects.

Note that InterpretML 0.6.10 combines greedy updates with cyclic gain calculations and smoothing rather than pure round-robin boosting alone.

Sources: reports/ebm_interactions_3_parameters.json; reports/cv_results.csv; https://interpret.ml/docs/ebm.html

## Slide 5 (45 seconds)

Highlight Selected EBM at the top (1.3733 pp RMSE, 0.8523 pp MAE, R² 0.6106) against the five neutral comparators.

Be candid: the 3.30% RMSE edge over the fixed Random Forest is modest, Initial EBM has slightly better MAE, and broad bootstrap intervals do not establish statistical superiority.

Sources: reports/independent_metrics.csv; reports/model_comparison.csv

## Slide 6 (40 seconds)

Left: global importance ranks rainfall first (0.475 pp), followed by elevation and temperature terms. Magnitude does not indicate positive or negative sign.

Right: walk through the real SL-0001 waterfall from intercept 2.413% through positive terrain/interaction terms and negative climate terms to 3.188% exact.

Sources: reports/global_importance.csv; reports/local_example.json; reports/explanation_validation.json

## Slide 7 (45 seconds)

Contrast offline training (MLflow + SHA-256 frozen artifact) with online serving (FastAPI + Docker + GHCR + Azure Container Apps East Asia + Vercel React UI).

Clearly separate deployment security (GitHub OIDC + Entra ID + RBAC scoped to rg-pedon09) from public HTTPS inference, and mention operational monitoring limits.

Sources: .github/workflows/deploy-azure.yml; models/release.json; frontend/vercel.json; https://github.com/Denuwan392/pedon-09/actions/runs/47645109214

## Slide 8 (30 seconds)

Summarize both sides honestly: EBM is competitive and transparently decomposes predictions, yet high-carbon underestimation and multicollinearity remain material.

Point examiners to the live Vercel frontend (https://pedon-09-frontend.vercel.app) and Swagger API for live SL-0001 verification.

Sources: https://pedon-09-frontend.vercel.app; https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io/docs; https://github.com/Denuwan392/pedon-09
