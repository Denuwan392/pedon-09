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
    "DEM_N": 4.0,
    "Slope_d_N": 0.143239,
    "SAGA_WI_N": 13.8884001,
    "Rainfal_N": 1231.349976,
    "Temp_N": 28.0221996,
    "Temp_Min_N": 25.1609001,
    "Temp_Max_N": 30.8904991,
    "VPD_N": 2.89889,
    "Modis_N": 0.283243
  }'
```

---

## 2. Model Versioning & Lifecycle Separation

| Concern | Implementation in PEDON-09 |
|---|---|
| **Experiment tracking** | Local `mlruns/` (MLflow) recording CV folds, parameters, and evaluation artifacts |
| **Model artifact versioning** | `models/release.json` (`ebm_interactions_3`, `v1.0.0`, SHA-256 `31b939c5...`, dataset SHA-256 `ba3f4098...`) |
| **Container registry** | GitHub Container Registry (`ghcr.io/denuwan392/pedon-09-api:<GIT_SHA>`) |
| **Production deployment** | Azure Container Apps (`pedon-09-api` in `rg-pedon09`) |
| **Cloud service revision** | Immutable Azure Container Apps revision (`CONTAINER_APP_REVISION`, fallback `K_REVISION`) |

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

### Inspecting Logs & Metrics in Azure Monitor

- **CLI live log stream:**
  ```sh
  az containerapp logs show --name pedon-09-api --resource-group rg-pedon09 --follow
  ```
- **Log Analytics KQL (all structured inference logs):**
  ```kql
  ContainerAppConsoleLogs_CL
  | where ContainerAppName_s == "pedon-09-api"
  | extend parsed = parse_json(Log_s)
  | project TimeGenerated, parsed.endpoint, parsed.http_status, parsed.duration_ms, parsed.ood_warning
  | order by TimeGenerated desc
  ```
- **Azure Monitor Metrics:** Request count, response latency, CPU/memory usage, and replica count are available under **Azure Portal -> `pedon-09-api` -> Monitoring -> Metrics**.

### Monitoring Boundaries (Important Scientific Distinction)

1. **Infrastructure monitoring** *(active)*: CPU, memory, latency, 4xx/5xx error rates, and instance counts.
2. **Input drift monitoring** *(lightweight proxy active)*: `ood_warning=true` log events flag inputs outside calibration `[min, max]` bounds.
3. **Model performance monitoring** *(not active in production)*: True predictive accuracy (RMSE/MAE/$R^2$) **cannot** be monitored in production without collecting new laboratory dry-combustion `TC1` ground-truth soil measurements.
