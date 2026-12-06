# PEDON-09 CI/CD Pipeline

## 1. Workflow Separation

- **Continuous Integration (`.github/workflows/tests.yml`):** Runs on every `push` and `pull_request`. Verifies `pip check`, frozen model SHA-256 checksums, all research + FastAPI + Streamlit tests (`pytest`), and builds + smoke-tests the `Dockerfile.api` container on `ubuntu-latest`.
- **Continuous Deployment (`.github/workflows/deploy.yml`):** Runs via manual `workflow_dispatch` or automatically after `Validate PEDON-09` succeeds on `main`. Uses `concurrency: deploy-cloud-run` (`cancel-in-progress: false`) and the GitHub `production` environment (which can enforce manual reviewer approval).
- **No Continuous Training:** Code changes never retrain models. Model updates require an explicit, frozen artifact release.

---

## 2. Required GitHub Variables & Environment Setup

Configure these in **Settings -> Environments -> `production`** (or Repository Variables):

| Variable | Example / Default | Purpose |
|---|---|---|
| `GCP_PROJECT_ID` | `pedon09-mlops` | Target Google Cloud project ID |
| `GCP_WIF_PROVIDER` | `projects/<NUM>/locations/global/workloadIdentityPools/github-pool/providers/github-provider` | Workload Identity Federation OIDC provider |
| `GCP_DEPLOY_SA_EMAIL` | `pedon09-deployer@<PROJECT_ID>.iam.gserviceaccount.com` | Least-privilege deployer service account |
| `GCP_REGION` | `asia-southeast1` (default) | Cloud Run & Artifact Registry region |
| `ARTIFACT_REGISTRY_REPO` | `pedon-09` (default) | Artifact Registry repository name |
| `CLOUD_RUN_SERVICE` | `pedon-09-api` (default) | Cloud Run service name |

No long-lived GCP JSON service-account keys are stored in GitHub Secrets.

---

## 3. Rollback Procedure

Cloud Run keeps immutable revisions for every deployment. To roll back immediately to a previous healthy revision:

```sh
# 1. List recent revisions
gcloud run revisions list --service=pedon-09-api --region=asia-southeast1

# 2. Route 100% traffic back to the known-good revision
gcloud run services update-traffic pedon-09-api \
  --region=asia-southeast1 \
  --to-revisions=<PREVIOUS_REVISION_NAME>=100
```
