"""
ML Trainer — CSV-based demand forecasting
Team Vengeance | Semester 5 Project

Flow:
  1. User uploads a CSV file via /api/train
  2. We load it with pandas, engineer features
  3. Fit a scikit-learn model (Random Forest / Gradient Boosting / Linear / Ridge)
  4. Save the trained model + metadata to disk as .pkl
  5. /api/predict-csv uses the saved model to forecast future demand
"""

import os
import io
import json
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
from typing import Tuple, Dict, Any

from sklearn.ensemble          import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model      import LinearRegression, Ridge
from sklearn.preprocessing     import LabelEncoder, StandardScaler
from sklearn.model_selection   import cross_val_score
from sklearn.metrics           import mean_absolute_error, mean_squared_error, r2_score

# ── Paths ──────────────────────────────────────────────────────────────────────
_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH    = os.path.join(_DIR, "trained_model.pkl")
METADATA_PATH = os.path.join(_DIR, "model_metadata.json")

# ── Climate encoding ───────────────────────────────────────────────────────────
CLIMATE_MAP = {
    "temperate": 0,
    "tropical":  1,
    "extreme":   2,
    "arid":      3,
    "humid":     4,
}

# ══════════════════════════════════════════════════════════════════════════════
# Data Loading & Validation
# ══════════════════════════════════════════════════════════════════════════════

REQUIRED_COLUMNS = {"month", "demand"}
OPTIONAL_COLUMNS = {
    "region_id", "population", "festival_index",
    "disease_index", "climate_code", "climate",
    "year", "quarter",
}


def load_and_validate_csv(csv_bytes: bytes) -> pd.DataFrame:
    """
    Parse and validate a CSV uploaded by the user.
    Returns a cleaned DataFrame or raises ValueError with a helpful message.
    """
    try:
        df = pd.read_csv(io.BytesIO(csv_bytes))
    except Exception as e:
        raise ValueError(f"Could not parse CSV: {e}")

    # Normalise column names
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]

    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise ValueError(
            f"CSV is missing required column(s): {missing}. "
            f"At minimum your CSV needs 'month' and 'demand' columns."
        )

    # Drop rows where demand is null
    df = df.dropna(subset=["demand"])
    df["demand"] = pd.to_numeric(df["demand"], errors="coerce")
    df = df.dropna(subset=["demand"])

    if len(df) < 6:
        raise ValueError("Need at least 6 rows of data to train a model.")

    return df


# ══════════════════════════════════════════════════════════════════════════════
# Feature Engineering
# ══════════════════════════════════════════════════════════════════════════════

