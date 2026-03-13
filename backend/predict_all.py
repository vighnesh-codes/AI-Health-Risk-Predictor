"""
backend/predict_all.py
Unified prediction engine — all diseases in one call.
"""

import joblib
import numpy as np
import os
import logging
from typing import List, Dict, Any, Optional

logging.basicConfig(level=logging.WARNING)
logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────
# Model Loader
# ─────────────────────────────────────────────────────────

MODEL_DIR = "model"

# Feature sets per model — adjust keys to match your training data columns
DIABETES_FEATURES = [
    "pregnancies", "glucose", "blood_pressure", "skin_thickness",
    "insulin", "bmi", "diabetes_pedigree", "age"
]

HEART_FEATURES = [
    "age", "gender", "cp", "blood_pressure", "cholesterol", "fbs",
    "restecg", "heart_rate", "exang", "oldpeak", "slope", "ca", "thal"
]

KIDNEY_FEATURES = [
    "age", "blood_pressure", "sg", "al", "su", "rbc", "pc", "pcc",
    "ba", "bgr", "bu", "creatinine", "sod", "pot", "hemoglobin",
    "pcv", "wbcc", "rbcc", "htn", "diabetes", "cad", "appet", "pe", "ane"
]

LIVER_FEATURES = [
    "age", "gender", "bilirubin", "direct_bilirubin",
    "alkaline_phosphotase", "alamine_aminotransferase",
    "aspartate_aminotransferase", "total_protiens",
    "albumin", "albumin_and_globulin_ratio"
]

STROKE_FEATURES = [
    "gender", "age", "hypertension", "heart_disease",
    "ever_married", "work_type", "residence_type",
    "glucose", "bmi", "smoking_status"
]


def load_model(name: str):
    path = os.path.join(MODEL_DIR, name)
    if os.path.exists(path):
        try:
            return joblib.load(path)
        except Exception as e:
            logger.warning(f"Failed to load model '{name}': {e}")
    return None

FEATURE_DEFAULTS = {
    "age": 35, "gender": 1, "pregnancies": 0, "glucose": 100,
    "blood_pressure": 80, "skin_thickness": 20, "insulin": 80,
    "bmi": 25.0, "diabetes_pedigree": 0.5, "cholesterol": 200,
    "heart_rate": 75, "hemoglobin": 13.5, "creatinine": 1.0,
    "bilirubin": 0.8, "albumin": 4.0, "hba1c": 5.5, "stroke_risk": 0,
    
    # Heart defaults
    "cp": 0, "fbs": 0, "restecg": 0, "exang": 0, "oldpeak": 0.0,
    "slope": 1, "ca": 0, "thal": 2,
    
    # Kidney defaults
    "sg": 1.020, "al": 0, "su": 0, "rbc": 1, "pc": 1, "pcc": 0,
    "ba": 0, "bgr": 120, "bu": 35, "sod": 140, "pot": 4.5,
    "pcv": 45, "wbcc": 8000, "rbcc": 5.0, "htn": 0, "diabetes": 0,
    "cad": 0, "appet": 0, "pe": 0, "ane": 0,
    
    # Liver defaults
    "direct_bilirubin": 0.3, "alkaline_phosphotase": 200,
    "alamine_aminotransferase": 40, "aspartate_aminotransferase": 40,
    "total_protiens": 7.0, "albumin_and_globulin_ratio": 1.0,
    
    # Stroke defaults
    "hypertension": 0, "heart_disease": 0, "ever_married": 1,
    "work_type": 2, "residence_type": 1, "smoking_status": 0
}


# ─────────────────────────────────────────────────────────
# Load Models
# ─────────────────────────────────────────────────────────

DIABETES_MODEL = load_model("diabetes_model.pkl")
HEART_MODEL    = load_model("health_model.pkl")
KIDNEY_MODEL   = load_model("kidney_model.pkl")
LIVER_MODEL    = load_model("liver_model.pkl")
STROKE_MODEL   = load_model("stroke_model.pkl")

SYMPTOM_ENGINE  = load_model("symptom_engine.pkl")
LABEL_ENCODER   = load_model("disease_label_encoder.pkl")
SYMPTOM_COLUMNS = load_model("symptom_columns.pkl")

GENERAL_DISEASE_MODEL = load_model("disease_model.pkl")
GENERAL_ENCODER       = load_model("disease_encoder.pkl")

MIMIC_MODEL = load_model("mimic_model.pkl")


# ─────────────────────────────────────────────────────────
# Risk Level
# ─────────────────────────────────────────────────────────

def get_risk(prob: float) -> Dict[str, str]:
    if prob >= 0.75:
        return {"level": "Critical", "emoji": "🔴"}
    elif prob >= 0.50:
        return {"level": "High",     "emoji": "🟠"}
    elif prob >= 0.25:
        return {"level": "Moderate", "emoji": "🟡"}
    else:
        return {"level": "Low",      "emoji": "🟢"}


# ─────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────

def _extract_features(vitals: Dict, feature_keys: List[str]) -> List:
    """Extract an ordered feature vector from vitals using the given keys.
    Missing keys fall back to FEATURE_DEFAULTS or 0."""
    return [vitals.get(k, FEATURE_DEFAULTS.get(k, 0)) for k in feature_keys]


