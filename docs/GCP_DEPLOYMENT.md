# PEDON-09 Google Cloud Infrastructure & Deployment Guide

This guide separates **one-time infrastructure setup** (requires GCP project owner/admin authorization and billing) from **application deployment** and **cleanup**.

## Proposed Cloud Configuration

- **Region:** `asia-southeast1` (Singapore, closest major GCP region to Sri Lanka)
- **Artifact Registry repository:** `pedon-09` (Docker format)
- **Cloud Run service:** `pedon-09-api`
- **Compute:** `1 vCPU`, `1 GiB` memory (safe headroom for Python 3.11 + NumPy/Pandas/scikit-learn/InterpretML; can be tested at `512 MiB` once deployed), CPU-only inference
- **Scaling:** `min-instances=0` (scale to zero when idle), `max-instances=2`, request-based billing
- **Port:** `8080` (injected automatically by Cloud Run via `PORT`)

---

## Part A — One-Time Infrastructure Setup (Manual / Authorized)

Set shell variables for your authorized GCP project:

```sh
export PROJECT_ID="your-gcp-project-id"
export REGION="asia-southeast1"
export AR_REPO="pedon-09"
export SERVICE_NAME="pedon-09-api"
export GITHUB_REPO="Denuwan392/pedon-09"
```

### 1. Authenticate and Select Project

```sh
gcloud auth login
gcloud config set project "${PROJECT_ID}"
```

### 2. Verify Billing Availability

Ensure a billing account is linked before enabling Cloud Run or Artifact Registry:

```sh
gcloud billing projects describe "${PROJECT_ID}"
```

If billing is not linked, link an active billing account in the Google Cloud Console (`Billing -> Link a billing account`) and **set a monthly budget alert** (e.g., USD 5–10 at 50%, 90%, 100%).

### 3. Enable Required Google Cloud APIs

```sh
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  cloudresourcemanager.googleapis.com
```

### 4. Create Artifact Registry Repository

```sh
gcloud artifacts repositories create "${AR_REPO}" \
  --repository-format=docker \
  --location="${REGION}" \
  --description="PEDON-09 model-serving containers"
```

### 5. Create Least-Privilege Service Accounts

Create a dedicated **runtime service account** (used by the Cloud Run container; needs no broad GCP permissions) and a **CI/CD deployer service account** (used by GitHub Actions via Workload Identity Federation):

```sh
gcloud iam service-accounts create pedon09-runtime \
  --display-name="PEDON-09 Cloud Run Runtime"

gcloud iam service-accounts create pedon09-deployer \
  --display-name="PEDON-09 GitHub Actions Deployer"

# Grant deployer least-privilege roles to push images, deploy Cloud Run, and act as the runtime SA.
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:pedon09-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.writer"

gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:pedon09-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/run.developer"

gcloud iam service-accounts add-iam-policy-binding \
  "pedon09-runtime@${PROJECT_ID}.iam.gserviceaccount.com" \
  --member="serviceAccount:pedon09-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"
```

### 6. Configure Workload Identity Federation (Keyless GitHub OIDC)

```sh
export PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format="value(projectNumber)")

gcloud iam workload-identity-pools create "github-pool" \
  --location="global" \
  --display-name="GitHub Actions Pool"

gcloud iam workload-identity-pools providers create-oidc "github-provider" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --display-name="GitHub Actions OIDC" \
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='${GITHUB_REPO}'" \
  --issuer-uri="https://token.actions.githubusercontent.com"

gcloud iam service-accounts add-iam-policy-binding \
  "pedon09-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/attribute.repository/${GITHUB_REPO}"
```

Retrieve the provider resource name for GitHub Actions (`GCP_WIF_PROVIDER`):

```sh
gcloud iam workload-identity-pools providers describe "github-provider" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --format="value(name)"
```

---

## Part B — Manual Build, Push, and Deploy Commands

### 1. Configure Docker Authentication for Artifact Registry

```sh
gcloud auth configure-docker "${REGION}-docker.pkg.dev"
```

### 2. Build (linux/amd64) and Push Image

```sh
export IMAGE_TAG=$(git rev-parse --short HEAD)
export IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}/${SERVICE_NAME}:${IMAGE_TAG}"

docker buildx build \
  --platform linux/amd64 \
  -f Dockerfile.api \
  -t "${IMAGE_URI}" \
  --push .
```

### 3. Deploy to Cloud Run

```sh
gcloud run deploy "${SERVICE_NAME}" \
  --image="${IMAGE_URI}" \
  --region="${REGION}" \
  --platform=managed \
  --service-account="pedon09-runtime@${PROJECT_ID}.iam.gserviceaccount.com" \
  --cpu=1 \
  --memory=1Gi \
  --min-instances=0 \
  --max-instances=2 \
  --concurrency=20 \
  --timeout=60 \
  --set-env-vars="PEDON_IMAGE_TAG=${IMAGE_TAG}" \
  --allow-unauthenticated
```

*(Note: `--allow-unauthenticated` grants `roles/run.invoker` to `allUsers` so Streamlit Community Cloud and public smoke tests can call the HTTPS API.)*

### 4. Retrieve Public HTTPS URL and Run Smoke Tests

```sh
export SERVICE_URL=$(gcloud run services describe "${SERVICE_NAME}" \
  --region="${REGION}" \
  --format="value(status.url)")

echo "Cloud Run URL: ${SERVICE_URL}"
python scripts/smoke_test.py --base-url "${SERVICE_URL}"
```

---

## Part C — Billing, Scaling Limits, and Cleanup

### Cost Considerations
- **Cloud Run:** Request-based billing with `min-instances=0` incurs near-zero cost when idle (free tier covers 2M requests/month, 180,000 vCPU-seconds, 360,000 GiB-seconds). `max-instances=2` caps worst-case concurrency spend.
- **Artifact Registry:** Storage costs ~USD 0.10/GB/month after the first 0.5 GB free tier. Prune old untagged/unused image digests periodically.

### Full Resource Cleanup

To avoid any ongoing charges after testing or graduation:

```sh
gcloud run services delete "${SERVICE_NAME}" --region="${REGION}" --quiet
gcloud artifacts repositories delete "${AR_REPO}" --location="${REGION}" --quiet
```
