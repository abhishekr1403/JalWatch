# JalWatch — Maintenance and operational guide

Use this guide to maintain the existing app without recreating the cloud services.

Live application: https://lemon-pond-076686e00.4.azurestaticapps.net  
GitHub Actions: https://github.com/abhishekr1403/JalWatch/actions  
Data release: https://github.com/abhishekr1403/JalWatch/releases/tag/jalwatch-data

## 1. Where to work

On Windows, use Command Prompt in your existing project.

```cmd
cd /d E:\JalWatch
git status
git branch --show-current
git pull --ff-only origin main
```

Confirm main before changing production files. Work from the project root, not an accidentally nested Git repository in frontend. If the pull reports a conflict or a divergent branch, resolve your local changes instead of forcing a push.

## 2. Common update scenarios

| Change | Files / actions | What redeploys? |
|---|---|---|
| Frontend colors, layouts, illustrations, text | frontend/ | Azure Static Web Apps |
| Backend routes, schemas, data service, inference logic | backend/ or src/ | Verified backend container rebuilt and deployed through OIDC |
| Backend package/version | pyproject.toml and uv.lock | Backend CI/CD |
| Frontend dependencies | frontend/package.json and package-lock.json | Frontend CI/CD |
| Fresh groundwater/rainfall observations | Daily refresh workflow | No image rebuild; backend updates snapshots |
| New trained model or reference thresholds | Versioned model artifact, compatible contract and evaluation report | Backend CI/CD after validation |
| Deployment configuration | Relevant workflow, Azure resource or repository variable | Relevant service only |
| README or docs | README.md or docs/ | No backend rebuild; the current frontend workflow may rebuild on main pushes |

### Frontend changes

From the project root:

```cmd
cd frontend
npm ci
npm run dev
```

After editing, stop the development server with Ctrl+C and run:

```cmd
npm run build
cd ..
git add frontend
git diff --cached --stat
git commit -m "feat: update frontend"
git push origin main
```

Use the actual changed paths when practical. Do not commit node_modules, dist or local environment secrets. Verify the Azure Static Web Apps workflow.

### Backend changes

```cmd
uv run python -m pytest backend/tests -v
git add backend src
git diff --cached --stat
git commit -m "fix: update backend"
git push origin main
```

Add only the files you intentionally changed. The production workflow builds, tests, publishes and deploys the image. Check both the publish and deploy jobs.

### Dependency changes

```cmd
uv add PACKAGE_NAME
```

Replace PACKAGE_NAME with the actual dependency. This updates pyproject.toml and uv.lock; run tests before committing both. For an existing dependency upgrade, decide the version deliberately rather than upgrading every package at once. Model serialization depends on the trained model's scikit-learn and joblib versions.

For frontend packages, run npm install PACKAGE_NAME in frontend and commit the package.json and package-lock.json changes together.

## 3. Run and test locally with Docker

If local data snapshots are missing or outdated:

```cmd
uv sync --locked
uv run python -m src.data.snapshot_store pull --repository abhishekr1403/JalWatch
```

Then:

```cmd
docker compose up -d --build
docker compose ps
curl http://localhost:8001/health
```

- Website: http://localhost:8080
- API docs: http://localhost:8001/docs
- Stop containers: docker compose down

For logs:

```cmd
docker compose logs --tail=100 backend
docker compose logs --tail=100 frontend
```

The Compose backend uses the local snapshot mount. Restoring a snapshot changes local data, not cloud data. The local environment does not update through the deployed GitHub workflow automatically.

## 4. Data operations

### Normal daily operation

- Refresh JalWatch data: approximately 10:37 AM IST.
- Monitor JalWatch production: approximately 11:47 AM IST.
- Source availability may differ per station.
- Production backend checks for newly published snapshots at startup and periodically on requests while running.

To refresh manually, open the **Refresh JalWatch data** workflow in GitHub Actions and select **Run workflow** on main. A new successful run publishes another versioned ZIP. Do not upload the ZIP to Git or overwrite the previous asset.

To inspect your local data after a manual restore:

```cmd
type data\processed\snapshots\current_snapshot.json
```

A manual local refresh, when needed, is:

```cmd
uv run python -m src.refresh_data
```

The local command is not necessary for normal cloud operation. Do not manually publish local snapshots over the existing cloud release process without first validating them.

The snapshot publication timestamp is not proof of recent groundwater observations. Production monitoring inspects the manifest as well as the app's active snapshot ID. The monitor uses global thresholds (publication within 48 hours, groundwater within 7 days, weather within 10 days); individual stations can still be unavailable.

