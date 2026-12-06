# PEDON-09 Azure Container Apps Deployment Guide

This guide covers deploying **PEDON-09** on **Microsoft Azure for Students** ($100 credit / 365 days) using **Azure Container Apps (Consumption plan)** and **GitHub Container Registry (GHCR)** in **Southeast Asia (`southeastasia`)**.

## Target Azure Configuration

| Setting | Value | Rationale |
|---|---|---|
| **Resource Group** | `rg-pedon09` | Isolates all PEDON-09 resources for easy cleanup |
| **Region** | `southeastasia` (Singapore) | Closest Azure region to Sri Lanka; supports Container Apps Consumption |
| **Container Registry** | `ghcr.io/denuwan392/pedon-09-api` | Free for public repos ($0/mo vs. ACR Basic ~$5/mo) |
| **Container Apps Environment** | `pedon09-env` | Serverless Consumption plan |
| **Container App** | `pedon-09-api` | External HTTPS ingress on port `8080` |
| **Compute** | `0.5 vCPU` / `1.0 GiB` | Valid Consumption ratio; fits EBM runtime comfortably |
| **Scaling** | `min-replicas: 0`, `max-replicas: 2` | Scale-to-zero when idle; caps peak concurrency |

---

## Part A — One-Time Azure Setup (Portal & CLI)

### 1. Sign In and Select the Azure for Students Subscription

**Azure CLI:**
```sh
az login
az account list --output table
az account set --subscription "<YOUR_AZURE_FOR_STUDENTS_SUBSCRIPTION_ID>"
az account show --query "{name:name, id:id, state:state}" --output table
```

**Azure Portal:** Navigate to **Subscriptions** -> verify **Azure for Students** is `Active`. Check remaining credits under **Cost Management + Billing -> Sponsorships / Credits** (or the Azure for Students Education hub).

### 2. Register Required Resource Providers

```sh
az provider register --namespace Microsoft.App --wait
az provider register --namespace Microsoft.OperationalInsights --wait
```

Verify registration (`RegistrationState: Registered`):
```sh
az provider show --namespace Microsoft.App --query registrationState -o tsv
az provider show --namespace Microsoft.OperationalInsights --query registrationState -o tsv
```

### 3. Create Resource Group and Container Apps Environment

```sh
export RG="rg-pedon09"
export LOCATION="southeastasia"
export ACA_ENV="pedon09-env"
export ACA_APP="pedon-09-api"

az group create --name "${RG}" --location "${LOCATION}"

# Creates the Consumption environment + a linked Log Analytics workspace (5 GB/month free ingestion).
az containerapp env create \
  --name "${ACA_ENV}" \
  --resource-group "${RG}" \
  --location "${LOCATION}"
```

*(Note: If `southeastasia` has temporary student-subscription capacity limits, `eastasia` or `australiaeast` are valid fallback regions.)*

### 4. Create Entra ID Identity, Federated Credentials (OIDC), and Least-Privilege RBAC

```sh
export SUB_ID=$(az account show --query id -o tsv)
export TENANT_ID=$(az account show --query tenantId -o tsv)

# 1. Create Entra ID App Registration & Service Principal
az ad app create --display-name "pedon09-github-oidc"
export APP_ID=$(az ad app list --display-name "pedon09-github-oidc" --query "[0].appId" -o tsv)
az ad sp create --id "${APP_ID}"
export SP_OBJECT_ID=$(az ad sp show --id "${APP_ID}" --query id -o tsv)

# 2. Assign Contributor scoped ONLY to rg-pedon09 (never subscription-wide)
az role assignment create \
  --assignee-object-id "${SP_OBJECT_ID}" \
  --assignee-principal-type ServicePrincipal \
  --role "Contributor" \
  --scope "/subscriptions/${SUB_ID}/resourceGroups/${RG}"

# 3. Add GitHub OIDC Federated Credential for the 'production' GitHub environment
az ad app federated-credential create --id "${APP_ID}" --parameters '{
  "name": "github-pedon09-production",
  "issuer": "https://token.actions.githubusercontent.com",
  "subject": "repo:Denuwan392/pedon-09:environment:production",
  "description": "GitHub Actions OIDC for PEDON-09 production environment",
  "audiences": ["api://AzureADTokenExchange"]
}'

echo "AZURE_CLIENT_ID=${APP_ID}"
echo "AZURE_TENANT_ID=${TENANT_ID}"
echo "AZURE_SUBSCRIPTION_ID=${SUB_ID}"
```

---

## Part B — Manual Container App Deployment & Verification

### 1. Deploy from GHCR Image

```sh
export IMAGE_TAG=$(git rev-parse --short HEAD)
export IMAGE="ghcr.io/denuwan392/pedon-09-api:latest"

az containerapp create \
  --name "${ACA_APP}" \
  --resource-group "${RG}" \
  --environment "${ACA_ENV}" \
  --image "${IMAGE}" \
  --ingress external \
  --target-port 8080 \
  --cpu 0.5 \
  --memory 1.0Gi \
  --min-replicas 0 \
  --max-replicas 2 \
  --env-vars "PEDON_IMAGE_TAG=${IMAGE_TAG}"
```

### 2. Retrieve Public HTTPS URL and Run Smoke Tests

```sh
export SERVICE_URL="https://$(az containerapp show \
  --name "${ACA_APP}" \
  --resource-group "${RG}" \
  --query "properties.configuration.ingress.fqdn" -o tsv)"

echo "Azure Container App URL: ${SERVICE_URL}"
python scripts/smoke_test.py --base-url "${SERVICE_URL}"
```

### 3. Configure Streamlit Community Cloud

In Streamlit Community Cloud (**App settings -> Secrets**), set:
```toml
PEDON_API_URL = "https://<your-pedon-09-api-fqdn>"
```
Restart the Streamlit app and verify `Inference mode: Remote Cloud API` in the sidebar and `SL-0001` prediction `3.188%` (`3.187648%` exact).

---

## Part C — Monitoring, Rollback, and Cleanup

### Monitor Logs & Metrics (Azure Monitor / Log Analytics)

**CLI live log stream:**
```sh
az containerapp logs show --name "${ACA_APP}" --resource-group "${RG}" --follow
```

**Log Analytics KQL query (structured JSON inference logs):**
```kql
ContainerAppConsoleLogs_CL
| where ContainerAppName_s == "pedon-09-api"
| extend parsed = parse_json(Log_s)
| project TimeGenerated, parsed.endpoint, parsed.http_status, parsed.duration_ms, parsed.ood_warning, parsed.model_version
| order by TimeGenerated desc
```

### Rollback Revisions

```sh
# 1. List revisions
az containerapp revision list --name "${ACA_APP}" --resource-group "${RG}" -o table

# 2. Route 100% traffic to a previous healthy revision
az containerapp ingress traffic set \
  --name "${ACA_APP}" \
  --resource-group "${RG}" \
  --revision-weight "<PREVIOUS_REVISION_NAME>=100"
```

### Delete All Resources (Stop All Charges)

```sh
az group delete --name "${RG}" --yes --no-wait
```
