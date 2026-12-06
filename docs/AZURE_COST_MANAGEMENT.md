# PEDON-09 Azure Cost Management & Credit Protection

This project runs on **Azure for Students** ($100 USD credit, valid for 365 days). Cost protection is designed to keep monthly spend near **$0** for light academic/demo workloads.

---

## 1. Pricing & Registry Choice (Verified Official Rates)

| Component | Free Allowance / Rate | Expected Monthly Cost (Light Demo) |
|---|---|---|
| **Azure Container Apps (Consumption)** | **180,000 vCPU-s**, **360,000 GiB-s**, **2M requests/month** free; scale-to-zero (`min-replicas: 0`) consumes 0 while idle | **$0.00 / month** |
| **GitHub Container Registry (GHCR)** *(recommended)* | Free for public repositories (`Denuwan392/pedon-09`) | **$0.00 / month** |
| **Azure Container Registry (ACR Basic)** *(not used by default)* | ~$0.167/day (~$5.00/month), 10 GB included | Avoided to save ~$60/yr of credits |
| **Log Analytics Workspace** | 5 GB/month data ingestion free per billing account; 30-day retention | **$0.00 / month** |

**Why GHCR over ACR:** ACR Basic costs ~$5/month (~$60/year, or 60% of the $100 student credit) just for idle registry hosting. Because `Denuwan392/pedon-09` is a public repository with no secrets in `Dockerfile.api`, GHCR provides immutable SHA-tagged `linux/amd64` images at **$0/month**.

---

## 2. Checking Remaining Credits

- **Azure Portal:** Go to **Cost Management + Billing -> Credits** (or **Education -> Overview**) to view remaining `$100` balance and expiration date.

---

## 3. Setting a $5 Monthly Budget Alert

**Azure Portal:**
1. Open **Cost Management + Billing -> Budgets -> + Add**.
2. Scope: your **Azure for Students** subscription (or `rg-pedon09`).
3. Name: `pedon09-monthly-5usd`, Reset period: `Monthly`, Amount: **$5.00 USD**.
4. Add alert conditions at **50% ($2.50)**, **80% ($4.00)**, and **100% ($5.00)** with your student email.

> [!IMPORTANT]
> **Budget alerts and `max-replicas: 2` are NOT hard spending caps.** Azure budgets send email notifications after usage is metered (with slight reporting delay), and replica limits only bound concurrency. Always monitor credits and delete `rg-pedon09` (`az group delete --name rg-pedon09`) when the system is no longer needed.