def _run_model(model, features: List, disease_name: str) -> Optional[Dict]:
    """Run a binary classifier and return a result dict, or None on failure."""
    try:
        # train_all_models.py saves a bundle dictionary, while other scripts might just save the model.
        # Extract the actual model object if it's a bundle.
        actual_model = model["model"] if isinstance(model, dict) and "model" in model else model
        
        print(f"DEBUG _run_model [{disease_name}]: starting with features {features}")
        p = actual_model.predict_proba([features])[0][1]
        print(f"DEBUG _run_model [{disease_name}]: predicted probability {p}")
        return {
            "disease":     disease_name,
            "probability": round(p * 100, 1),
            "risk":        get_risk(p),
        }
    except Exception as e:
        logger.warning(f"Prediction failed for {disease_name}: {e}")
        print(f"DEBUG _run_model [{disease_name}] exception: {e}")
        return None


# ─────────────────────────────────────────────────────────
# Vitals Models
# ─────────────────────────────────────────────────────────

def predict_specific(vitals: Dict) -> List[Dict]:
    results = []

    model_configs = [
        (DIABETES_MODEL, DIABETES_FEATURES, "Diabetes"),
        (HEART_MODEL,    HEART_FEATURES,    "Heart Disease"),
        (KIDNEY_MODEL,   KIDNEY_FEATURES,   "Kidney Disease"),
        (LIVER_MODEL,    LIVER_FEATURES,    "Liver Disease"),
        (STROKE_MODEL,   STROKE_FEATURES,   "Stroke"),
    ]

    for model, feature_keys, name in model_configs:
        if not model:
            continue
        # Check if model is a dictionary bundle and extract actual model, scaler, and features metadata
        is_bundle = isinstance(model, dict) and "model" in model
        actual_model = model["model"] if is_bundle else model
        
        # If the bundle tells us the EXACT ordered features it was trained on, use those!
        # Otherwise fall back to the manually mapped feature_keys
        trained_features = model["features"] if is_bundle and "features" in model else feature_keys
        # We need to lowercase the trained feature list to match our FEATURE_DEFAULTS dict keys
        trained_features_lower = [str(f).lower() for f in trained_features]
        
        extracted = _extract_features(vitals, trained_features_lower)
        
        # If a scaler is included, transform the features first
        if is_bundle and "scaler" in model:
            try:
                extracted_scaled = model["scaler"].transform([extracted])[0]
                extracted = list(extracted_scaled)
            except Exception as e:
                logger.warning(f"Scaler failed for {name}: {e}")
        
        result = _run_model(actual_model, extracted, name)
        if result:
            results.append(result)

    return results


# ─────────────────────────────────────────────────────────
# Symptom Engine
# ─────────────────────────────────────────────────────────

def predict_symptoms(symptoms: List[str]) -> List[Dict]:
    if not SYMPTOM_ENGINE or not SYMPTOM_COLUMNS or not LABEL_ENCODER:
        return []

    try:
        normalized = {s.lower().replace(" ", "_") for s in symptoms}
        vector = [1 if col in normalized else 0 for col in SYMPTOM_COLUMNS]

        probs = SYMPTOM_ENGINE.predict_proba([vector])[0]
        top_indices = np.argsort(probs)[-5:][::-1]

        return [
            {
                "disease":     LABEL_ENCODER.classes_[i],
                "probability": round(probs[i] * 100, 1),
                "risk":        get_risk(probs[i]),
            }
            for i in top_indices
        ]
    except Exception as e:
        logger.warning(f"Symptom prediction failed: {e}")
        return []


# ─────────────────────────────────────────────────────────
# General Disease Model
# ─────────────────────────────────────────────────────────

def predict_general(vitals: Dict) -> List[Dict]:
    if not GENERAL_DISEASE_MODEL:
        return []

    try:
        features = list(vitals.values())
        pred = GENERAL_DISEASE_MODEL.predict([features])

        disease = (
            GENERAL_ENCODER.inverse_transform(pred)[0]
            if GENERAL_ENCODER
            else str(pred[0])
        )

        # Use predict_proba if available for a real probability
        if hasattr(GENERAL_DISEASE_MODEL, "predict_proba"):
            probs = GENERAL_DISEASE_MODEL.predict_proba([features])[0]
            p = float(np.max(probs))
        else:
            p = 0.5   # classifier with no probability output

        return [{
            "disease":     disease,
            "probability": round(p * 100, 1),
            "risk":        get_risk(p),
        }]

    except Exception as e:
        logger.warning(f"General disease prediction failed: {e}")
        return []


# ─────────────────────────────────────────────────────────
# MIMIC Model
# ─────────────────────────────────────────────────────────

def predict_mimic(vitals: Dict) -> List[Dict]:
    if not MIMIC_MODEL:
        return []

    try:
        features = list(vitals.values())
        pred = MIMIC_MODEL.predict([features])

        if hasattr(MIMIC_MODEL, "predict_proba"):
            probs = MIMIC_MODEL.predict_proba([features])[0]
            p = float(np.max(probs))
        else:
            p = 0.45

        return [{
            "disease":     str(pred[0]),
            "probability": round(p * 100, 1),
            "risk":        get_risk(p),
        }]

    except Exception as e:
        logger.warning(f"MIMIC prediction failed: {e}")
        return []


# ─────────────────────────────────────────────────────────
# Full Health Scan
# ─────────────────────────────────────────────────────────

def full_health_scan(vitals: Dict, symptoms: List[str]) -> Dict[str, Any]:
    if vitals:
        vitals = {k.lower(): v for k, v in vitals.items()}

    if not vitals and not symptoms:
        return {"results": [], "top_concern": None}

    results: List[Dict] = []
    results += predict_specific(vitals or {})
    results += predict_symptoms(symptoms or [])
    results += predict_general(vitals or {})
    results += predict_mimic(vitals or {})

    results.sort(key=lambda x: x["probability"], reverse=True)

    print(f"DEBUG full_health_scan final results: {results}")

    return {
        "results":     results,
        "top_concern": results[0] if results else None,
    }