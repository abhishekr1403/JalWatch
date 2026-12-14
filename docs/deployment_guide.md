# JalWatch — Azure deployment and CI/CD

This guide documents the deployed architecture verified in December 2026. It is a reference for reproducing or maintaining the deployment, not a requirement to recreate resources that already exist.

- Live frontend: https://lemon-pond-076686e00.4.azurestaticapps.net
- Repository: https://github.com/abhishekr1403/JalWatch
- Backend URL: find **Application URL** in Azure Portal > Container Apps > jalwatch-backend > Overview. Do not substitute the frontend URL for the backend.
- Model version: 1.0.0.

## 1. Resource inventory

| Resource | Configuration |
|---|---|
| Resource group | jalwatch-rg |
| Container Apps environment | jalwatch-env, standard workload profiles with Consumption |
| Backend Container App | jalwatch-backend, 0.5 vCPU / 1 GiB, HTTP external ingress, target port 8000 |
| Scaling | Minimum 0, maximum 1; confirm in Azure after revisions |
| Frontend Static Web App | jalwatch-frontend, Free plan |
| Registry | ghcr.io/abhishekr1403/jalwatch-backend |
| Managed identity | jalwatch-github-deployer |
| Federation | github-main; only the repository's main branch |
| Data storage | jalwatch-data GitHub Release; immutable-named snapshot ZIPs |

The environment is configured for Consumption and real-time log streaming rather than unnecessary persistent log storage. The application is a portfolio deployment, not a guaranteed always-on production SLA.

## 2. Configuration

### Backend runtime environment variables (Azure Container App)

| Name | Value |
|---|---|
| PORT | 8000 |
| JALWATCH_SNAPSHOT_REPOSITORY | abhishekr1403/JalWatch |
| JALWATCH_SNAPSHOT_TOKEN | Optional read-only GitHub token, referenced from an Azure secret if needed |
| JALWATCH_SNAPSHOT_DIR | Optional override; default remote cache is /tmp/jalwatch-snapshots |

The repository and release assets are public. A read-only token can reduce unauthenticated GitHub API rate-limit risk in shared cloud environments. Never put a token in a frontend variable, image, repository, log or URL. A local snapshot mount is used in local Compose; a cloud container restores its snapshot on startup.

### Frontend build (repository Actions variable)

| Name | Value |
|---|---|
| VITE_API_BASE_URL | Actual Azure backend HTTPS application URL followed by /api/v1 (no trailing slash) |

Vite embeds this public API URL at build time. Azure Static Web Apps environment settings alone do not rebuild the frontend. The Azure-generated workflow passes the repository variable to the build action.

Azure Static Web Apps settings:

- Source repository: abhishekr1403/JalWatch; branch main.
- App location: ./frontend; API location: empty; output: dist.
- SPA route fallback: frontend/public/staticwebapp.config.json, copied to the build output.
- Deployment token: Azure-generated GitHub Actions secret; do not expose its value.

### CORS

Configure the backend Container App's ingress CORS policy:

- Allowed origin: https://lemon-pond-076686e00.4.azurestaticapps.net (no trailing slash).
- Methods: GET, POST, OPTIONS.
- Allowed headers: Content-Type, Accept.
- Credentials: false; max age: 600; no exposed headers required.

If the portal fails, in Azure Cloud Shell (Bash, no storage account required):

```bash
az containerapp ingress cors enable -n jalwatch-backend -g jalwatch-rg --allowed-origins https://lemon-pond-076686e00.4.azurestaticapps.net --allowed-methods GET POST OPTIONS --allowed-headers Content-Type Accept --allow-credentials false --max-age 600
az containerapp ingress cors show -n jalwatch-backend -g jalwatch-rg
```

CORS controls browser access, not authentication or authorization of the public API. Do not treat it as a way to restrict direct API calls.

## 3. Automated workflows

| Workflow file | Trigger | Actions |
|---|---|---|
| refresh-data.yaml | Daily ~10:37 IST; manual | Restore prior data, ingest, validate and publish a new ZIP |
| publish-backend.yaml | Main branch backend/model/dependency changes; manual | Build and smoke-test image, publish commit tag and latest to GHCR, authenticate to Azure, deploy verified image and check readiness |
| azure-static-web-apps-lemon-pond-076686e00.yml | Main pushes; configured PR events; manual | Build React production output with API configuration, deploy static site |
| monitor-prediction.yaml | Daily ~11:47 IST; manual | Check frontend route/shell, backend readiness, station endpoint and freshness of the active snapshot |

