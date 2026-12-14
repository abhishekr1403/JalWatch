import hashlib
import logging
import os
import time
from pathlib import Path
import pandas as pd
import json
from threading import Lock, Thread

from src.data.snapshot_store import pull_latest_snapshot

from ..core.config import MODEL_DIR
from ..core.config import SNAPSHOT_DIR

logger = logging.getLogger(__name__)


class DataUnavailableError(RuntimeError):
    pass

class DataService:

    def __init__(self):

        self.stations = pd.read_csv(
            MODEL_DIR / "station_metadata.csv",
            dtype={
                "station_id": "string",
                "district_code": "string"
            }
        )

        self.stations["public_station_id"] = (
            self.stations["station_id"].apply(
                lambda value: "jw-" + hashlib.sha256(
                    value.encode("utf-8")
                ).hexdigest()[:12]
            )
        )

        self.thresholds = pd.read_csv(
            MODEL_DIR / "reference_thresholds.csv"
        )

        self._snapshot = None
        self._snapshot_lock = Lock()

        # Local mode continues to use the existing read-only Docker bind mount.
        # Cloud mode caches the release asset in writable, disposable storage.
        self._snapshot_repository = os.getenv("JALWATCH_SNAPSHOT_REPOSITORY", "").strip()
        default_dir = Path("/tmp/jalwatch-snapshots") if self._snapshot_repository else SNAPSHOT_DIR
        self.snapshot_dir = Path(os.getenv("JALWATCH_SNAPSHOT_DIR", str(default_dir)))
        self._remote_lock = Lock()
        self._remote_running = False
        self._next_remote_check = 0.0

        if self._snapshot_repository:
            self._remote_running = True
            self._sync_remote_snapshot()

        assert self.stations["public_station_id"].is_unique

    def get_stations(self, district=None):

        stations = self.stations

        if district:
            stations = stations[
                stations["district"].str.casefold()
                == district.strip().casefold()
            ]

        records = stations.to_dict(orient="records")

        return [
            self.public_record(record)
            for record in records
        ]

    def resolve_station(self, station_id):

        station = self.stations[
            self.stations["public_station_id"] == station_id
        ]

        if station.empty:
            return None

        return station.iloc[0].to_dict()

    def get_station(self, station_id):

        station = self.resolve_station(station_id)

        if station is None:
            return None

        return self.public_record(station)

    @staticmethod
    def public_record(record):

        result = record.copy()

        result["station_id"] = result.pop("public_station_id")

        return result

    def _sync_remote_snapshot(self):
        retry_delay = 1800
        try:
            manifest = pull_latest_snapshot(self._snapshot_repository, self.snapshot_dir)
            logger.info("JalWatch snapshot available: %s", manifest["snapshot_id"])
        except Exception as error:
            # A failed download never replaces the active snapshot pointer.
            has_snapshot = (self.snapshot_dir / "current_snapshot.json").is_file()
            response = getattr(error, "response", None)
            status = getattr(response, "status_code", None)
            headers = getattr(response, "headers", {})
            remaining = headers.get("X-RateLimit-Remaining", "unknown")

            # On a cold start, retry transient failures sooner. Respect rate
            # limits and keep ordinary refresh failures on the five-minute interval.
            retry_delay = 300 if has_snapshot or status in (401, 403, 404, 429) else 30
            try:
                if headers.get("Retry-After"):
                    retry_delay = max(retry_delay, int(headers["Retry-After"]))
                if remaining == "0" and headers.get("X-RateLimit-Reset"):
                    retry_delay = max(
                        retry_delay,
                        int(headers["X-RateLimit-Reset"]) - time.time() + 1
                    )
            except (TypeError, ValueError):
                pass

            logger.warning(
                "Could not refresh remote snapshot; cached_snapshot=%s; "
                "error=%s; http_status=%s; rate_limit_remaining=%s; retry_in=%.0fs",
                has_snapshot, type(error).__name__, status, remaining, retry_delay
            )
        finally:
            with self._remote_lock:
                self._remote_running = False
                self._next_remote_check = time.monotonic() + retry_delay

    def _maybe_refresh_remote_snapshot(self):
        if not self._snapshot_repository:
            return
        with self._remote_lock:
            if self._remote_running or time.monotonic() < self._next_remote_check:
                return
            self._remote_running = True
            Thread(target=self._sync_remote_snapshot, daemon=True).start()

    def get_snapshot(self):

        # Never block ordinary reads while an existing cache is being updated.
        self._maybe_refresh_remote_snapshot()

        with self._snapshot_lock:

            pointer = self.snapshot_dir / "current_snapshot.json"

            try:

                manifest = json.loads(
                    pointer.read_text(encoding="utf-8")
                )

                snapshot_id = manifest["snapshot_id"]

                if (
                        self._snapshot is not None
                        and self._snapshot[0]["snapshot_id"] == snapshot_id
                ):
                    return self._snapshot

                directory = self.snapshot_dir / snapshot_id

                groundwater = pd.read_csv(
                    directory / "groundwater_daily.csv",
                    parse_dates=["date"]
                )

                weather = pd.read_csv(
                    directory / "weather_daily.csv",
                    parse_dates=["date"]
                )

                self._snapshot = (
                    manifest,
                    groundwater,
                    weather
                )

                return self._snapshot

            except (OSError, ValueError, KeyError) as error:

                raise DataUnavailableError(
                    "Validated data snapshot unavailable."
                ) from error

    def get_history(self, station, days=90):

        _, groundwater, weather = self.get_snapshot()

        history = groundwater[
            groundwater["station_id"].eq(station["station_id"])
        ].copy()

        if history.empty:
            raise DataUnavailableError(
                "Historical groundwater data unavailable."
            )

        end_date = history["date"].max()
        start_date = end_date - pd.Timedelta(days=days - 1)

        latest_valid = history.loc[
            history["groundwater_depth_m"].notna(), "date"
        ].max()

        station_weather = weather[
            weather["grid_latitude"].eq(station["grid_latitude"])
            & weather["grid_longitude"].eq(station["grid_longitude"])
        ]

        latest_weather = station_weather["date"].max()

        calendar = pd.DataFrame({
            "date": pd.date_range(start_date, end_date)
        })

        combined = calendar.merge(
            history[["date", "groundwater_depth_m", "quality_pass"]],
            on="date",
            how="left",
            validate="one_to_one"
        ).merge(
            station_weather[["date", "precipitation_mm"]],
            on="date",
            how="left",
            validate="one_to_one"
        )

        observations = []

        for _, row in combined.iterrows():
            observations.append({
                "date": row["date"].date(),
                "groundwater_depth_m": (
                    float(row["groundwater_depth_m"])
                    if pd.notna(row["groundwater_depth_m"])
                    else None
                ),
                "precipitation_mm": (
                    float(row["precipitation_mm"])
                    if pd.notna(row["precipitation_mm"])
                    else None
                ),
                "quality_pass": bool(row["quality_pass"])
                    if pd.notna(row["quality_pass"]) else False
            })

        return {
            "station_id": station["public_station_id"],
            "start_date": start_date.date(),
            "end_date": end_date.date(),
            "latest_valid_groundwater_date": (
                latest_valid.date() if pd.notna(latest_valid) else None
            ),
            "latest_weather_date": (
                latest_weather.date() if pd.notna(latest_weather) else None
            ),
            "observations": observations
        }