def engineer_features(df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, list]:
    """
    Build the feature matrix X and target vector y from raw dataframe.

    Features used:
      - month (1-12)                      → cyclical encoding (sin/cos)
      - quarter                           → derived from month
      - population                        → if present
      - festival_index                    → if present
      - disease_index                     → if present
      - climate_code / climate            → numeric encoding
      - region_id                         → label-encoded if present
      - year                              → if present (for multi-year data)
    """
    feat_df = pd.DataFrame()

    # ── Month: cyclical encoding so Dec→Jan is continuous ─────────────────────
    month = pd.to_numeric(df["month"], errors="coerce").fillna(1).astype(int)
    feat_df["month_sin"] = np.sin(2 * np.pi * month / 12)
    feat_df["month_cos"] = np.cos(2 * np.pi * month / 12)
    feat_df["month_raw"] = month

    # ── Quarter ───────────────────────────────────────────────────────────────
    if "quarter" in df.columns:
        feat_df["quarter"] = pd.to_numeric(df["quarter"], errors="coerce").fillna(
            ((month - 1) // 3) + 1
        )
    else:
        feat_df["quarter"] = ((month - 1) // 3) + 1

    # ── Year ──────────────────────────────────────────────────────────────────
    if "year" in df.columns:
        feat_df["year"] = pd.to_numeric(df["year"], errors="coerce").fillna(2024)

    # ── Population ────────────────────────────────────────────────────────────
    if "population" in df.columns:
        pop = pd.to_numeric(df["population"], errors="coerce").fillna(0)
        feat_df["population_m"] = pop / 1_000_000   # millions

    # ── Festival & Disease index ───────────────────────────────────────────────
    if "festival_index" in df.columns:
        feat_df["festival_index"] = pd.to_numeric(
            df["festival_index"], errors="coerce"
        ).fillna(1.0)

    if "disease_index" in df.columns:
        feat_df["disease_index"] = pd.to_numeric(
            df["disease_index"], errors="coerce"
        ).fillna(1.0)

    # ── Climate ───────────────────────────────────────────────────────────────
    if "climate_code" in df.columns:
        feat_df["climate_code"] = pd.to_numeric(
            df["climate_code"], errors="coerce"
        ).fillna(0)
    elif "climate" in df.columns:
        feat_df["climate_code"] = (
            df["climate"].str.strip().str.lower().map(CLIMATE_MAP).fillna(0)
        )
    else:
        feat_df["climate_code"] = 0

    # ── Region ID (label-encoded) ─────────────────────────────────────────────
    if "region_id" in df.columns:
        le = LabelEncoder()
        feat_df["region_enc"] = le.fit_transform(
            df["region_id"].astype(str).str.upper()
        )

    feature_names = list(feat_df.columns)
    X = feat_df.values.astype(float)
    y = df["demand"].values.astype(float)

    return X, y, feature_names


# ══════════════════════════════════════════════════════════════════════════════
# Model Selection
# ══════════════════════════════════════════════════════════════════════════════

def get_model(model_type: str):
    """Return a scikit-learn estimator based on the requested type."""
    models = {
        "random-forest": RandomForestRegressor(
            n_estimators=200,
            max_depth=12,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1,
        ),
        "gradient-boosting": GradientBoostingRegressor(
            n_estimators=200,
            learning_rate=0.08,
            max_depth=5,
            random_state=42,
        ),
        "linear-regression": LinearRegression(),
        "ridge": Ridge(alpha=10.0),
    }
    if model_type not in models:
        raise ValueError(
            f"Unknown model type '{model_type}'. "
            f"Choose from: {list(models.keys())}"
        )
    return models[model_type]


# ══════════════════════════════════════════════════════════════════════════════
# Training
# ══════════════════════════════════════════════════════════════════════════════

def train_model(
    csv_bytes: bytes,
    model_type: str = "random-forest",
) -> Dict[str, Any]:
    """
    Full training pipeline:
      load CSV → engineer features → fit model → evaluate → save → return metrics
    """
    # 1. Load data
    df = load_and_validate_csv(csv_bytes)
    n_rows = len(df)

    # 2. Feature engineering
    X, y, feature_names = engineer_features(df)

    # 3. Build model
    model = get_model(model_type)

    # 4. Cross-validation metrics (only if enough samples)
    cv_scores = {}
    if n_rows >= 10:
        k = min(5, n_rows // 2)
        neg_mae = cross_val_score(model, X, y, cv=k, scoring="neg_mean_absolute_error")
        r2      = cross_val_score(model, X, y, cv=k, scoring="r2")
        cv_scores = {
            "cv_folds":   k,
            "cv_mae_mean": float(-neg_mae.mean()),
            "cv_mae_std":  float(neg_mae.std()),
            "cv_r2_mean":  float(r2.mean()),
        }

    # 5. Fit on full data
    model.fit(X, y)

    # 6. In-sample metrics
    y_pred = model.predict(X)
    mae    = float(mean_absolute_error(y, y_pred))
    rmse   = float(np.sqrt(mean_squared_error(y, y_pred)))
    r2     = float(r2_score(y, y_pred))
    mape   = float(np.mean(np.abs((y - y_pred) / (y + 1e-8))) * 100)

    # 7. Feature importances (where available)
    feat_imp = {}
    if hasattr(model, "feature_importances_"):
        for name, imp in zip(feature_names, model.feature_importances_):
            feat_imp[name] = round(float(imp), 4)
    elif hasattr(model, "coef_"):
        for name, coef in zip(feature_names, model.coef_):
            feat_imp[name] = round(float(coef), 4)

    # 8. Save model + metadata
    joblib.dump(model, MODEL_PATH)

    metadata = {
        "model_type":     model_type,
        "trained_at":     datetime.utcnow().isoformat() + "Z",
        "n_samples":      n_rows,
        "feature_names":  feature_names,
        "metrics": {
            "mae":  mae,
            "rmse": rmse,
            "r2":   r2,
            "mape": mape,
        },
        "cv_metrics":          cv_scores,
        "feature_importances": feat_imp,
    }
    with open(METADATA_PATH, "w") as f:
        json.dump(metadata, f, indent=2)

    return metadata


# ══════════════════════════════════════════════════════════════════════════════
# Prediction
# ══════════════════════════════════════════════════════════════════════════════

def predict_from_model(predict_rows: list) -> Dict[str, Any]:
    """
    Use saved model to predict demand for given rows.

    predict_rows: list of dicts, each with keys matching what was trained on.
    Returns:
        { "predictions": [...], "model_type": "...", "trained_at": "..." }
    """
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            "No trained model found. Please upload a CSV and train first via /api/train."
        )

    model = joblib.load(MODEL_PATH)

    with open(METADATA_PATH) as f:
        metadata = json.load(f)

    feature_names = metadata["feature_names"]

    # Build a tiny dataframe from predict_rows and apply same feature engineering
    df = pd.DataFrame(predict_rows)
    X, _, _ = engineer_features(df)

    # Align columns to what was trained on (add zeros for missing features)
    trained_feat_df = pd.DataFrame(columns=feature_names)
    actual_df = pd.DataFrame(X, columns=_)  # _ = feature_names from engineer

    # Re-engineer properly
    X_pred, _, feat_names_pred = engineer_features(df)
    # Pad missing features with 0
    aligned = np.zeros((len(df), len(feature_names)))
    for i, fn in enumerate(feature_names):
        if fn in feat_names_pred:
            j = feat_names_pred.index(fn)
            aligned[:, i] = X_pred[:, j]

    preds = model.predict(aligned)
    preds = [max(0, round(float(v))) for v in preds]

    return {
        "predictions": preds,
        "model_type":  metadata["model_type"],
        "trained_at":  metadata["trained_at"],
        "n_samples_trained_on": metadata["n_samples"],
    }


def get_model_metadata() -> Dict[str, Any]:
    """Return saved model metadata, or None if not trained yet."""
    if not os.path.exists(METADATA_PATH):
        return None
    with open(METADATA_PATH) as f:
        return json.load(f)
