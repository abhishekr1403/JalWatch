from datetime import date

from pydantic import BaseModel

class StationResponse(BaseModel):
    station_id: str
    station_name: str
    district: str
    district_code: str
    latitude: float
    longitude: float

class StationAvailabilityResponse(BaseModel):

    station_id: str
    available: bool
    forecast_origin: date | None
    reason: str | None
    historical_forecast_origin: date | None = None


class HistoryPoint(BaseModel):
    date: date
    groundwater_depth_m: float | None
    precipitation_mm: float | None
    quality_pass: bool


class StationHistoryResponse(BaseModel):
    station_id: str
    start_date: date
    end_date: date
    latest_valid_groundwater_date: date | None
    latest_weather_date: date | None
    observations: list[HistoryPoint]
