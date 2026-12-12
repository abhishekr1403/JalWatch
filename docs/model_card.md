# JalWatch Model Card — Version 1.0.0

## Model

Hybrid Histogram Gradient Boosting classifier.

- Machine learning weight: 75%
- Persistence weight: 25%
- Forecast horizon: 14 days
- Input features: 22
- Classes: Normal, Moderate, High

## Intended use

Experimental station-level groundwater risk forecasting
and public awareness.

## Training and evaluation

- Training: 40,952 samples (2023–2024)
- Validation and calibration: 2025
- Final testing: 19,264 samples (2026)
- Independently evaluated stations: 100
- Evaluated districts: 13

## Final test performance

- Accuracy: 81.17%
- Macro F1: 0.7250
- Balanced accuracy: 73.58%
- High-risk recall: 79.22%
- High-risk precision: 79.29%
- Persistence macro F1: 0.7038

## Probability evaluation

- Temperature: 1.3748
- Uncalibrated test log loss: 0.5337
- Calibrated test log loss: 0.5609
- Multiclass Brier score: 0.2994

## Limitations

- Moderate-risk classification remains comparatively weak.
- Probability calibration is imperfect.
- Performance varies by station and season.
- Wayanad was not represented in final testing.
- Forecasts depend on data quality and source availability.
- The model does not predict water availability at individual
  household wells or provide official drought classifications.

## Release policy

Approved for experimental product development, subject to
local inference verification, data freshness controls and
successful application integration.