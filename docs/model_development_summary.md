# JalWatch — Model Development Summary

## Training configuration

- Training samples: 40,952
- Input features: 22
- Temporal cross-validation folds: 3
- Primary metric: Macro F1

## Selected candidate

- Model: Histogram Gradient Boosting with persistence
- ML weight: 0.75
- Persistence weight: 0.25
- Class weighting: Balanced
- Maximum leaf nodes: 7

## Temporal cross-validation

- Persistence macro F1: 0.6464
- Hybrid macro F1: 0.6533

## Independent validation

- Validation samples: 8,587
- Hybrid macro F1: 0.7250
- Balanced accuracy: 0.7718
- High-risk recall: 0.8080
- High-risk precision: 0.8118

## Probability calibration

- Calibration samples: 1,735
- Method: Temperature scaling
- Temperature: 1.3748
- Original log loss: 0.7264
- Calibrated log loss: 0.6972

## Experiment tracking

- Experiment: JalWatch_Model_Development
- MLflow version: 3.18.1
- Scikit-learn version: 1.6.1
- Training dataset SHA-256: 6e3350136f461959379138600214be5edcd419c0e4e534af203b7baaa451b3de

The selected candidate remains subject to independent
final test evaluation before deployment approval.