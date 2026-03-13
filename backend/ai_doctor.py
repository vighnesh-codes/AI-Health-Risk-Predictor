import logging
from typing import Dict, Any

from predict_all import full_health_scan
from symptom_extractor import extract_symptoms_from_text

logger = logging.getLogger(__name__)


def ai_doctor_chat(user_text: str, vitals: Dict[str, Any]) -> Dict[str, Any]:
    """
    Accept free-form user text and a vitals dict, extract symptoms,
    run a full health scan, and return a combined report.

    Returns an error payload instead of raising if something goes wrong.
    """
    if not user_text or not isinstance(user_text, str):
        return {"error": "user_text must be a non-empty string.",
                "detected_symptoms": [], "report": {}}

    if not vitals or not isinstance(vitals, dict):
        return {"error": "vitals must be a non-empty dict.",
                "detected_symptoms": [], "report": {}}

    try:
        symptoms = extract_symptoms_from_text(user_text)
        report   = full_health_scan(vitals, symptoms)

        return {
            "detected_symptoms": symptoms,
            "report":            report,
        }

    except Exception as e:
        logger.error(f"ai_doctor_chat failed: {e}", exc_info=True)
        return {
            "error":             str(e),
            "detected_symptoms": [],
            "report":            {},
        }