# Local setup

Run from the repository root with Python 3.11:

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt -e .
python -m pip check
python -m pytest -q
```

Direct dependencies are pinned in `requirements.txt`. Transitive dependencies
are captured in `requirements-lock.txt`, including optional GIS inspectors.
The lock snapshot is not a universal cross-platform dependency guarantee.
InterpretML is installed as `interpret-core`, which provides the EBM estimator
and native explanations without optional dashboard dependencies.

`configs/default.toml` holds the random seed and repository-relative artifact
paths. Dataset schema and units have been verified; see `DATA_CARD.md`.

`src/pedon09` holds Python modules; `app` is reserved for Streamlit, `notebooks`
for exploration, and `tests` for automated checks. The source workbook, R script,
processed CSVs, trained models and final figures are versioned. Local MLflow runs,
secrets, large raw rasters and reproduction outputs are ignored.

## Frozen experiments

Do not retune using independent evaluation results. Training refuses to overwrite
a study with an evaluation manifest. To reproduce intentionally, set
`PEDON_OUTPUT_DIR` to a fresh directory before EDA, training, evaluation and
explanation commands; see the README. Preserve the existing `reproduction/`.
The variable changes output paths, not source data or configuration. Inference
uses the published artifacts by default and requires no training.

Data preparation: `python -m pedon09.data`, optionally `--source-dir PATH`.
Local tracking: `mlflow ui --backend-store-uri ./mlruns`. Runtime dependencies
are separate in `requirements-runtime.txt`. Joblib files must be trusted; the
application verifies the selected artifact checksum before loading it.
