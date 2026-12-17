import pandas as pd

from src.features.feature_builder import build_features

from ..core.config import (
    FORECAST_HORIZON_DAYS,
    MAX_GROUNDWATER_AGE_DAYS,
    MIN_VALID_HISTORY_DAYS
)

from .data_service import DataUnavailableError


class PredictionService:

    def __init__(self, model_service, data_service):

        self.model_service = model_service
        self.data_service = data_service

    def prepare_features(self, station, allow_stale=False):

        manifest, groundwater, weather = (
            self.data_service.get_snapshot()
        )

        today = (
            pd.Timestamp.now(tz="Asia/Kolkata")
            .normalize()
            .tz_localize(None)
        )

        observations = groundwater[
            groundwater["station_id"].eq(
                station["station_id"]
            )
            & groundwater["groundwater_depth_m"].notna()
            & groundwater["date"].lt(today)
            ]

        if observations.empty:
            raise DataUnavailableError(
                "No valid groundwater observations available."
            )

        origin = observations["date"].max()

        groundwater_age = (today - origin).days

        stale = groundwater_age > MAX_GROUNDWATER_AGE_DAYS

        if stale and not allow_stale:
            raise DataUnavailableError(
                "Groundwater observations are too old."
            )

        try:

            features = build_features(
                station=station,
                groundwater=groundwater,
                weather=weather,
                thresholds=self.data_service.thresholds,
                forecast_origin=origin
            )

        except ValueError as error:

            raise DataUnavailableError(str(error)) from error

        if (
                features["valid_days_7d"].iloc[0]
                < MIN_VALID_HISTORY_DAYS
        ):
            raise DataUnavailableError(
                "Insufficient recent groundwater history."
            )

        rainfall_columns = [
            "rainfall_7d",
            "rainfall_14d",
            "rainfall_30d"
        ]

        if features[rainfall_columns].isna().any().any():
            raise DataUnavailableError(
                "Required precipitation history is unavailable."
            )

        return origin, features, stale

    def predict(self, station, allow_stale=False):

        origin, features, stale = self.prepare_features(station, allow_stale=allow_stale)

        prediction = self.model_service.predict(features)
        limitations = [
            "Experimental station-level forecast.",
            "Class probability calibration is imperfect.",
            "Not an official groundwater availability assessment."
        ]
        if stale:
            limitations.insert(0, "Historical estimate based on older groundwater observations. The original target dates still apply.")

        return {
        "station_id": station["public_station_id"],

        **prediction,

        "forecast_origin": origin.date(),

        "target_start_date": (
                origin + pd.Timedelta(days=8)
        ).date(),

        "target_end_date": (
                origin
                + pd.Timedelta(days=FORECAST_HORIZON_DAYS)
        ).date(),

        "model_version": (
            self.model_service.policy["model_version"]
        ),

        "data_status": "stale" if stale else "available",

        "limitations": limitations
    }

    def get_availability(self, station):

        try:

            origin, _, stale = self.prepare_features(station, allow_stale=True)

            return {
                "station_id": station["public_station_id"],
                "available": not stale,
                "forecast_origin": None if stale else origin.date(),
                "reason": "Groundwater observations are too old." if stale else None,
                "historical_forecast_origin": origin.date() if stale else None
            }

        except DataUnavailableError as error:

            return {
                "station_id": station["public_station_id"],
                "available": False,
                "forecast_origin": None,
                "reason": str(error)
            }
