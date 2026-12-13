import json

import numpy as np
import pandas as pd

from backend.app.core.config import (
    MODEL_DIR,
    PROCESSED_DATA_DIR
)

from src.features.feature_builder import build_features


def test_feature_builder_parity():

    groundwater = pd.read_csv(
        PROCESSED_DATA_DIR / "jalwatch_daily.csv",
        parse_dates=["date"]
    )

    weather = pd.read_csv(
        PROCESSED_DATA_DIR / "era5_daily_precipitation.csv",
        parse_dates=["date"]
    )

    training = pd.read_csv(
        PROCESSED_DATA_DIR / "train_modeling.csv",
        parse_dates=["date"]
    )

    stations = pd.read_csv(
        MODEL_DIR / "station_metadata.csv"
    )

    thresholds = pd.read_csv(
        MODEL_DIR / "reference_thresholds.csv"
    )

    contract = json.loads(
        (MODEL_DIR / "feature_contract.json").read_text()
    )

    candidates = training[
        training["date"].dt.year.eq(2024)
        & training["station_id"].isin(
            stations["station_id"]
        )
    ]

    samples = candidates.sample(
        n=5,
        random_state=42
    )

    for _, sample in samples.iterrows():

        station = stations[
            stations["station_id"].eq(
                sample["station_id"]
            )
        ].iloc[0].to_dict()

        generated = build_features(
            station,
            groundwater,
            weather,
            thresholds,
            sample["date"]
        )

        numerical = contract["numerical_features"]

        np.testing.assert_allclose(
            generated[numerical].iloc[0].to_numpy(dtype=float),
            sample[numerical].to_numpy(dtype=float),
            rtol=1e-7,
            atol=1e-8,
            equal_nan=True
        )

        for column in contract["categorical_features"]:

            assert generated[column].iloc[0] == sample[column]