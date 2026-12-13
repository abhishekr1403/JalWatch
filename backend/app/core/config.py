from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[3]

MODEL_DIR = PROJECT_ROOT / "models" / "jalwatch_v1"

PROCESSED_DATA_DIR = PROJECT_ROOT / "data" / "processed"

APP_NAME = "JalWatch API"

APP_VERSION = "1.0.0"

API_PREFIX = "/api/v1"

SNAPSHOT_DIR = PROCESSED_DATA_DIR / "snapshots"

FORECAST_HORIZON_DAYS = 14

MAX_GROUNDWATER_AGE_DAYS = 7

MIN_VALID_HISTORY_DAYS = 4