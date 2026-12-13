import math

import numpy as np
import pandas as pd


def build_features(
    station,
    groundwater,
    weather,
    thresholds,
    forecast_origin
):

    origin = pd.Timestamp(forecast_origin).normalize()

    target_date = origin + pd.Timedelta(days=14)

    station_id = station["station_id"]

    # Groundwater calendar
    groundwater_history = groundwater[
        groundwater["station_id"] == station_id
    ].set_index("date")["groundwater_depth_m"]

    groundwater_history = groundwater_history.reindex(
        pd.date_range(
            origin - pd.Timedelta(days=30),
            origin
        )
    )

    current_depth = groundwater_history.iloc[-1]

    if pd.isna(current_depth):
        raise ValueError("Current groundwater depth unavailable.")

    features = {
        "groundwater_depth_m": current_depth
    }

    # Historical lags and changes
    for lag in [7, 14, 30]:

        lag_depth = groundwater_history.iloc[-(lag + 1)]

        features[f"depth_lag_{lag}d"] = lag_depth

        features[f"depth_change_{lag}d"] = (
            current_depth - lag_depth
        )

    # Rolling groundwater medians
    for window in [7, 14, 30]:

        values = groundwater_history.tail(window)

        features[f"depth_median_{window}d"] = (
            values.median()
            if values.count() >= math.ceil(window / 2)
            else np.nan
        )

    features["valid_days_7d"] = (
        groundwater_history.tail(7).count()
    )

    # Available precipitation data
    weather_end = origin - pd.Timedelta(days=7)

    rainfall = weather[
        weather["grid_latitude"].eq(
            station["grid_latitude"]
        )
        & weather["grid_longitude"].eq(
            station["grid_longitude"]
        )
    ].set_index("date")["precipitation_mm"]

    rainfall = rainfall.reindex(
        pd.date_range(
            weather_end - pd.Timedelta(days=29),
            weather_end
        )
    )

    for window in [7, 14, 30]:

        features[f"rainfall_{window}d"] = (
            rainfall.tail(window).sum(
                min_count=window
            )
        )

    # Seasonal reference thresholds
    reference = thresholds[
        thresholds["station_id"].eq(station_id)
        & thresholds["month"].eq(target_date.month)
    ]

    if len(reference) != 1:
        raise ValueError("Seasonal reference unavailable.")

    reference = reference.iloc[0]

    features["depth_minus_p70"] = (
        current_depth - reference["threshold_70"]
    )

    features["depth_minus_p90"] = (
        current_depth - reference["threshold_90"]
    )

    # Seasonal and geographical features
    features["month_sin"] = np.sin(
        2 * np.pi * target_date.month / 12
    )

    features["month_cos"] = np.cos(
        2 * np.pi * target_date.month / 12
    )

    features["latitude"] = station["latitude"]
    features["longitude"] = station["longitude"]
    features["station_id"] = station_id
    features["district"] = station["district"]

    return pd.DataFrame([features])