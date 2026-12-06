# PEDON-09

**Explainable Estimation of Topsoil Carbon Concentration in Sri Lankan Paddy Ecosystems Using Explainable Boosting Machines.**

CM3720 – Machine Learning, Faculty of Information Technology, University of Moratuwa.

PEDON-09 investigates whether an Explainable Boosting Machine (EBM) estimates
laboratory-measured total carbon competitively while exposing environmental
feature contributions. It applies an established algorithm; it is not a new
algorithm or a causal study. The prediction system uses no generative AI.

## Data

[Original dataset, Mendeley V3](https://doi.org/10.17632/dnw2v82r8y.3), by
Paranavithana et al. (2023), is licensed CC BY 4.0. The verified workbook contains
987 observations and nine tabulated environmental covariates. The original
888 calibration / 99 independent evaluation partition is preserved. Target:
`TC1`, total carbon concentration (%) in 0–15 cm topsoil.

- [Calibration CSV](https://raw.githubusercontent.com/Denuwan392/pedon-09/main/data/processed/calibration.csv)
- [Independent evaluation CSV](https://raw.githubusercontent.com/Denuwan392/pedon-09/main/data/processed/evaluation.csv)
- [Dataset card](DATA_CARD.md) and [data dictionary](data/processed/data_dictionary.csv)

## Recorded results

Selection used identical five-fold coordinate-block splits on calibration data.
Seven EBM candidates included additive, interaction and temperature-reduction
experiments. Lowest mean CV RMSE selected `ebm_interactions_3` before independent
evaluation. All nine features were retained.

| Model | CV RMSE | Independent MAE | Independent RMSE | Independent R² |
|---|---:|---:|---:|---:|
| Training-mean dummy | 1.6464 | 1.2039 | 2.2138 | -0.0119 |
| Linear regression | 1.1228 | 0.8578 | 1.4807 | 0.5473 |
| Random Forest | 1.1208 | 0.8654 | 1.4201 | 0.5836 |
| Initial EBM | 1.0888 | 0.8509 | 1.3741 | 0.6102 |
| Best additive EBM | 1.1023 | 0.8574 | 1.4787 | 0.5486 |
| Selected interaction EBM | **1.0681** | 0.8523 | **1.3733** | **0.6106** |

MAE/RMSE are percentage points of carbon concentration. CV RMSE is the mean of
fold scores, not pooled out-of-fold RMSE. Selected EBM independent RMSE is 3.30%
below the fixed Random Forest comparator. The initial EBM has slightly lower
independent MAE. These small differences do not establish statistical superiority.
[Full metrics and approximate intervals](reports/independent_metrics.csv).

![Recorded model comparison](reports/figures/model_comparison.png)

Selected EBM: `learning_rate=0.04`, `max_bins=128`, `max_leaves=3`,
`min_samples_leaf=12`, `interactions=3`, `outer_bags=4`, `max_rounds=3000`,
`max_interaction_bins=32`, seed `42`.
[Complete parameters](reports/ebm_interactions_3_parameters.json).

## Explainability and application

The Streamlit app offers validated inputs, real example observations, native
local contributions, global importance, feature curves, interaction heatmaps,
evaluation plots and a dataset explorer. It loads saved models without training.
Intercept plus term contributions reconstructs the prediction. Rainfall has the
largest mean absolute term contribution, followed by elevation.

**Public deployment:** not yet verified. See [status and exact settings](docs/DEPLOYMENT.md).
A local server or repository URL is not a public application.

## Installation and startup

Use Python 3.11, from the repository root:

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt -e .
python -m pip check
python -m pytest -q
streamlit run app/streamlit_app.py
```

Activate an existing `.venv` directly. Hosting uses `requirements-runtime.txt`;
`requirements-lock.txt` records the installed environment, including optional
GIS inspectors. [GitHub Actions](https://github.com/Denuwan392/pedon-09/actions)
checks model loading, inference and application tests on Ubuntu.

## Reproduction and MLflow

The source workbook and R script are included with attribution. Raster extraction
is unnecessary. These commands reproduce a new study; they are not needed to use
the saved application:

```sh
python -m pedon09.data
export PEDON_OUTPUT_DIR=reproduction_new
python -m pedon09.eda
python -m pedon09.train --stage all
python -m pedon09.evaluate
python -m pedon09.explain
unset PEDON_OUTPUT_DIR
mlflow ui --backend-store-uri ./mlruns
```

Choose a fresh output directory and preserve existing experiments. Training refuses
to overwrite a study with recorded independent evaluation. Evaluation returns
saved results when input hashes match. Imputation/scaling fit inside training
folds. X/Y construct groups only; pH, zone and identifiers are excluded predictors.

Local MLflow logs parameters, data/code hashes, CV and independent metrics, models
and figures. Local tracking files stay outside Git; portable metrics and run IDs
are in `reports/` and `models/training_manifest.json`. [Development notes](DEVELOPMENT.md).

## Repository and submission

```text
app/                 Streamlit entry point and runtime requirements
configs/             Seed, schema and validation configuration
src/pedon09/         Data, EDA, preprocessing, training, evaluation, XAI, inference
data/raw/            Original licensed workbook and R script
data/processed/      Published partitions, dictionary and checksums
models/              Frozen models, selection and training manifest
reports/             Metrics, predictions, figures and research report
docs/                Methodology, deployment, viva and presentation notes
tests/               Schema, preprocessing, inference and application tests
scripts/             Submission document and ZIP generation
.github/workflows/   Linux validation
submission/          Presentation PDF and source ZIP
```

[Research report](reports/PEDON09_Report.pdf) · [Presentation PDF](submission/PEDON09_Presentation.pdf)
· [Viva guide](docs/VIVA_GUIDE.md) · [Model card](MODEL_CARD.md)
· [Assignment checklist](docs/SUBMISSION_CHECKLIST.md).

## Limitations

Temperature multicollinearity complicates individual-feature attribution.
Several high-carbon observations are substantially underestimated. CRS is
unverified, so blocks have no established physical distance and spatial dependence
may remain. Only 99 independent sites are available. Random Forest used a fixed
configuration while EBM received a small search; this is not an equally tuned
benchmark. Confidence intervals are approximate and do not describe uncertainty
for individual predictions. Range checks cannot detect every unfamiliar input
combination. Total carbon differs from organic carbon and carbon stock.
Predictions do not replace laboratory measurements.

## References and licence

- Paranavithana et al. (2023). [Dataset](https://doi.org/10.17632/dnw2v82r8y.3).
- Paranavithana et al. (2024). [Geoderma Regional 36, e00745](https://doi.org/10.1016/j.geodrs.2023.e00745).
- Nori et al. (2019). [InterpretML](https://arxiv.org/abs/1909.09223).
- Lou et al. (2013). [Accurate Intelligible Models with Pairwise Interactions](https://www.microsoft.com/en-us/research/wp-content/uploads/2017/06/kdd13.pdf).
- [InterpretML](https://interpret.ml/docs/ebm.html), [scikit-learn](https://scikit-learn.org/stable/), [MLflow](https://mlflow.org/docs/latest/), [Streamlit](https://docs.streamlit.io/).

Original and derived dataset material: [CC BY 4.0](data/LICENSE.md).
No separate licence for the original PEDON-09 application code has been specified;
public availability alone does not grant unrestricted reuse.
