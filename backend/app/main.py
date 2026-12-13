from contextlib import asynccontextmanager

from fastapi import FastAPI, Request

from .core.config import (
    APP_NAME,
    APP_VERSION,
    API_PREFIX
)

from .services.model_service import ModelService
from .services.data_service import DataService
from .api.v1.router import api_router
from .services.prediction_service import PredictionService
from .services.data_service import DataUnavailableError

@asynccontextmanager
async def lifespan(app: FastAPI):

    app.state.model_service = ModelService()
    app.state.data_service = DataService()

    app.state.prediction_service = PredictionService(
        app.state.model_service,
        app.state.data_service
    )

    yield

app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description="Keralam groundwater risk forecasting API",
    lifespan=lifespan
)

app.include_router(
    api_router,
    prefix=API_PREFIX
)

@app.get("/", tags=["General"])
def root():
    return {
        "application": APP_NAME,
        "version": APP_VERSION
    }

@app.get("/health", tags=["General"])
def health(request: Request):

    model_service = request.app.state.model_service
    data_service = request.app.state.data_service

    try:

        manifest, _, _ = data_service.get_snapshot()
        data_ready = True

    except DataUnavailableError:

        manifest = {}
        data_ready = False

    return {
        "status": "ready" if data_ready else "model_ready",
        "model_version": model_service.policy["model_version"],
        "supported_stations": len(data_service.stations),
        "data_ready": data_ready,
        "snapshot_id": manifest.get("snapshot_id")
    }