Workflow times are approximate. A successful manual run verifies the implementation, not a guarantee of future scheduled executions. Monitor GitHub Actions status and notifications.

### Delivery identity and permissions

The deploy job uses OIDC authentication, not a permanent client secret. GitHub secrets AZURE_CLIENT_ID, AZURE_TENANT_ID and AZURE_SUBSCRIPTION_ID identify the existing managed identity and subscription. The Container Apps Contributor role is scoped to the backend resource, not the subscription.

The federation subject must match GitHub's actual immutable subject claim exactly:

```text
repo:abhishekr1403@134862667/JalWatch@1494000119:ref:refs/heads/main
```

The issuer is https://token.actions.githubusercontent.com and the audience is api://AzureADTokenExchange. Keep the main-branch restriction; do not widen it to arbitrary repositories or branches. In case of a repository transfer or rename, review the exact claim returned by the OIDC error.

If troubleshooting, list the existing credential first:

```bash
az identity federated-credential show --name github-main --identity-name jalwatch-github-deployer --resource-group jalwatch-rg
```

Do not create duplicate identities or credentials unless intentionally rotating/recreating the deployment.

## 4. Data refresh lifecycle

1. GitHub Actions retrieves the newest uploaded asset from the jalwatch-data release.
2. The validated historical snapshot seeds the ingestion pipeline.
3. The pipeline downloads the latest telemetry and refreshes ERA5 rainfall, preserving its seven-day availability assumption.
4. The pipeline cleans, merges, deduplicates and writes the new data files and manifest.
5. The publisher checks the schema, dates, counts, unique keys and non-regression before creating a ZIP.
6. The ZIP is uploaded as snapshot-YYYYMMDD_HHMMSS_microseconds.zip, not committed to Git.
7. A cloud backend downloads the latest asset at startup and checks for updates roughly every 30 minutes while serving requests. Validated installs switch the snapshot pointer only after files are ready; failures keep the previous available snapshot.

A data refresh does not retrain the model, build a new Docker image, or require backend redeployment. Source outages or stale station observations can still make a forecast unavailable; building the snapshot cannot create missing real-world measurements.

## 5. Initial deployment or recovery sequence

If recreating from scratch:

1. Ensure the source repository and release can be accessed and that the trained model package is present.
2. Publish the backend container with the build/smoke-test workflow. If GHCR is private, configure registry credentials securely, rather than making the package public unintentionally.
3. Create the Azure resource group and Consumption environment. Avoid unnecessary dedicated profiles, private network services or persistent logging resources.
4. Create the backend from a verified commit-specific image, set runtime variables and configure ingress.
5. Verify /health returns data_ready true and supported_stations > 0. Check /docs.
6. Create the free Static Web App, connect GitHub, configure VITE_API_BASE_URL and deploy the frontend.
7. Configure CORS for the actual frontend origin.
8. Configure the scoped OIDC identity and validate backend deployment workflow.
9. Run the production monitor and perform a forecast and Station Insights smoke test.

The deployed commit-specific tag is recorded in the publisher's job summary and deployed revision. Use it to identify the version, not merely the changing latest tag.

## 6. Costs and scale-to-zero

Azure Container Apps Consumption and Azure Static Web Apps Free provide usage allowances, not unlimited guaranteed free hosting. The backend scales to zero to avoid unnecessary compute when idle. The first user request may need to wake the service and restore data. Daily monitoring does not keep it awake continuously.

Check the subscription's current terms, Cost Management and budget alerts. Do not assume a budget caps charges. Logging, bandwidth, compute above free grants, and other resources can incur charges. Review actual expenditure regularly. Avoid paid registries or dedicated compute for this prototype unless you deliberately approve their cost.

Official references:
- [Container Apps billing](https://learn.microsoft.com/azure/container-apps/billing)
- [Static Web Apps hosting plans](https://learn.microsoft.com/azure/static-web-apps/plans)
- [Azure OIDC](https://learn.microsoft.com/azure/developer/github/connect-from-azure-openid-connect)
- [Cost management budgets](https://learn.microsoft.com/azure/cost-management/tutorial-acm-create-budgets)
- [Container Apps CORS](https://learn.microsoft.com/azure/container-apps/cors)

For daily operation, see [Maintenance guide](maintenance_guide.md).
