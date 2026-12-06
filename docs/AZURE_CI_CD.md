# PEDON-09 Azure CI/CD Pipeline

## 1. Workflow Overview

- **Continuous Integration (`.github/workflows/tests.yml`):** Unchanged. Runs `pip check`, model SHA-256 verification, all 25 `pytest` checks, and `Dockerfile.api` build + smoke test on every `push` and `pull_request`.
- **Azure Continuous Deployment (`.github/workflows/deploy-azure.yml`):**
  - Supports manual `workflow_dispatch` for initial deployment and automatic deployment after `Validate PEDON-09` succeeds on `main`.
  - Uses `concurrency: deploy-azure-container-apps` (`cancel-in-progress: false`) and the GitHub `production` environment.
  - Authenticates to Azure using **GitHub OIDC** (`azure/login@v2`, zero permanent client secrets).
  - Builds and pushes `linux/amd64` images to **GHCR** (`ghcr.io/denuwan392/pedon-09-api:<GIT_SHA>`).
  - Deploys to Azure Container Apps (`pedon-09-api`, `0.5 vCPU`, `1.0 GiB`, `min-replicas 0`, `max-replicas 2`), runs `scripts/smoke_test.py`, and summarizes the deployed revision, image digest, and model version.
- **Obsolete GCP Workflow (`.github/workflows/deploy.yml`):** Restricted to `workflow_dispatch` only (archived alternative) so it never runs automatically on `main`.

---

## 2. Required GitHub Variables (`production` Environment)

Configure in **GitHub Repository -> Settings -> Environments -> `production` -> Environment variables**:

| Variable | Required | Default / Example |
|---|---|---|
| `AZURE_CLIENT_ID` | **Yes** | Application (client) ID of `pedon09-github-oidc` |
| `AZURE_TENANT_ID` | **Yes** | Microsoft Entra ID tenant ID |
| `AZURE_SUBSCRIPTION_ID` | **Yes** | Azure for Students subscription ID |
| `AZURE_RESOURCE_GROUP` | No | `rg-pedon09` (default) |
| `AZURE_CONTAINER_ENV` | No | `pedon09-env` (default) |
| `AZURE_CONTAINER_APP` | No | `pedon-09-api` (default) |
| `AZURE_LOCATION` | No | `southeastasia` (default) |

No permanent Azure service-principal secret is required. GHCR authentication uses the automatic `${{ secrets.GITHUB_TOKEN }}` with `packages: write` permission.
