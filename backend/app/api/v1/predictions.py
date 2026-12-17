from fastapi import APIRouter, Request, HTTPException

from ...schemas.prediction import (
    PredictionRequest,
    PredictionResponse
)

from ...services.data_service import DataUnavailableError


router = APIRouter(
    prefix="/predictions",
    tags=["Predictions"]
)


@router.post(
    "",
    response_model=PredictionResponse
)
def predict(
    payload: PredictionRequest,
    request: Request
):

    data_service = request.app.state.data_service

    station = data_service.resolve_station(
        payload.station_id
    )

    if station is None:

        raise HTTPException(
            status_code=404,
            detail="Monitoring station not found."
        )

    service = request.app.state.prediction_service

    try:

        return service.predict(station, allow_stale=payload.allow_stale)

    except DataUnavailableError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error)
        ) from error