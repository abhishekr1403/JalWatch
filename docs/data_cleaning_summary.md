# JalWatch — Data Cleaning Summary

## Groundwater cleaning

- Raw observations: 853,704
- Accepted observations: 631,692
- Excluded observations: 222,012
- Retained stations: 118
- Districts represented: 14

## Daily aggregation

- Total station-days: 169,105
- Accepted station-days: 165,336
- Missing groundwater depth: 3,769

## Weather integration

- Weather source: Open-Meteo ERA5
- Unique grid locations: 51
- Weather observations: 112,710
- Missing combined precipitation: 276
- Unexpected missing precipitation: 0

## Limitations

- Station eligibility remains provisional.
- Suspected sensor codes and extreme measurements were quarantined.
- Station coordinate checks were preliminary.
- Source timestamps are provisionally treated as local IST.
- Missing groundwater and precipitation were not imputed.
- ERA5 publication delay must be respected during feature engineering.