## 5. Troubleshooting

| Symptom | First place to check | Action |
|---|---|---|
| Site loads but no districts | Frontend browser console, API URL variable, Azure CORS | Check VITE_API_BASE_URL and CORS; rebuild frontend if variable changed |
| Backend initially slow | Azure revision / cold start | Allow startup; retry once after a short wait; inspect logs if persistent |
| Backend /health data_ready false | Container app log stream; snapshot release | Check source access, HTTP status and latest asset; consider secure read-only GitHub token |
| Stale station message | Station availability endpoint | Respect the freshness gate; select a station with valid data |
| Weather refresh timeout | Refresh workflow logs | Bounded retries are configured; rerun once when upstream recovers, retain old snapshot |
| GHCR publication denied | Publish step | Verify package permissions and image name; do not broaden account access unnecessarily |
| Azure OIDC login error | Deployment job annotation | Compare exact subject, issuer and audience; confirm GitHub identity secrets |
| Monitor failed | Failed monitor step | Read page shell, health and freshness diagnostics; distinguish app outage from upstream staleness |

Use Azure Portal > jalwatch-backend > Monitoring > Log stream for real-time logs. If the container is scaled to zero, a legitimate test request can wake it. Do not set up repeated keep-alive traffic merely to avoid cold starts.

Azure Cloud Shell, Bash (temporary session without storage):

```bash
az containerapp show -n jalwatch-backend -g jalwatch-rg --query "{image:properties.template.containers[0].image,revision:properties.latestReadyRevisionName,ingress:properties.configuration.ingress.fqdn,min:properties.template.scale.minReplicas,max:properties.template.scale.maxReplicas}" -o json
az containerapp ingress cors show -n jalwatch-backend -g jalwatch-rg
```

If you need to store a backend GitHub token, use an appropriately scoped read-only token in Azure Container Apps Secrets and reference it via JALWATCH_SNAPSHOT_TOKEN. Keep it out of Git history, browser code and logs. Rotate expiring tokens and verify readiness afterward.

## 6. Rollback

If a new backend release is faulty, use Azure Portal's **Revisions and replicas** to inspect active and previous revisions. Use a verified previous image tag from the successful GitHub workflow summary if you need to restore an older image.

In Azure Cloud Shell (replace the placeholder with the known working full commit SHA; do not paste the placeholder as a real value):

```bash
az containerapp update -n jalwatch-backend -g jalwatch-rg --image ghcr.io/abhishekr1403/jalwatch-backend:KNOWN_WORKING_COMMIT_SHA
```

Verify /health and a real forecast after rollback. Revert or fix the offending source commit and push normally so that the next automated deployment does not reintroduce it. Do not delete the resource group, force-push history or delete the active data snapshot as a troubleshooting shortcut.

For a frontend rollback, revert the faulty frontend source commit and push to main; let the frontend workflow rebuild.

## 7. Routine maintenance checklist

Weekly:

- Check all GitHub Actions workflows and failure notifications.
- Check Azure Cost Management and the monthly budget.
- Check current snapshot age and latest groundwater/weather dates.
- Test at least one eligible station's forecast and historical graph.
- Confirm the backend remains configured with min 0 and max 1 replicas.

Periodically:

- Review data coverage and the share of eligible stations.
- Review held-out model performance or fresh labelled outcomes when appropriate.
- Review dependencies and security updates. Do not blindly upgrade the inference stack.
- Review snapshot and container image retention, preserving current and rollback versions. Do not delete assets referenced by a running backend.
- Confirm source dataset links remain valid, especially the 2026–2030 telemetry resource when the provider rolls to a new period.
- Review Azure subscription expiry, included allowances and budget thresholds.
- Check scheduled workflows still execute; GitHub may disable inactive public-repository schedules. Enable failure-only notifications in GitHub settings.
- Retraining is a separate project task with chronological evaluation, calibration review and local inference parity. Data refresh alone does not improve model weights.

## 8. Safe cost management

A free allowance is not unlimited hosting. Keep min replicas at 0 and max at 1 for this portfolio deployment, review costs, and avoid creating unnecessary resources or configuring artificial keep-alive calls. If you decide to stop hosting, review resources and actual billing in Azure before deleting anything; resource group deletion is destructive.

See [Azure deployment guide](deployment_guide.md) for architecture and configuration.
