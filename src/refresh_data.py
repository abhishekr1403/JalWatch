import argparse
import json
from pathlib import Path
from datetime import datetime, timezone

import pandas as pd

from src.data.ingestion import download_groundwater
from src.data.cleaning import clean_groundwater
from src.data.weather import refresh_weather


PROJECT_ROOT = Path(__file__).resolve().parents[1]

MODEL_DIR = PROJECT_ROOT / "models" / "jalwatch_v1"
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"

SNAPSHOT_DIR = PROCESSED_DIR / "snapshots"
CURRENT_POINTER = SNAPSHOT_DIR / "current_snapshot.json"

GROUNDWATER_COLUMNS = [
    "station_id",
    "date",
    "groundwater_depth_m",
    "observation_count",
    "observation_span_hours",
    "quality_pass"
]


def refresh(groundwater_csv=None):

    stations = pd.read_csv(
        MODEL_DIR / "station_metadata.csv",
        dtype={
            "station_id": "string",
            "district_code": "string"
        }
    )

    today = (
        pd.Timestamp.now(tz="Asia/Kolkata")
        .normalize()
        .tz_localize(None)
    )

    groundwater_cutoff = today - pd.Timedelta(days=1)
    weather_cutoff = today - pd.Timedelta(days=7)

    if CURRENT_POINTER.exists():

        pointer = json.loads(
            CURRENT_POINTER.read_text(encoding="utf-8")
        )

        current = SNAPSHOT_DIR / pointer["snapshot_id"]

        groundwater_path = current / "groundwater_daily.csv"
        weather_path = current / "weather_daily.csv"

    else:

        groundwater_path = (
            PROCESSED_DIR / "jalwatch_daily.csv"
        )

        weather_path = (
            PROCESSED_DIR / "era5_daily_precipitation.csv"
        )

    groundwater = pd.read_csv(
        groundwater_path,
        usecols=GROUNDWATER_COLUMNS,
        parse_dates=["date"]
    )

    groundwater = groundwater[
        groundwater["station_id"].isin(stations["station_id"])
    ]

    weather = pd.read_csv(
        weather_path,
        parse_dates=["date"]
    )

    source = (
        Path(groundwater_csv)
        if groundwater_csv
        else download_groundwater()
    )

    fresh_groundwater = clean_groundwater(
        source,
        stations,
        groundwater_cutoff
    )

    if fresh_groundwater.empty:
        raise ValueError("No supported groundwater observations.")

    groundwater = pd.concat([
        groundwater,
        fresh_groundwater[GROUNDWATER_COLUMNS]
    ], ignore_index=True).drop_duplicates(
        ["station_id", "date"],
        keep="last"
    )

    weather = refresh_weather(
        weather,
        stations,
        weather_cutoff
    )

    assert not groundwater.duplicated(
        ["station_id", "date"]
    ).any()

    assert not weather.duplicated(
        ["grid_latitude", "grid_longitude", "date"]
    ).any()

    snapshot_id = datetime.now(timezone.utc).strftime(
        "%Y%m%d_%H%M%S_%f"
    )

    destination = SNAPSHOT_DIR / snapshot_id

    destination.mkdir(parents=True, exist_ok=False)

    groundwater.to_csv(
        destination / "groundwater_daily.csv",
        index=False
    )

    weather.to_csv(
        destination / "weather_daily.csv",
        index=False
    )

    manifest = {
        "snapshot_id": snapshot_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "groundwater_source": source.name,
        "groundwater_records": len(groundwater),
        "weather_records": len(weather),
        "latest_valid_groundwater_date": str(
            groundwater.loc[
                groundwater["groundwater_depth_m"].notna(),
                "date"
            ].max().date()
        ),
        "latest_weather_date": str(
            weather["date"].max().date()
        )
    }

    temporary = CURRENT_POINTER.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(manifest, indent=4),
        encoding="utf-8"
    )

    temporary.replace(CURRENT_POINTER)

    print("\nData refresh completed successfully.")

    print(json.dumps(manifest, indent=4))


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--groundwater-csv",
        default=None
    )

    args = parser.parse_args()

    refresh(args.groundwater_csv)