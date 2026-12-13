import time

import numpy as np
import pandas as pd
import requests


WEATHER_URL = (
    "https://archive-api.open-meteo.com/v1/archive"
)


def refresh_weather(existing_weather, stations, cutoff_date):

    grids = stations[[
        "grid_latitude",
        "grid_longitude"
    ]].drop_duplicates()

    updates = []

    for _, grid in grids.iterrows():

        lat = grid["grid_latitude"]
        lon = grid["grid_longitude"]

        history = existing_weather[
            existing_weather["grid_latitude"].eq(lat)
            & existing_weather["grid_longitude"].eq(lon)
        ]

        if history.empty:
            raise ValueError(
                f"Missing historical weather grid: {lat}, {lon}"
            )

        start_date = (
            history["date"].max()
            + pd.Timedelta(days=1)
        )

        if start_date > cutoff_date:
            continue

        response = requests.get(
            WEATHER_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "start_date": str(start_date.date()),
                "end_date": str(cutoff_date.date()),
                "daily": "precipitation_sum",
                "models": "era5",
                "timezone": "Asia/Kolkata",
                "cell_selection": "nearest",
                "elevation": "nan"
            },
            timeout=(15, 120)
        )

        response.raise_for_status()

        data = response.json()

        expected_dates = pd.date_range(
            start_date,
            cutoff_date
        ).strftime("%Y-%m-%d").tolist()

        assert data["daily"]["time"] == expected_dates

        assert np.isclose(
            data["latitude"], lat, atol=0.01, rtol=0
        )

        assert np.isclose(
            data["longitude"], lon, atol=0.01, rtol=0
        )

        update = pd.DataFrame({
            "date": pd.to_datetime(data["daily"]["time"]),
            "precipitation_mm": data["daily"]["precipitation_sum"],
            "grid_latitude": lat,
            "grid_longitude": lon
        })

        if not update["precipitation_mm"].ge(0).all():
            raise ValueError("Invalid precipitation response.")

        updates.append(update)

        print(f"Weather updated: {lat}, {lon}")

        time.sleep(0.2)

    if not updates:
        return existing_weather

    return pd.concat(
        [existing_weather, *updates],
        ignore_index=True
    ).drop_duplicates(
        ["grid_latitude", "grid_longitude", "date"],
        keep="last"
    )