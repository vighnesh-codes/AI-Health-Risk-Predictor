"""
backend/explainability.py
==========================
SHAP-based explainability — tells judges WHY the model made each prediction.
 
Install: pip install shap
"""
 
import joblib
import numpy as np
import os
 
MODEL_DIR = "model"
 
def explain_prediction(disease_key: str, patient_features: list, feature_names: list) -> list:
    """
    Returns top 5 reasons why a disease was flagged.
    
    Example output:
    [
      {"factor": "glucose",        "value": 148, "impact": 34.2, "direction": "increases risk"},
      {"factor": "bmi",            "value": 33.6, "impact": 18.7, "direction": "increases risk"},
      {"factor": "age",            "value": 50,  "impact": 12.1, "direction": "increases risk"},
      {"factor": "blood_pressure", "value": 72,  "impact": 8.3,  "direction": "decreases risk"},
    ]
    """
    try:
        import shap
    except ImportError:
        return [{"error": "Run: pip install shap"}]
 
    model_path = os.path.join(MODEL_DIR, f"{disease_key}_model.pkl")
    if not os.path.exists(model_path):
        return []
 
    try:
        bundle = joblib.load(model_path)
        model  = bundle["model"]
 
        # Scale features
        scaled = bundle["scaler"].transform([patient_features])
 
        # SHAP explanation
        explainer   = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(scaled)
 
        # For binary classifiers shap_values is a list [class0, class1]
        if isinstance(shap_values, list):
            sv = shap_values[1][0]   # class=1 (disease present)
        else:
            sv = shap_values[0]
 
        # Pair feature names with SHAP values
        impacts = list(zip(feature_names, sv, patient_features))
        impacts.sort(key=lambda x: abs(x[1]), reverse=True)
 
        reasons = []
        for feat, impact, val in impacts[:5]:
            reasons.append({
                "factor":    feat.replace("_", " ").title(),
                "value":     round(float(val), 2),
                "impact":    round(abs(float(impact)) * 100, 1),
                "direction": "increases risk" if impact > 0 else "decreases risk",
                "color":     "#FF2D55" if impact > 0 else "#06D6A0",
            })
 
        return reasons
 
    except Exception as e:
        return [{"error": str(e)}]
 
 
def get_all_explanations(vitals: dict) -> dict:
    """Get SHAP explanations for all 5 specific disease models."""
    disease_map = {
        "diabetes":      "diabetes",
        "heart_disease": "health",
        "kidney_disease":"kidney",
        "liver_disease": "liver",
        "stroke":        "stroke",
    }
 
    explanations = {}
    for display_name, model_key in disease_map.items():
        model_path = os.path.join(MODEL_DIR, f"{model_key}_model.pkl")
        if not os.path.exists(model_path):
            continue
        try:
            bundle   = joblib.load(model_path)
            feat_names = bundle["features"]
            feat_vals  = [float(vitals.get(f, vitals.get(f.lower(), 0))) for f in feat_names]
            reasons    = explain_prediction(model_key, feat_vals, feat_names)
            explanations[display_name] = reasons
        except Exception:
            pass
 
    return explanations