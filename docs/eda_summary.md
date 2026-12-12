# JalWatch — Exploratory Data Analysis

## Development data

- Period: 2021–2024
- Valid groundwater records: 123,208
- Stations: 118
- Median station coverage: 82.34%

## Key findings

- Groundwater depth distribution is right-skewed.
- Seasonal groundwater behavior differs across stations.
- Antecedent rainfall is negatively associated with
  groundwater depth.
- The 30-day rainfall window shows the strongest median
  Spearman correlation (-0.633).

## Forecast design

- Selected horizon: 14 days.
- Outcome: Median depth during days 8–14.
- Minimum valid target observations: 4.
- Historical reference period: 2021–2023.
- Exploratory classification period: 2024.

## Classification feasibility

- Supported station-month combinations: 1,169
- Stations with seasonal thresholds: 114
- Labeled exploratory samples: 22,137
- Normal: 62.47%
- Moderate: 11.81%
- High: 25.73%

The classes represent relative historical groundwater
conditions, not official drought classifications.