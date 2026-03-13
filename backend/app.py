"""
backend/app.py  (UPGRADED VERSION)
====================================
Now includes:
- /scan          — full health scan
- /explain       — SHAP reasons per disease
- /model-stats   — judge-ready accuracy table
- /symptoms-only — symptom-only quick check
- /diseases      — list all 400+ diseases
 
Run: uvicorn backend.app:app --reload --port 8000
"""
 
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import sys, os, json
 
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from backend.predict_all import full_health_scan, predict_symptoms
from backend.explainability import get_all_explanations
 
app = FastAPI(title="Mini Clinic AI", version="3.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
 
# ─── Request Model ────────────────────────────────────────────────────────────
class ScanRequest(BaseModel):
    age: Optional[float] = None
    gender: Optional[int] = None
    blood_pressure: Optional[float] = None
    bmi: Optional[float] = None
    heart_rate: Optional[float] = None
    glucose: Optional[float] = None
    cholesterol: Optional[float] = None
    hemoglobin: Optional[float] = None
    creatinine: Optional[float] = None
    bilirubin: Optional[float] = None
    albumin: Optional[float] = None
    insulin: Optional[float] = None
    hba1c: Optional[float] = None
    skin_thickness: Optional[float] = None
    diabetes_pedigree: Optional[float] = None
    pregnancies: Optional[int] = None
    symptoms: List[str] = []
 
    class Config:
        json_schema_extra = {"example": {
            "age": 45, "glucose": 148, "bmi": 33.6,
            "blood_pressure": 130, "insulin": 0, "skin_thickness": 35,
            "diabetes_pedigree": 0.627, "pregnancies": 6,
            "symptoms": ["fatigue", "frequent_urination", "blurred_and_distorted_vision"]
        }}
 
# ─── Endpoints ────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "service": "Mini Clinic AI v3.0",
        "diseases_covered": "400+",
        "features": ["XGBoost models", "SHAP explainability", "5-fold cross-validation"],
        "endpoints": ["/scan", "/explain", "/model-stats", "/symptoms-only", "/diseases", "/symptoms"]
    }
 
@app.get("/health")
def health():
    return {"status": "healthy"}
 
@app.post("/scan")
def scan(req: ScanRequest):
    """Full health scan — all diseases, body map data, health score."""
    try:
        vitals = req.dict(exclude={"symptoms"}, exclude_none=True)
        print(f"DEBUG /scan incoming vitals: {vitals}")
        result = full_health_scan(vitals, req.symptoms)
        return {
            "success": True,
            "data": result,
            "disclaimer": "AI screening only. Always consult a qualified doctor."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
 
@app.post("/explain")
def explain(req: ScanRequest):
    """
    SHAP explanations — WHY each disease was flagged.
    Returns top 5 contributing factors per disease.
    """
    try:
        vitals = req.dict(exclude={"symptoms"}, exclude_none=True)
        explanations = get_all_explanations(vitals)
        return {"success": True, "explanations": explanations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
 
@app.get("/model-stats")
def model_stats():
    """
    Returns AUC scores and accuracy for all trained models.
    Use this to show judges your validation results.
    """
    stats_path = "model/stats/master_summary.json"
    if not os.path.exists(stats_path):
        return {"message": "Run train_all_models.py first", "data": []}
    with open(stats_path) as f:
        data = json.load(f)
    return {
        "validation_method": "5-Fold Stratified Cross-Validation",
        "models": data,
        "note": "AUC scores are on held-out test data, not training data"
    }
 
@app.post("/symptoms-only")
def symptoms_only(symptoms: List[str]):
    """Quick diagnosis from symptoms alone — no vitals needed."""
    try:
       results = predict_symptoms(symptoms)
       return {"success": True, "symptoms": symptoms, "conditions": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
 
@app.get("/diseases")
def list_diseases():
    """All 400+ diseases the symptom engine covers."""
    try:
        import joblib
        le = joblib.load("model/disease_label_encoder.pkl")
        return {"total": len(le.classes_), "diseases": sorted(list(le.classes_))}
    except Exception:
        return {"message": "Run train_symptom_engine.py first"}
 
@app.get("/symptoms")
def list_symptoms():
    """All 132 symptoms the engine understands."""
    try:
        import joblib
        symptoms = joblib.load("model/symptom_columns.pkl")
        return {"total": len(symptoms), "symptoms": sorted(list(symptoms))}
    except Exception:
        return {"message": "Run train_symptom_engine.py first"}