from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from scipy.special import softmax

MODEL_DIR = (
    Path(__file__).resolve().parents[1]
    / "models"
    / "jalwatch_v1"
)

model = joblib.load(
    MODEL_DIR / "jalwatch_model.joblib"
)

policy = json.loads(
    (MODEL_DIR / "model_policy.json").read_text()
)

contract = json.loads(
    (MODEL_DIR / "feature_contract.json").read_text()
)

fixture = json.loads(
    (MODEL_DIR / "inference_parity.json").read_text()
)

X = pd.DataFrame(
    [fixture["features"]]
)[contract["feature_columns"]]

ml_scores = model.predict_proba(X)

persistence = np.select(
    [
        X["depth_minus_p70"].le(0),
        X["depth_minus_p90"].le(0)
    ],
    [0, 1],
    default=2
)

hybrid_scores = (
    policy["ml_weight"] * ml_scores
    + policy["persistence_weight"]
    * np.eye(3)[persistence]
)

probabilities = softmax(
    np.log(np.clip(hybrid_scores, 1e-12, 1.0))
    / policy["temperature"],
    axis=1
)

assert np.allclose(
    probabilities[0],
    fixture["expected_probabilities"]
)

assert int(probabilities.argmax(axis=1)[0]) == (
    fixture["expected_class"]
)

print("Model loaded successfully.")
print("Local inference parity verified.")
print("Production model package is ready.")