from pathlib import Path

import pandas as pd
import numpy as np


PROJECT_ROOT = Path(__file__).resolve().parents[1]

EXPANSION_DIR = PROJECT_ROOT / "data" / "raw" / "expansion"

VALUE_COLUMN = "Groundwater Level Telemetry 6 Hourly (meter)"

columns = [
    "Station",
    "District",
    "Latitude",
    "Longitude",
    "Data Acquisition Time",
    VALUE_COLUMN
]


def load_dataset(filename):

    df = pd.read_csv(
        EXPANSION_DIR / filename,
        usecols=columns,
        dtype={"Station": "string"}
    )

    df["station_id"] = (
        df["Station"].str.strip().str.casefold()
    )

    df["date"] = pd.to_datetime(
        df["Data Acquisition Time"],
        format="%d-%m-%Y %H:%M",
        errors="coerce"
    ).dt.normalize()

    df["measurement"] = pd.to_numeric(
        df[VALUE_COLUMN],
        errors="coerce"
    )

    return df


historical = load_dataset(
    "gwl_tel_6_hourly_cgwb_kl_2021_2025.csv"
)

recent = load_dataset(
    "gwl_tel_6_hourly_cgwb_kl_2026_2030.csv"
)

print("Historical records:", len(historical))
print("Historical stations:", historical["station_id"].nunique())

print("Recent records:", len(recent))
print("Recent stations:", recent["station_id"].nunique())

print("Recent districts:", recent["District"].nunique())
print("Latest observation:", recent["date"].max())

today = (
    pd.Timestamp.now(tz="Asia/Kolkata")
    .normalize()
    .tz_localize(None)
)

fresh = recent[
    recent["date"].ge(today - pd.Timedelta(days=7))
    & recent["date"].lt(today)
    & np.isfinite(recent["measurement"])
]

recent_coverage = fresh.groupby(
    "station_id"
)["date"].nunique()

candidate_stations = set(
    recent_coverage[recent_coverage.ge(4)].index
)

historical_stations = set(
    historical["station_id"].dropna()
)

print("\nStations with recent numeric observations:",
      len(recent_coverage))

print("Stations with at least four recent observation days:",
      len(candidate_stations))

print("These stations also present in historical data:",
      len(candidate_stations & historical_stations))

print("\nMeasurement distribution:")

print(recent["measurement"].describe())

print("\nMost frequent measurement values:")

print(recent["measurement"].value_counts().head(10))

combined = pd.concat(
    [historical, recent],
    ignore_index=True
)

combined["timestamp"] = pd.to_datetime(
    combined["Data Acquisition Time"],
    format="%d-%m-%Y %H:%M",
    errors="coerce"
)

# Provisional screening only
screened = combined[
    combined["measurement"].lt(0)
    & combined["measurement"].abs().le(100)
    & ~combined["measurement"].isin([-99.99, -99.90])
    & combined["timestamp"].notna()
].copy()

screened["depth_m"] = -screened["measurement"]

daily_cgwb = screened.groupby(
    ["station_id", "date"],
    as_index=False
).agg(
    depth_m=("depth_m", "median"),
    observations=("depth_m", "count"),
    first_timestamp=("timestamp", "min"),
    last_timestamp=("timestamp", "max")
)

daily_cgwb["span_hours"] = (
    daily_cgwb["last_timestamp"]
    - daily_cgwb["first_timestamp"]
).dt.total_seconds() / 3600

daily_cgwb = daily_cgwb[
    daily_cgwb["observations"].ge(2)
    & daily_cgwb["span_hours"].ge(6)
]

fresh_daily = daily_cgwb[
    daily_cgwb["date"].ge(today - pd.Timedelta(days=7))
    & daily_cgwb["date"].lt(today)
]

quality_candidates = set(
    fresh_daily.groupby("station_id")
    .size()
    .loc[lambda x: x.ge(4)]
    .index
)

print("\nQuality-screened station-days:", len(daily_cgwb))

print("Stations with at least four quality-screened recent days:",
      len(quality_candidates))

daily_cgwb["year"] = daily_cgwb["date"].dt.year

yearly_coverage = daily_cgwb.pivot_table(
    index="station_id",
    columns="year",
    values="date",
    aggfunc="nunique",
    fill_value=0
).reindex(
    columns=range(2021, 2027),
    fill_value=0
)

reference_support = yearly_coverage[
    [2021, 2022, 2023]
].ge(90).sum(axis=1)

training_support = yearly_coverage[
    [2023, 2024]
].sum(axis=1)

historical_candidates = set(
    yearly_coverage[
        reference_support.ge(2)
        & training_support.ge(365)
    ].index
)

print("Stations with provisional historical coverage:",
      len(historical_candidates))

print("Stations satisfying recent and historical screening:",
      len(quality_candidates & historical_candidates))

manual = pd.read_csv(
    EXPANSION_DIR
    / "gwl_manual_quarterly_cgwb_kl_2021_2025.csv",
    dtype={"Station": "string"}
)

print("\nManual reference shape:", manual.shape)

print("Manual reference columns:", manual.columns.tolist())

manual_stations = set(
    manual["Station"]
    .str.strip()
    .str.casefold()
    .dropna()
)

print("Matching telemetry and manual station names:",
      len(manual_stations & historical_stations))

print("\nHistorical records by year:")

print(
    historical["date"].dt.year
    .value_counts(dropna=False)
    .sort_index()
)

print("\nHistorical date range:")

print("Earliest:", historical["date"].min())
print("Latest:", historical["date"].max())

print("\nYearly quality-screened coverage:")

print(yearly_coverage.describe())

print("\nStations with at least 90 valid days per year:")

print(yearly_coverage.ge(90).sum(axis=0))

print("\nStations satisfying reference coverage alone:")

print(reference_support.ge(2).sum())

print("\nStations satisfying training coverage alone:")

print(training_support.ge(365).sum())