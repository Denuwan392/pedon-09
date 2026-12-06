# PEDON-09

Explainable machine learning and production model-serving system for estimating topsoil total carbon concentration (`TC1`, % dry soil mass at 0–15 cm) in Sri Lankan paddy ecosystems.

- **Academic Baseline Tag:** `v1.0.0-assignment` (`fcc4751`, CM3720 – Machine Learning, University of Moratuwa)
- **Selected Model:** `ebm_interactions_3` (`v1.0.0`, independent RMSE `1.3733`, MAE `0.8523`, $R^2$ `0.6106`, +3.30% RMSE improvement over Random Forest)

## Live Links & Resources

| Resource | Link |
|---|---|
| **Live Web Application (Vercel)** | https://pedon-09-frontend.vercel.app |
| **Live Model-Serving API (Azure Container Apps)** | https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io |
| **API Interactive Docs (Swagger / OpenAPI)** | https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io/docs |
| **API Readiness Endpoint** | https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io/ready |
| **GitHub Repository** | https://github.com/Denuwan392/pedon-09 |
| **GitHub Actions CI/CD** | https://github.com/Denuwan392/pedon-09/actions |
| **Container Registry (GHCR)** | https://github.com/Denuwan392/pedon-09/pkgs/container/pedon-09-api |
| **Processed Dataset (888 Cal / 99 Eval)** | https://github.com/Denuwan392/pedon-09/tree/main/data/processed |
| **Original Dataset (Mendeley Data V3, CC BY 4.0)** | https://doi.org/10.17632/dnw2v82r8y.3 |
| **Original Research Paper (*Geoderma Regional*)** | https://doi.org/10.1016/j.geodrs.2023.e00745 |
| **Research Report & Viva Guide** | [submission/PEDON09_Report.pdf](submission/PEDON09_Report.pdf) · [docs/RESEARCH_REPORT.md](docs/RESEARCH_REPORT.md) · [docs/VIVA_GUIDE.md](docs/VIVA_GUIDE.md) |
| **Presentation Slides (PDF / PPTX)** | [submission/PEDON09_Conference.pdf](submission/PEDON09_Conference.pdf) · [submission/PEDON09_Conference.pptx](submission/PEDON09_Conference.pptx) |

---

## Cloud MLOps Architecture

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTPS"| Web["React Frontend on Vercel\n(pedon-09-frontend.vercel.app)"]
    Web -->|"Same-Origin /api/* Proxy\n(frontend/vercel.json)"| ACA["Azure Container Apps\npedon-09-api (FastAPI, East Asia)"]
    GHCR["GHCR\n(ghcr.io/denuwan392/pedon-09-api)"] --> ACA
    ACA --> Log["Azure Monitor & Log Analytics"]
    GHA["GitHub Actions CI/CD\n(Entra ID + GitHub OIDC)"] --> GHCR
    GHA --> ACA
```

### Deployment Status
- **Production Frontend (Vercel):** Live at https://pedon-09-frontend.vercel.app (React, TypeScript, Vite, Tailwind CSS, Recharts, Zod, TanStack Query; same-origin `/api/*` rewrites in `frontend/vercel.json`, verified `/api/health`, `/api/model/info`, and `SL-0001` `/api/explain` = `3.187648%`).
- **Production Backend API (Azure Container Apps, East Asia):** Live at https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io (Swagger UI at `/docs`; Consumption plan `0.5 vCPU`, `1.0 GiB`, `min-replicas 0`, `max-replicas 2`; deployed via GitHub Actions run `47645109214`).
- **CI/CD & Tests:** All 4 GitHub CI/CD checks passing (`25 passed` in `pytest`, `pip check`, SHA-256 verification, Docker smoke test, frontend validation).
- **Local Research UI Option:** `app/streamlit_app.py` remains preserved for local research demonstrations; `docs/GCP_DEPLOYMENT.md` and manual-only `.github/workflows/deploy.yml` are archived alternatives.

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
  -d '{"DEM_N":4.0,"Slope_d_N":0.143239,"SAGA_WI_N":13.8884001,"Rainfal_N":1231.349976,"Temp_N":28.0221996,"Temp_Min_N":25.1609001,"Temp_Max_N":30.8904991,"VPD_N":2.89889,"Modis_N":0.283243}'
```

---

## CI/CD, Versioning, Monitoring & Operations

- **CI/CD (`.github/workflows/`):** `tests.yml` validates dependencies, model checksums, all 25 tests, and the Docker build + smoke test; `deploy-azure.yml` deploys to Azure Container Apps via keyless GitHub OIDC + GHCR and runs `scripts/smoke_test.py`. See `docs/AZURE_CI_CD.md`.
- **Model Versioning:** Frozen release metadata in `models/release.json` (`v1.0.0`, SHA-256 `31b939c5...`), separate from MLflow experiment tracking (`mlruns/`).
- **Monitoring:** Structured JSON request logs (without raw payloads) feed Azure Monitor / Log Analytics. See `docs/MODEL_SERVING.md`.
- **Cost Protection, Rollback & Cleanup:** Consumption plan (`0.5 vCPU`, `1.0 GiB`, `min-replicas 0`, `max-replicas 2`), GHCR (`$0/mo`), and `$5` budget alert. See `docs/AZURE_COST_MANAGEMENT.md` and `docs/AZURE_DEPLOYMENT.md`.

## Documentation Index

- [docs/AZURE_DEPLOYMENT.md](docs/AZURE_DEPLOYMENT.md) — Azure for Students setup, Container Apps deployment, monitoring & cleanup
- [docs/AZURE_CI_CD.md](docs/AZURE_CI_CD.md) — Azure GitHub Actions CI/CD & OIDC variables
- [docs/AZURE_COST_MANAGEMENT.md](docs/AZURE_COST_MANAGEMENT.md) — $100 student credit protection, pricing & $5 budget alert
- [docs/VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md) — Vercel frontend deployment & same-origin `/api/*` rewrites
- [docs/CLOUD_ARCHITECTURE.md](docs/CLOUD_ARCHITECTURE.md) — System architecture & minimal serving footprint
- [docs/MODEL_SERVING.md](docs/MODEL_SERVING.md) — FastAPI contract, versioning & Azure Monitor queries
- [docs/MLOPS_GUIDE.md](docs/MLOPS_GUIDE.md) — Undergraduate viva & MLOps study guide
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Streamlit Community Cloud deployment & `PEDON_API_URL` config
- [docs/GCP_DEPLOYMENT.md](docs/GCP_DEPLOYMENT.md) / [docs/CI_CD.md](docs/CI_CD.md) — Archived GCP Cloud Run alternative
