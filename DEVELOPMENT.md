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
are resolved by pip; this is not yet a fully locked, cross-platform environment.
InterpretML is installed as `interpret-core`, which provides the EBM estimator
and native explanations without optional dashboard dependencies.

`configs/default.toml` holds the random seed and repository-relative artifact
paths. Dataset schema and units remain unverified until Phase 02.

`src/pedon09` holds Python modules; `app` is reserved for Streamlit, `notebooks`
for exploration, and `tests` for automated checks. Original and processed data,
trained models, generated figures, local MLflow runs and secrets are ignored by
Git. Existing source files remain in their original location and are not part
of the initialization commit. Dataset publication requires a later explicit
review of source attribution, licensing and validated contents.
