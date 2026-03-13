import re
import joblib
import logging
from typing import List
 
logger = logging.getLogger(__name__)
 
# ─────────────────────────────────────────────────────────
# Load all known symptoms from model file
# ─────────────────────────────────────────────────────────
 
try:
    SYMPTOM_COLUMNS: List[str] = joblib.load("model/symptom_columns.pkl")
except Exception as e:
    logger.warning(f"Could not load symptom_columns.pkl: {e}")
    SYMPTOM_COLUMNS = []
 
 
def extract_symptoms_from_text(text: str) -> List[str]:
    """
    Scan free-form text and return every known symptom found in it.
    Matches whole words only to avoid false positives
    (e.g. 'pain' won't match 'spain').
    """
    if not text or not SYMPTOM_COLUMNS:
        return []
 
    text = text.lower()
    detected = []
 
    for symptom in SYMPTOM_COLUMNS:
        clean_symptom = symptom.replace("_", " ")
        # \b word-boundary guards against partial matches
        pattern = r"\b" + re.escape(clean_symptom) + r"\b"
        if re.search(pattern, text):
            detected.append(symptom)
 
    return detected