import numpy as np
import pandas as pd


def clean_groundwater(source_path, stations, cutoff_date):

    columns = {
        "Station": "station_id",
        "District LGD Code": "district_code",
        "Latitude": "latitude",
        "Longitude": "longitude",
        "Data Acquisition Time": "timestamp",
        "Groundwater Level Telemetry 6 Hourly (meter)":
            "raw_level"
    }

    data = pd.read_csv(
        source_path,
        usecols=list(columns),
        dtype={
            "Station": "string",
            "District LGD Code": "string"
        }
    ).rename(columns=columns)

    data["station_id"] = (
        data["station_id"].str.strip().str.casefold()
    )

    data["timestamp"] = pd.to_datetime(
        data["timestamp"],
        format="%d-%m-%Y %H:%M",
        errors="coerce"
    )

    data["raw_level"] = pd.to_numeric(
        data["raw_level"],
        errors="coerce"
    )

    data["date"] = data["timestamp"].dt.normalize()

    data = data[
        data["station_id"].isin(stations["station_id"])
        & data["date"].le(cutoff_date)
    ].copy()

    # Preserve observed dates, including rejected readings
    observed_days = data[[
        "station_id", "date"
    ]].drop_duplicates()

    data = data.merge(
        stations[[
            "station_id",
            "district_code",
            "latitude",
            "longitude"
        ]],
        on="station_id",
        suffixes=("", "_reference"),
        validate="many_to_one"
    )

    duplicates = data.duplicated(
        ["station_id", "timestamp"],
        keep=False
    )

    accepted = data[
        data["raw_level"].lt(0)
        & data["raw_level"].abs().le(100)
        & ~data["raw_level"].isin([-99.99, -99.90, 99])
        & ~duplicates
        & data["district_code"].eq(
            data["district_code_reference"]
        )
        & np.isclose(
            data["latitude"],
            data["latitude_reference"],
            atol=1e-6,
            rtol=0
        )
        & np.isclose(
            data["longitude"],
            data["longitude_reference"],
            atol=1e-6,
            rtol=0
        )
    ].copy()

    accepted["groundwater_depth_m"] = (
        -accepted["raw_level"]
    )

    daily = accepted.groupby(
        ["station_id", "date"],
        as_index=False
    ).agg(
        groundwater_depth_m=("groundwater_depth_m", "median"),
        observation_count=("groundwater_depth_m", "count"),
        first_timestamp=("timestamp", "min"),
        last_timestamp=("timestamp", "max")
    )

    daily["observation_span_hours"] = (
        daily["last_timestamp"]
        - daily["first_timestamp"]
    ).dt.total_seconds() / 3600

    daily["quality_pass"] = (
        daily["observation_count"].ge(2)
        & daily["observation_span_hours"].ge(6)
    )

    daily.loc[
        ~daily["quality_pass"],
        "groundwater_depth_m"
    ] = np.nan

    daily = observed_days.merge(
        daily,
        on=["station_id", "date"],
        how="left",
        validate="one_to_one"
    )

    daily["observation_count"] = (
        daily["observation_count"].fillna(0).astype(int)
    )

    daily["quality_pass"] = (
        daily["quality_pass"].eq(True)
    )

    return daily