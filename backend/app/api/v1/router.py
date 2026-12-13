from fastapi import APIRouter

from .stations import router as stations_router
from .predictions import router as prediction_router

api_router = APIRouter()

api_router.include_router(stations_router)
api_router.include_router(prediction_router)