# JalWatch — Feature Engineering and Preprocessing

## Prediction task

- Type: Multiclass classification
- Forecast horizon: 14 days
- Target window: Days 8–14
- Target statistic: Median groundwater depth
- Minimum valid target days: 4
- Classes: Normal (0), Moderate (1), High (2)

## Historical reference strategy

- 2023 training: 2021–2022 reference
- 2024 training: 2021–2023 reference
- Validation and testing: 2021–2023 reference

## Features and preprocessing

- Numerical features: 20
- Categorical features: 2
- Total input features: 22
- Transformed features: 155 (training verification)
- Numerical imputation: Median with missing indicators
- Scaling: StandardScaler
- Categorical imputation: Most frequent
- Encoding: OneHotEncoder

## Dataset splits

- Training (2023–2024): 40,952 samples
- Validation (2025): 10,339 samples
- Testing (2026): 19,264 samples

## Leakage prevention

- Chronological dataset splitting
- Non-overlapping target periods across split boundaries
- Seven-day ERA5 availability delay
- Historical reference thresholds established before use
- Preprocessing fitted only on training data
- Missing target labels excluded

## Verification

All preprocessing and implemented leakage checks passed.