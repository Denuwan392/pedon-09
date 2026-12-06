# PEDON-09

Explainable machine learning and production model-serving system for estimating topsoil total carbon concentration (`TC1`, % dry soil mass at 0–15 cm) in Sri Lankan paddy ecosystems.

- **Academic Baseline Tag:** `v1.0.0-assignment` (`fcc4751`, CM3720 – Machine Learning, University of Moratuwa)
- **Dataset:** Paranavithana et al. (2023), Mendeley Data V3 — https://doi.org/10.17632/dnw2v82r8y.3 (888 calibration / 99 independent evaluation, 9 environmental predictors)
- **Selected Model:** `ebm_interactions_3` (`v1.0.0`, independent RMSE `1.3733`, MAE `0.8523`, $R^2$ `0.6106`, +3.30% RMSE improvement over Random Forest)

---

## Cloud MLOps Architecture

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTPS"| UI["Streamlit Community Cloud\n(app/streamlit_app.py)"]
    UI -->|"Local Mode"| Local["pedon09.inference"]
    UI -->|"Remote Mode (PEDON_API_URL)"| CR["Google Cloud Run\npedon-09-api (FastAPI)"]
    AR["Artifact Registry\n(pedon-09)"] --> CR
    CR --> Log["Cloud Logging & Monitoring"]
    GHA["GitHub Actions CI/CD\n(WIF OIDC)"] --> AR
    GHA --> CR
```

### Deployment Status
- **Code, API, Docker, CI/CD & Tests:** Implemented and verified locally (`25 passed` in `pytest`, `pip check` clean).
- **Google Cloud Run API (`pedon-09-api`):** Pending manual GCP project/billing authorization & Workload Identity Federation setup (see `docs/GCP_DEPLOYMENT.md`). No public API URL is live yet.
- **Streamlit Community Cloud Frontend:** Ready for deployment; pending manual deployment and `PEDON_API_URL` configuration (see `docs/DEPLOYMENT.md`).

---

## Local Startup

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt -e .
python -m pytest -q
```

**Run FastAPI model-serving API locally:**
```sh
uvicorn pedon09.api:app --host 0.0.0.0 --port 8080
```

**Run Streamlit frontend (Local mode):**
```sh
streamlit run app/streamlit_app.py
```

**Run Streamlit frontend (Remote API mode):**
```sh
PEDON_API_URL=http://127.0.0.1:8080 streamlit run app/streamlit_app.py
```

---

## Docker Build & Run

```sh
# Build linux/amd64 production image (compatible with Apple Silicon & Cloud Run)
docker buildx build --platform linux/amd64 -f Dockerfile.api -t pedon-09-api:local --load .

# Run non-root container
docker run --rm -p 8080:8080 pedon-09-api:local

# Smoke test
python scripts/smoke_test.py --base-url http://127.0.0.1:8080
```

---

## API Usage Example (`SL-0001`)

Endpoints: `GET /health`, `GET /ready`, `GET /model/info`, `GET /model/metrics`, `GET /model/importance`, `POST /predict`, `POST /explain`, and OpenAPI docs at `/docs`.

```sh
curl -sS -X POST http://127.0.0.1:8080/explain \
  -H "Content-Type: application/json" \
  -d '{"DEM_N":417.0,"Slope_d_N":2.912909985,"SAGA_WI_N":14.37469959,"Rainfal_N":1200.400024,"Temp_N":25.43079948,"Temp_Min_N":21.15850067,"Temp_Max_N":29.73679924,"VPD_N":2.660170078,"Modis_N":0.425444007}'
```

---

## CI/CD, Versioning, Monitoring & Operations

- **CI/CD (`.github/workflows/`):** `tests.yml` validates dependencies, model checksums, all 25 tests, and the Docker build; `deploy.yml` deploys to Cloud Run via keyless Workload Identity Federation and runs `scripts/smoke_test.py`. See `docs/CI_CD.md`.
- **Model Versioning:** Frozen release metadata in `models/release.json` (`v1.0.0`, SHA-256 `31b939c5...`), separate from MLflow experiment tracking (`mlruns/`).
- **Monitoring:** Structured JSON request logs (without raw payloads) feed Google Cloud Logging and Cloud Monitoring. See `docs/MODEL_SERVING.md`.
- **Billing, Rollback & Cleanup:** `min-instances=0`, `max-instances=2`, `1 vCPU`, `1 GiB`. Rollback and resource deletion commands are documented in `docs/CI_CD.md` and `docs/GCP_DEPLOYMENT.md`.

## Documentation Index

- `docs/CLOUD_ARCHITECTURE.md` — System architecture & minimal serving footprint
- `docs/GCP_DEPLOYMENT.md` — Authorized GCP infrastructure setup, deployment & cleanup
- `docs/CI_CD.md` — GitHub Actions CI/CD, WIF variables & rollback
- `docs/MODEL_SERVING.md` — FastAPI contract, versioning & Cloud Monitoring
- `docs/MLOPS_GUIDE.md` — Undergraduate viva & MLOps study guide
- `docs/DEPLOYMENT.md` — Streamlit Community Cloud deployment & `PEDON_API_URL` config
