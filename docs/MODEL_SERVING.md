# PEDON-09 Model Serving, Versioning & Cloud Monitoring

## 1. FastAPI Endpoints

Interactive OpenAPI documentation is available at `/docs` and `/openapi.json`.

| Method & Path | Purpose |
|---|---|
| `GET /health` | Process liveness check (`{"status": "ok"}`) |
| `GET /ready` | Verifies `selected_ebm.joblib` is loaded and checksum-verified |
| `GET /model/info` | Returns `models/release.json` + runtime `K_REVISION`, `PEDON_IMAGE_TAG`, `features`, `input_bounds` |
| `GET /model/metrics` | Returns finalized independent evaluation metrics ($n=99$) and comparator table |
| `GET /model/importance` | Returns global EBM term importances (9 features + 3 pairwise interactions) |
| `POST /predict` | Returns `prediction` (% total carbon), `warnings` (OOD/physical range), `model_version`, `request_id` |
| `POST /explain` | Returns `prediction`, `intercept`, `reconstructed`, `contributions` (in pp), `warnings`, `request_id` |

### Example Request (`SL-0001`)

```sh
curl -sS -X POST "${API_URL}/explain" \
  -H "Content-Type: application/json" \
  -d '{
    "DEM_N": 417.0,
    "Slope_d_N": 2.912909985,
    "SAGA_WI_N": 14.37469959,
    "Rainfal_N": 1200.400024,
    "Temp_N": 25.43079948,
    "Temp_Min_N": 21.15850067,
    "Temp_Max_N": 29.73679924,
    "VPD_N": 2.660170078,
    "Modis_N": 0.425444007
  }'
```

---

## 2. Model Versioning & Lifecycle Separation

| Concern | Implementation in PEDON-09 |
|---|---|
| **Experiment tracking** | Local `mlruns/` (MLflow) recording CV folds, parameters, and evaluation artifacts |
| **Model artifact versioning** | `models/release.json` (`ebm_interactions_3`, `v1.0.0`, SHA-256 `31b939c5...`, dataset SHA-256 `ba3f4098...`) |
| **Container registry** | Google Artifact Registry (`asia-southeast1-docker.pkg.dev/<PROJECT_ID>/pedon-09/pedon-09-api:<GIT_SHA>`) |
| **Production deployment** | Cloud Run service `pedon-09-api` |
| **Cloud service revision** | Immutable Cloud Run revision (`K_REVISION`, e.g. `pedon-09-api-00001-abc`) |

---

## 3. Structured Production Logging & Cloud Monitoring

Every `/predict` and `/explain` request emits a single-line JSON log to `stdout` (ingested automatically by **Google Cloud Logging**):

```json
{
  "severity": "INFO",
  "timestamp": "2026-12-06T09:00:00+00:00",
  "request_id": "a1b2c3d4...",
  "model_version": "1.0.0",
  "endpoint": "/explain",
  "duration_ms": 2.14,
  "success": true,
  "http_status": 200,
  "ood_warning": false,
  "warning_count": 0
}
```

Raw feature payloads are **not** logged.

### Inspecting Logs & Metrics in Google Cloud

- **Application logs (Cloud Logging):**
  ```sh
  gcloud logging read \
    'resource.type="cloud_run_revision" AND resource.labels.service_name="pedon-09-api"' \
    --limit=50 --format=json
  ```
- **OOD warnings only:**
  ```sh
  gcloud logging read \
    'resource.type="cloud_run_revision" AND resource.labels.service_name="pedon-09-api" AND jsonPayload.ood_warning=true' \
    --limit=20
  ```
- **Container startup failures:** Filter `severity>=ERROR` in Cloud Logging or inspect revision conditions via `gcloud run revisions describe <REVISION> --region=asia-southeast1`.
- **Cloud Monitoring (Metrics Explorer, `run.googleapis.com`):**
  - Request count & HTTP status codes: `run.googleapis.com/request_count`
  - Response latency (p50 / p95 / p99): `run.googleapis.com/request_latencies`
  - CPU & memory utilization: `run.googleapis.com/container/cpu/utilizations`, `run.googleapis.com/container/memory/utilizations`
  - Active / idle instance counts: `run.googleapis.com/container/instance_count`

### Monitoring Boundaries (Important Scientific Distinction)

1. **Infrastructure monitoring** *(active)*: CPU, memory, latency, 4xx/5xx error rates, and instance counts.
2. **Input drift monitoring** *(lightweight proxy active)*: `ood_warning=true` log events flag inputs outside calibration `[min, max]` bounds.
3. **Model performance monitoring** *(not active in production)*: True predictive accuracy (RMSE/MAE/$R^2$) **cannot** be monitored in production without collecting new laboratory dry-combustion `TC1` ground-truth soil measurements.
