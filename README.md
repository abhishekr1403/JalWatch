# JalWatch

**Groundwater intelligence for Keralam (Kerala), India.**

JalWatch is an experimental, end-to-end machine learning application that forecasts relative seasonal groundwater risk at supported monitoring stations. It combines historical groundwater telemetry, rainfall observations, and seasonal patterns in a responsive web application.

[![Live application](https://img.shields.io/badge/Live%20application-Open%20JalWatch-287C61)](https://jalwatch.devs.li)
[![Backend CI/CD](https://github.com/abhishekr1403/JalWatch/actions/workflows/publish-backend.yaml/badge.svg)](https://github.com/abhishekr1403/JalWatch/actions/workflows/publish-backend.yaml)
[![Data refresh](https://github.com/abhishekr1403/JalWatch/actions/workflows/refresh-data.yaml/badge.svg)](https://github.com/abhishekr1403/JalWatch/actions/workflows/refresh-data.yaml)
[![Production monitoring](https://github.com/abhishekr1403/JalWatch/actions/workflows/monitor-prediction.yaml/badge.svg)](https://github.com/abhishekr1403/JalWatch/actions/workflows/monitor-prediction.yaml)

**Live demo:** [JalWatch](https://jalwatch.devs.li)

**Fallback Azure URL:** [Open JalWatch on Azure](https://lemon-pond-076686e00.4.azurestaticapps.net)

> Research and public-awareness prototype, not an official groundwater availability, safety or drought assessment. Forecasts depend on the availability and quality of monitoring observations.

## Features

- Station-level Normal, Moderate and High relative seasonal groundwater risk forecasts.
- A 14-day horizon, forecasting the typical depth during days 8–14 after the observation origin.
- Automatic reconstruction of model features from historical station observations and rainfall; users only select a monitoring station.
- Explicit station-level forecast availability and freshness checks.
- Station Insights with historical groundwater depth and rainfall charts.
- Responsive, multi-page React frontend, light/dark modes and forecast-specific risk styling.
- Automated data ingestion, versioned snapshots, Docker builds, Azure deployment and production monitoring.

## Machine learning

The prediction target is a three-class label derived from median groundwater depth during days 8–14, compared with the station's historical seasonal reference thresholds (70th and 90th percentiles). At least four valid target days are required during supervised training.

| Pipeline component | Implementation |
|---|---|
| Task | Multiclass classification |
| Input contract | 22 features: 20 numerical, 2 categorical |
| Features | Groundwater history and trends, rainfall accumulations, seasonal context and station metadata |
| Preprocessing | Training-only imputation, scaling and categorical encoding |
| Benchmark | Dummy classifier and seasonal risk persistence |
| Final model | Hybrid Histogram Gradient Boosting classifier |
| Hybrid weights | 75% ML and 25% persistence |
| Calibration | Temperature scaling |
| Tracking | MLflow |
| Training | 40,952 samples, 2023–2024 |
| Validation and calibration | 2025; 10,339 records in validation dataset before further splitting |
| Held-out test | 19,264 samples, 2026; 100 stations across 13 districts |

### Held-out test performance

| Metric | Final hybrid | Persistence |
|---|---:|---:|
| Accuracy | **81.17%** | 80.78% |
| Macro F1 | **0.7250** | 0.7038 |
| Balanced accuracy | **73.58%** | 70.21% |
| High-risk recall | 79.22% | 79.29% |
| High-risk precision | 79.29% | 79.35% |

The hybrid improved held-out macro F1 by approximately 0.0212 over persistence. Moderate-risk classification remains a limitation (F1 approximately 0.49). Calibration improved reserved calibration log loss but worsened held-out test log loss from 0.5337 to 0.5609; the displayed class scores are not perfectly calibrated probabilities.

Chronological splitting, historical-only reference construction, non-overlapping targets across split boundaries, and a seven-day ERA5 availability delay were used to reduce leakage. See the [model card](docs/model_card.md) and [feature engineering summary](docs/feature_engineering_summary.md).

## Data

| Source | Purpose |
|---|---|
| [National Water Data Portal](https://nwdp.nwic.gov.in/) | Kerala Ground Water Department telemetry and manual reference observations |
| [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) | Daily ERA5 precipitation at matched weather grids |

The initial telemetry audit covered 853,704 records from 205 stations. Quality screening retained 118 stations for development; the final model was independently evaluated at 100 stations in 13 districts. Wayanad was not represented in the final test.

Forecast availability varies over time. The application does not assume that every supported station has recent valid observations. An initial operational audit found 47 of 100 stations eligible to forecast; this was a point-in-time result, not a permanent coverage guarantee.

Data files are intentionally excluded from Git history. Validated operational snapshots are stored as versioned ZIP assets in [GitHub Releases](https://github.com/abhishekr1403/JalWatch/releases/tag/jalwatch-data). See the [source manifest](docs/source_manifest.csv) and original providers for provenance and applicable reuse terms.

## System architecture

```mermaid
flowchart TD
    U[User] --> FE[Azure Static Web Apps - React]
    FE --> BE[Azure Container Apps - FastAPI]
    BE --> ML[Feature builder and hybrid ML model]
    BE --> SNAP[Latest validated snapshot]
    NWDP[Groundwater telemetry] --> REF[Daily GitHub Actions refresh]
    ERA[ERA5 rainfall] --> REF
    REF --> REL[GitHub Releases - versioned data]
    REL --> SNAP
    GIT[Backend code push] --> CI[Build and smoke test Docker image]
    CI --> GHCR[GitHub Container Registry]
    GHCR --> CD[OIDC authenticated Azure deployment]
    CD --> BE
    MON[Daily production monitoring] --> FE
    MON --> BE
```

### Technology stack

| Layer | Tools |
|---|---|
| Analysis and modeling | Python 3.12, pandas, NumPy, scikit-learn, MLflow, Google Colab |
| Backend | FastAPI, Pydantic, Uvicorn, joblib |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Environment and packaging | uv, npm, Docker, Docker Compose |
| Cloud | Azure Container Apps, Azure Static Web Apps |
| MLOps | GitHub Actions, GHCR, GitHub Releases, Microsoft Entra OIDC |

## Run locally

Prerequisites: Git, Python 3.12, uv and Docker Desktop. Run these commands from the repository root.

```cmd
git clone https://github.com/abhishekr1403/JalWatch.git
cd JalWatch
uv sync --locked
uv run python -m src.data.snapshot_store pull --repository abhishekr1403/JalWatch
docker compose up -d --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| Backend health | http://localhost:8001/health |
| Swagger API | http://localhost:8001/docs |

The release must be accessible and contain a valid snapshot. The local Compose backend uses the restored snapshot directory through a read-only mount.

Run the backend tests:

```cmd
uv run python -m pytest backend/tests -v
```

Stop the local containers:

```cmd
docker compose down
```

More operation and deployment instructions are available in the guides below.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Model and snapshot readiness |
| GET | /api/v1/stations | Supported monitoring stations |
| GET | /api/v1/stations/{station_id} | Station metadata |
| GET | /api/v1/stations/{station_id}/availability | Forecast eligibility and observation origin |
| GET | /api/v1/stations/{station_id}/history | Historical station observations |
| POST | /api/v1/predictions | Predict relative seasonal groundwater risk |

Use a public station identifier returned by the station API, not a raw station name or an arbitrary location.

## Repository structure

```text
JalWatch/
├── .github/workflows/  # Data refresh, backend CI/CD, frontend CI/CD, monitor
├── backend/           # FastAPI application and tests
├── frontend/          # React application
├── docs/              # Research and operation documentation
├── models/jalwatch_v1/ # Frozen production model and feature contract
├── notebooks/         # ML development notebooks
├── reports/           # Evaluation outputs
├── src/               # Data and model utilities
├── Dockerfile
├── docker-compose.yaml
├── pyproject.toml
└── uv.lock
```

## Documentation

- [Dataset audit](docs/dataset_audit_summary.md)
- [Data cleaning](docs/data_cleaning_summary.md)
- [Data dictionary](docs/data_dictionary.csv)
- [Exploratory data analysis](docs/eda_summary.md)
- [Feature engineering](docs/feature_engineering_summary.md)
- [Feature contract](docs/feature_contract.json)
- [Model development](docs/model_development_summary.md)
- [Model card and final evaluation](docs/model_card.md)
- [Azure deployment guide](docs/deployment_guide.md)
- [Maintenance guide](docs/maintenance_guide.md)

## Limitations and future work

Forecasts are relative to station-specific seasonal history, not absolute household well availability. Coverage is limited by telemetry quality, missing observations and the evaluated model's station scope. Model performance may vary by season and location. Future improvements could include broader validated station coverage, stronger Moderate-class performance, calibration, drift evaluation and a formally validated retraining pipeline.

## Author

Built by [Abhishek](https://github.com/abhishekr1403), as an applied AI/ML and MLOps portfolio project.
