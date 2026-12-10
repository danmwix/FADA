"""Unified FADA ML inference + plain-language explanations."""
from __future__ import annotations

from pathlib import Path


def _brain_plain_language(label: str, confidence: float, status: str) -> tuple[str, str, bool]:
    """Returns (findings, simple_explanation, anomalies_detected)."""
    lab = (label or "").lower().replace("_", " ").replace("-", " ")
    conf_pct = f"{confidence * 100:.1f}%"

    if status == "uncertain":
        return (
            f"Model prediction: {label} (confidence {conf_pct} — below threshold).",
            (
                "The AI is not sure enough about this scan. "
                "A doctor should review the images in person. "
                "This does not automatically mean something is wrong."
            ),
            False,
        )

    # Common fetal brain classes – adjust names to match your YOLO class names
    if any(k in lab for k in ("normal", "healthy", "no abnormality")):
        return (
            f"No major brain abnormality flagged ({label}, {conf_pct}).",
            (
                "The scan looks within the expected range for this stage of pregnancy. "
                "Your clinician will still confirm the findings during your visit."
            ),
            False,
        )

    if "ventriculomegaly" in lab or "ventricle" in lab:
        severe = "severe" in lab
        return (
            f"Possible ventriculomegaly detected ({label}, {conf_pct}).",
            (
                "The fluid-filled spaces in the baby’s brain (ventricles) appear larger than usual"
                + (" — the model suggests this may be more pronounced." if severe else ".")
                + " This can have many causes. Your doctor may recommend a specialist ultrasound "
                "or further checks. It does not by itself mean the baby cannot be healthy."
            ),
            True,
        )

    if "csp" in lab or "cavum" in lab or "absent" in lab:
        return (
            f"Possible CSP-related finding ({label}, {conf_pct}).",
            (
                "The cavum septum pellucidum (a small structure in the middle of the brain) "
                "may look different from typical scans. Doctors use this as a clue and will "
                "combine it with other measurements. Please discuss the images with your clinician."
            ),
            True,
        )

    return (
        f"Finding flagged: {label} (confidence {conf_pct}).",
        (
            f"The AI highlighted a possible concern labelled “{label}”. "
            "Only a qualified clinician can interpret what this means for your pregnancy. "
            "Please follow up with your care team."
        ),
        True,
    )


def _heart_plain_language(label: str, p_chd: float) -> tuple[str, str, bool]:
    conf_pct = f"{p_chd * 100:.1f}%"
    if label == "CHD":
        return (
            f"Possible congenital heart disease pattern (probability {conf_pct}).",
            (
                "The AI suggests the heart ultrasound may show features sometimes seen in "
                "congenital heart differences (CHD). Many findings need confirmation with a "
                "dedicated fetal heart scan (echocardiography). This is not a final diagnosis — "
                "please review the images with a specialist."
            ),
            True,
        )
    return (
        f"No CHD pattern flagged (Non-CHD probability {100 - p_chd * 100:.1f}%).",
        (
            "The heart views did not show the pattern the AI associates with congenital heart disease. "
            "Routine follow-up with your clinician is still important."
        ),
        False,
    )


def analyze_scan(image_path: str, scan_type: str) -> dict:
    """
    Returns a standard dict for Django:
      anomalies_detected, confidence_score, findings, anomaly_details,
      simple_explanation, analysis_result (raw + heatmap etc.)
    """
    path = Path(image_path)
    if not path.is_file():
        raise FileNotFoundError(f"Image not found: {image_path}")

    if scan_type == "brain":
        from ml.brain.predict import predict_fetal_brain

        raw = predict_fetal_brain(str(path))
        findings, simple, anomalies = _brain_plain_language(
            raw.get("label", ""), float(raw.get("confidence") or 0), raw.get("status", "uncertain")
        )
        return {
            "anomalies_detected": anomalies,
            "confidence_score": float(raw.get("confidence") or 0),
            "findings": findings,
            "anomaly_details": findings if anomalies else "",
            "simple_explanation": simple,
            "analysis_result": {
                "scan_type": "brain",
                "raw": raw,
                "findings": findings,
                "simple_explanation": simple,
                "heatmap_base64": raw.get("heatmap_base64"),
                "heat_peak": raw.get("heat_peak"),
                "model": raw.get("model"),
                "status": raw.get("status"),
                "disclaimer": raw.get("disclaimer"),
            },
        }

    if scan_type == "heart":
        from ml.heart.predict import predict_chd

        raw = predict_chd(str(path))
        findings, simple, anomalies = _heart_plain_language(
            raw.get("label", "Non_CHD"), float(raw.get("probability_chd") or 0)
        )
        return {
            "anomalies_detected": anomalies,
            "confidence_score": float(raw.get("probability_chd") or 0),
            "findings": findings,
            "anomaly_details": findings if anomalies else "",
            "simple_explanation": simple,
            "analysis_result": {
                "scan_type": "heart",
                "raw": raw,
                "findings": findings,
                "simple_explanation": simple,
                "heatmap_base64": None,
                "heat_peak": None,
                "model": raw.get("model"),
                "disclaimer": raw.get("disclaimer"),
            },
        }

    raise ValueError(f"Unknown scan_type: {scan_type}")