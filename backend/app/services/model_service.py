import json
import joblib
import numpy as np
import pandas as pd
from scipy.special import softmax

from ..core.config import MODEL_DIR

class ModelService:

    def __init__(self):
        self.model = joblib.load(
            MODEL_DIR / "jalwatch_model.joblib"
        )

        self.policy = json.loads(
            (MODEL_DIR / "model_policy.json")
            .read_text(encoding="utf-8")
        )

        self.contract = json.loads(
            (MODEL_DIR / "feature_contract.json")
            .read_text(encoding="utf-8")
        )

        self.feature_columns = self.contract["feature_columns"]

        self.classes = ["Normal", "Moderate", "High"]

        assert list(self.model.classes_) == [0, 1, 2]

    def predict(self, features: pd.DataFrame):

        X = features[self.feature_columns]

        if len(X) != 1:
            raise ValueError("Expected one prediction record.")

        if X[[
            "groundwater_depth_m",
            "depth_minus_p70",
            "depth_minus_p90"
        ]].isna().any().any():
            raise ValueError("Required groundwater features are missing.")

        ml_scores = self.model.predict_proba(X)

        persistence = np.select(
            [
                X["depth_minus_p70"].le(0),
                X["depth_minus_p90"].le(0)
            ],
            [0, 1],
            default=2
        )

        hybrid_scores = (
                self.policy["ml_weight"] * ml_scores
                + self.policy["persistence_weight"]
                * np.eye(3)[persistence]
        )

        probabilities = softmax(
            np.log(np.clip(hybrid_scores, 1e-12, 1.0))
            / self.policy["temperature"],
            axis=1
        )[0]

        return {
            "risk_class": self.classes[probabilities.argmax()],
            "class_scores": {
                label: float(score)
                for label, score in zip(
                    self.classes,
                    probabilities
                )
            }
        }