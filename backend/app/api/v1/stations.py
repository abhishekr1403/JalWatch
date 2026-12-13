from fastapi import APIRouter, Request, HTTPException, Query

from ...schemas.station import StationResponse
from ...schemas.station import StationAvailabilityResponse, StationHistoryResponse
from ...services.data_service import DataUnavailableError

router = APIRouter(
    prefix="/stations",
    tags=["Stations"]
)

@router.get("", response_model=list[StationResponse])
def get_stations(request: Request, district: str | None = None):
    service = request.app.state.data_service
    return service.get_stations(district)

@router.get("/{station_id}", response_model=StationResponse)
def get_station( station_id: str, request: Request ):

    service = request.app.state.data_service

    station = service.get_station(station_id)

    if station is None:
        raise HTTPException(
            status_code=404,
            detail="Monitoring station not found."
        )

    return station

@router.get(
    "/{station_id}/availability",
    response_model=StationAvailabilityResponse
)
def get_station_availability(
    station_id: str,
    request: Request
):

    data_service = request.app.state.data_service

    station = data_service.resolve_station(station_id)

    if station is None:
        raise HTTPException(
            status_code=404,
            detail="Monitoring station not found."
        )

    prediction_service = (
        request.app.state.prediction_service
    )

    return prediction_service.get_availability(station)


@router.get(
    "/{station_id}/history",
    response_model=StationHistoryResponse
)
def get_station_history(
    station_id: str,
    request: Request,
    days: int = Query(default=90, ge=1, le=365)
):
    service = request.app.state.data_service
    station = service.resolve_station(station_id)

    if station is None:
        raise HTTPException(
            status_code=404,
            detail="Monitoring station not found."
        )

    try:
        return service.get_history(station, days)
    except DataUnavailableError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error)
        ) from error
