from collections import Counter

from backend.app.services.model_service import ModelService
from backend.app.services.data_service import (
    DataService,
    DataUnavailableError
)
from backend.app.services.prediction_service import PredictionService


data_service = DataService()

prediction_service = PredictionService(
    ModelService(),
    data_service
)

available = []
unavailable = Counter()

for station in data_service.stations.to_dict(orient="records"):

    try:

        result = prediction_service.predict(station)

        available.append({
            "station_id": result["station_id"],
            "station_name": station["station_name"],
            "forecast_origin": result["forecast_origin"]
        })

    except DataUnavailableError as error:

        unavailable[str(error)] += 1

print("Available stations:", len(available))
print("Unavailable stations:", sum(unavailable.values()))

print("\nUnavailable reasons:")
print(dict(unavailable))

print("\nAvailable station examples:")

for station in available[:5]:
    print(station)

import pandas as pd

_, groundwater, _ = data_service.get_snapshot()

today = (
    pd.Timestamp.now(tz="Asia/Kolkata")
    .normalize()
    .tz_localize(None)
)

latest_observed = groundwater.groupby(
    "station_id"
)["date"].max()

latest_valid = groundwater[
    groundwater["groundwater_depth_m"].notna()
].groupby("station_id")["date"].max()

coverage = data_service.stations[[
    "station_id",
    "station_name",
    "district"
]].copy()

coverage["latest_observed"] = (
    coverage["station_id"].map(latest_observed)
)

coverage["latest_valid"] = (
    coverage["station_id"].map(latest_valid)
)

coverage["observation_age_days"] = (
    today - coverage["latest_observed"]
).dt.days

coverage["valid_age_days"] = (
    today - coverage["latest_valid"]
).dt.days

stale = coverage[
    coverage["valid_age_days"].gt(7)
].copy()

print("\nStale station age distribution:")

print(stale["valid_age_days"].describe())

print("\nStations without recent source observations:")

print(stale["observation_age_days"].gt(7).sum())

print("\nStations with recent but rejected observations:")

print(stale["observation_age_days"].le(7).sum())