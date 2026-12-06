# PEDON-09 MLOps Viva & Learning Guide

This guide explains the cloud MLOps architecture implemented in **PEDON-09** for undergraduate viva preparation.

---

### 1. What is MLOps?
MLOps (Machine Learning Operations) is the discipline of reliably packaging, versioning, testing, deploying, and monitoring ML models in production. In PEDON-09, it bridges our frozen CM3720 research model (`ebm_interactions_3`) with an automated, reproducible serving API and frontend.

### 2. Model Training vs. Inference
- **Training (`pedon09.train`):** Offline, compute-heavy process run on the 888-row calibration set with 5-fold coordinate-block CV to fit and select `ebm_interactions_3`.
- **Inference (`pedon09.inference` / `pedon09.api`):** Online, low-latency (~1–2 ms) evaluation of the frozen `selected_ebm.joblib` artifact on new environmental inputs—never refitting or touching `evaluation.csv`.

### 3. CI vs. CD vs. Continuous Training (CT)
- **CI (Continuous Integration, `tests.yml`):** Automatically runs `pip check`, SHA-256 checksum validation, 25 unit/API/UI tests, and a Docker build + smoke test on every push/PR.
- **CD (Continuous Deployment, `deploy.yml`):** Automatically (or manually via `workflow_dispatch`) builds, pushes, and deploys the validated container to Cloud Run.
- **CT (Continuous Training):** Automated retraining on new data. **Deliberately omitted** here: soil carbon models require verified laboratory ground-truth (`TC1`), so model updates are explicit, human-approved artifact releases.

### 4. Docker Image vs. Container
- **Docker Image (`Dockerfile.api`):** Immutable, read-only blueprint containing Python 3.11, `libgomp1`, pinned `requirements-api.txt`, `src/pedon09`, and `selected_ebm.joblib`.
- **Container:** A running instance of that image (e.g., `uvicorn pedon09.api:app` executing as non-root user `pedon` on port `8080`).

### 5. Container Registry (GHCR vs. ACR)
**GitHub Container Registry (`ghcr.io/denuwan392/pedon-09-api`)** stores immutable `linux/amd64` Docker images tagged by Git commit SHA (`<SHA>`). For a public student repository, GHCR costs **$0/month**, preserving the $100 Azure for Students credits compared to Azure Container Registry Basic (~$5/month).

### 6. Azure Container Apps, Revisions, and Serverless Scaling
- **Container App (`pedon-09-api`):** The stable HTTPS endpoint on the **Consumption plan** (`southeastasia`).
- **Revision:** An immutable snapshot of a deployed container image + configuration (`CONTAINER_APP_REVISION`).
- **Serverless Scaling:** Configured with `min-replicas: 0` (scale-to-zero when idle, within the 180,000 vCPU-s/month free grant) and `max-replicas: 2` (caps peak concurrency).

### 7. Microsoft Entra ID RBAC & GitHub OIDC
- **RBAC:** Least-privilege `Contributor` role assigned to `pedon09-github-oidc` scoped strictly to resource group `rg-pedon09`.
- **GitHub OIDC Federated Credentials:** Allows GitHub Actions to authenticate to Azure using short-lived OIDC tokens instead of permanent client secrets.

### 8. Experiment Tracking vs. Model Versioning
- **Experiment Tracking (MLflow, `mlruns/`):** Records exploratory CV runs, hyperparameters, and figures during research.
- **Model Versioning (`models/release.json`):** Freezes the production release (`ebm_interactions_3`, `v1.0.0`, SHA-256 `31b939c5...`, dataset SHA-256 `ba3f4098...`) and exposes it via `GET /model/info`.

### 9. Smoke Testing & Rollback
- **Smoke Testing (`scripts/smoke_test.py`):** Verifies `/health`, `/ready`, `/model/info`, `/predict` (`SL-0001` ≈ `3.187648%`), and `/explain` reconstruction immediately after deployment.
- **Rollback:** Instant traffic shift back to a previous immutable Azure Container Apps revision (`az containerapp ingress traffic set --name pedon-09-api --resource-group rg-pedon09 --revision-weight <PREVIOUS>=100`).

### 10. Monitoring, Model Drift, and Production Inference Lifecycle
- **Production Lifecycle:** User submits 9 covariates in Streamlit → HTTPS `POST /explain` to Cloud Run → Pydantic + `validate_inputs()` check types/domain → `selected_ebm.joblib` predicts + computes exact additive contributions → structured JSON log written to Cloud Logging → Streamlit renders waterfall chart.
- **Model Drift & Monitoring Limits:** Cloud Logging/Monitoring tracks latency, HTTP errors, CPU/memory, and OOD input warnings (`ood_warning=true`). However, true **concept/performance drift** cannot be measured without new laboratory soil carbon (`TC1`) ground-truth samples.
