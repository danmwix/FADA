"""YOLOv8s-cls fetal brain ultrasound classifier + Grad-CAM."""
from __future__ import annotations

from pathlib import Path

from PIL import Image
from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "weights" / "best.pt"
CONFIDENCE_THRESHOLD = 0.90

DISCLAIMER = (
    "Research prototype. Not for diagnosis. "
    "Unsupported conditions: holoprosencephaly, intracranial tumor, vein of Galen. "
    "Low-confidence results are marked 'uncertain, needs human review'."
)

_model = None
_names = {}
_gradcam = None


def _ensure_model():
    global _model, _names
    if _model is not None:
        return _model
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            f"Fetal brain model not found: {MODEL_PATH}. "
            "Place best.pt under ml/brain/weights/"
        )
    _model = YOLO(str(MODEL_PATH))
    raw = getattr(_model, "names", {}) or {}
    if isinstance(raw, dict):
        _names = {int(k): str(v) for k, v in raw.items()}
    else:
        _names = {i: str(n) for i, n in enumerate(raw)}
    return _model


def _ensure_gradcam():
    global _gradcam
    if _gradcam is not None:
        return _gradcam
    from ml.brain.gradcam import GradCAM
    _gradcam = GradCAM(str(MODEL_PATH))
    return _gradcam


def predict_fetal_brain(image_path: str) -> dict:
    model = _ensure_model()
    image = Image.open(image_path).convert("RGB")

    results = model(image, verbose=False)[0]
    probs = results.probs
    top1_id = int(probs.top1)
    top1_conf = float(probs.top1conf.item())
    label = _names.get(top1_id, str(results.names.get(top1_id, top1_id)))

    scores = probs.data.detach().cpu().tolist()
    top5 = sorted(
        [
            {
                "label": _names.get(i, str(results.names.get(i, i))),
                "score": round(float(s), 4),
            }
            for i, s in enumerate(scores)
        ],
        key=lambda x: x["score"],
        reverse=True,
    )[:5]

    status = "confident" if top1_conf >= CONFIDENCE_THRESHOLD else "uncertain"

    heatmap_b64 = None
    heat_peak = None
    cam_error = None
    try:
        cam = _ensure_gradcam()
        _cam_label, _cam_conf, heatmap_b64, heat_peak = cam.explain(image)
    except Exception as e:
        cam_error = str(e)

    return {
        "status": status,
        "label": label,
        "confidence": round(top1_conf, 4),
        "top5": top5,
        "disclaimer": DISCLAIMER,
        "threshold": CONFIDENCE_THRESHOLD,
        "model": "yolov8s-cls-fetal-brain",
        "heatmap_base64": heatmap_b64,
        "heat_peak": heat_peak,
        "gradcam_error": cam_error,
    }


def model_ready() -> bool:
    return MODEL_PATH.is_file()