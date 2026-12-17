from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, ConfigDict

class PredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    station_id: str = Field(
        min_length=1,
        max_length=200
    )
    allow_stale: bool = False

class ClassScores(BaseModel):
    Normal: float = Field(ge=0, le=1)
    Moderate: float = Field(ge=0, le=1)
    High: float = Field(ge=0, le=1)

class PredictionResponse(BaseModel):
    station_id: str

    risk_class: Literal[
        "Normal",
        "Moderate",
        "High"
    ]

    class_scores: ClassScores

    forecast_origin: date
    target_start_date: date
    target_end_date: date

    model_version: str
    data_status: str
    limitations: list[str]