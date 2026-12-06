# PEDON-09 Cloud MLOps Architecture

## 1. Executive Summary

This document defines the production-oriented cloud MLOps extension for **PEDON-09** (Explainable Boosting Machine for topsoil total carbon estimation in Sri Lankan paddy soils). The completed CM3720 academic baseline is preserved at Git tag `v1.0.0-assignment` (commit `fcc4751`).

The extension decouples the **user interface** (Streamlit Community Cloud) from **model serving** (FastAPI on **Azure Container Apps**, Consumption plan), backed by **GitHub Container Registry (GHCR)**, **GitHub Actions CI/CD** with **Microsoft Entra ID / GitHub OIDC**, and **Azure Monitor / Log Analytics**, while preserving all frozen research artifacts and scientific methodology. *(The earlier GCP Cloud Run configuration is preserved in `docs/GCP_DEPLOYMENT.md` as an archived alternative.)*

---

## 2. Environment & Artifact Audit

### Local Environment Inspection
- **Python runtime:** `.venv` running Python `3.11.14` (`scikit-learn==1.6.1`, `interpret-core==0.6.10`, `joblib==1.4.2`, `numpy==1.26.4`, `pandas==2.2.3`, `fastapi==0.165.2`, `uvicorn==0.55.0`, `pydantic==2.14.4`, `requests==2.34.2`, `streamlit==1.45.1`).
- **Local CLI availability:** `docker`, `docker buildx`, `gcloud`, and `gh` are not installed in the local macOS environment; therefore, container builds and GCP deployments are automated via GitHub Actions (`ubuntu-latest`) and documented for manual/CI execution.

### Minimal Production Serving Footprint
To keep the Cloud Run container small, fast, and deterministic, only the following components are required in the serving image:
- **Source package:** `src/pedon09/__init__.py`, `settings.py`, `data.py`, `preprocessing.py`, `inference.py`, `versioning.py`, `logging_utils.py`, and `api.py`.
- **Configuration & frozen model artifacts:**
  - `configs/default.toml`
  - `models/selected_ebm.joblib` (192,839 bytes, SHA-256 `31b939c58bb31f2fe5b60429d16c592c5f1b12eb6c417cf06d729d9d4598bb51`)
  - `models/selection.json`, `models/training_manifest.json`, `models/release.json`
- **Read-only evaluation/explanation summaries:** `reports/independent_metrics.csv`, `reports/global_importance.csv`, `reports/evaluation_manifest.json`.
- **Excluded from serving container:** raw Excel/R/TIFF GIS files, `data/processed/`, `mlruns/`, `reproduction/`, `notebooks/`, `submission/`, `tests/`, `app/`, and training/plotting dependencies (`mlflow`, `matplotlib`, `plotly`, `openpyxl`, `streamlit`, `pytest`).

---

## 3. Target Cloud Architecture

```mermaid
flowchart LR
    User["Researcher / User Browser"] -->|"HTTPS"| UI["Streamlit Community Cloud\n(app/streamlit_app.py)"]
    UI -->|"Local Mode\n(selected_ebm.joblib)"| LocalInf["Local pedon09.inference"]
    UI -->|"Remote Mode\nHTTPS (PEDON_API_URL)"| ACA["Azure Container Apps\npedon-09-api (FastAPI + Uvicorn)"]

    subgraph Azure["Microsoft Azure (southeastasia · Consumption)"]
        GHCR["GitHub Container Registry\n(ghcr.io/denuwan392/pedon-09-api)"] -->|"Immutable SHA Image"| ACA
        ACA -->|"Structured JSON stdout"| Log["Azure Monitor & Log Analytics"]
    end

    subgraph GitHub["GitHub (Denuwan392/pedon-09)"]
        CI["CI Workflow\n(tests + Docker build)"] -->|"on main pass"| CD["Azure CD Workflow\n(workflow_dispatch / main)"]
        CD -->|"GitHub OIDC\n(Entra ID, keyless)"| ACA
        CD -->|"Push SHA Image"| GHCR
    end
```

---

## 4. Design Principles & Scientific Guarantees

1. **Zero Model Retraining or Logic Duplication:** Both local inference and the FastAPI service call `pedon09.inference.load_model()`, `validate_inputs()`, `explain_prediction()`, and `predict()`.
2. **Startup Integrity Verification:** The FastAPI lifespan handler loads `selected_ebm.joblib` once at startup and verifies its SHA-256 checksum against `models/selection.json`.
3. **Explicit Mode Separation in Streamlit:** When `PEDON_API_URL` is configured, predictions and local explanations are fetched exclusively from the remote Cloud Run API with no silent fallback to local execution on error.
4. **Keyless CI/CD & Least Privilege:** GitHub Actions authenticates to GCP via Workload Identity Federation (no long-lived JSON keys).
5. **No Unmonitored Accuracy Claims:** Cloud Monitoring tracks infrastructure health, request latency, error rates, and OOD warning rates; true predictive accuracy in production cannot be monitored without new laboratory ground-truth `TC1` measurements.
