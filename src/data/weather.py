import time

import numpy as np
import pandas as pd
import requests


WEATHER_URL = (
    "https://archive-api.open-meteo.com/v1/archive"
)


# Retry only temporary network/API failures; fail immediately on bad requests.
MAX_ATTEMPTS = 3
RETRYABLE_STATUS = {408, 429, 500, 502, 503, 504}


def _request_weather(session, params):
    for attempt in range(1, MAX_ATTEMPTS + 1):
        retry_after = None
        try:
            response = session.get(
                WEATHER_URL,
                params=params,
                timeout=(60, 120)
            )
            response.raise_for_status()
            return response.json()

        except requests.exceptions.HTTPError as error:
            response = error.response
            if response is None or response.status_code not in RETRYABLE_STATUS:
                raise
            if attempt == MAX_ATTEMPTS:
                raise
            retry_after = response.headers.get("Retry-After")
            failure = f"HTTP {response.status_code}"

        except (requests.exceptions.Timeout, requests.exceptions.ConnectionError) as error:
            failure = type(error).__name__
            if attempt == MAX_ATTEMPTS:
                raise

        delay = 15 * (2 ** (attempt - 1))
        if retry_after:
            try:
                # Retry-After is usually a delay in seconds. If the server asks
                # for longer than our bounded retry window, fail safely.
                delay = max(delay, int(retry_after))
            except ValueError:
                from datetime import datetime, timezone
                from email.utils import parsedate_to_datetime

                try:
                    retry_time = parsedate_to_datetime(retry_after)
                    if retry_time.tzinfo is None:
                        retry_time = retry_time.replace(tzinfo=timezone.utc)
                    delay = max(delay, (retry_time - datetime.now(timezone.utc)).total_seconds())
                except (TypeError, ValueError, OverflowError):
                    pass

        if delay > 120:
            raise RuntimeError("Weather API requested a retry delay exceeding 120 seconds.")

        print(
            f"Weather request failed for {params['latitude']}, "
            f"{params['longitude']} ({failure}; attempt {attempt}/{MAX_ATTEMPTS}). "
            f"Retrying in {delay:.0f}s.",
            flush=True
        )
        time.sleep(delay)


def refresh_weather(existing_weather, stations, cutoff_date):

    grids = stations[[
        "grid_latitude",
        "grid_longitude"
    ]].drop_duplicates()

    updates = []

    # Reuse the HTTPS connection when supported by the server.
    with requests.Session() as session:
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

            data = _request_weather(
                session,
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
                }
            )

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

            print(f"Weather updated: {lat}, {lon}", flush=True)

            time.sleep(1.0)

    if not updates:
        return existing_weather

    return pd.concat(
        [existing_weather, *updates],
        ignore_index=True
    ).drop_duplicates(
        ["grid_latitude", "grid_longitude", "date"],
        keep="last"
    )