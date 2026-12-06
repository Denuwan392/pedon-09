# PEDON-09 Vercel Frontend Deployment Guide

## 1. Vercel Project Settings
1. Import `Denuwan392/pedon-09` in [Vercel](https://vercel.com/new).
2. Set **Root Directory** to `frontend`.
3. **Framework Preset:** `Vite` (Build command: `npm run build`, Output directory: `dist`).
4. **Environment Variables:** None required for the default same-origin proxy (`frontend/vercel.json`). Optionally set `VITE_API_BASE_URL` if pointing to a custom API origin with CORS enabled.

## 2. Restricted Same-Origin Proxy (`frontend/vercel.json`)
Because the Azure Container Apps FastAPI backend does not emit browser CORS headers, `frontend/vercel.json` defines explicit rewrites **only** for the seven documented API routes (`/api/health`, `/api/ready`, `/api/model/info`, `/api/model/metrics`, `/api/model/importance`, `/api/predict`, `/api/explain`) to `https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io/...`. No unrestricted wildcard forwarding proxy is exposed.

## 3. Post-Deployment Verification
After deploying on Vercel, open the live URL, navigate to **Carbon Estimator**, leave `SL-0001` selected, click **Estimate Topsoil Carbon**, and verify:
- Prediction equals `3.187648%` (`3.1876475663832786%` exact).
- **Explainability** renders the cumulative waterfall chart with verified additive reconstruction.
- **Observability** shows `Status: ready` and matching SHA-256 `31b939c58bb31f2fe5b60429d16c592c5f1b12eb6c417cf06d729d9d4598bb51`.
