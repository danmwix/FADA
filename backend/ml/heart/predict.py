"""CARDIUM image-only CHD / Non_CHD inference (RAM-safe sequential folds)."""
from __future__ import annotations

import gc
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms

ROOT = Path(__file__).resolve().parent
# img_script must live at ml/heart/img_script/
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from img_script.img_models.get_img_model import ImageModel  # noqa: E402

CHECKPOINT_DIR = ROOT / "models" / "weights"
DEVICE = torch.device("cpu")

TRANSFORM = transforms.Compose(
    [
        transforms.Resize((224, 224), antialias=True),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5], std=[0.5]),
    ]
)


def _default_args() -> SimpleNamespace:
    return SimpleNamespace(
        img_model="vit_small",
        img_pretrain=False,
        n_classes=1,
        img_path_dropout=0.3,
        img_class_dropout=0.2,
        img_checkpoint=str(CHECKPOINT_DIR),
    )


def _free_memory() -> None:
    gc.collect()


def _load_one_fold(fold: int) -> torch.nn.Module:
    ckpt_path = CHECKPOINT_DIR / f"fold{fold}_best_model.pth"
    if not ckpt_path.exists():
        raise FileNotFoundError(f"Missing checkpoint: {ckpt_path}")

    args = _default_args()
    factory = ImageModel(args)
    model = factory.build_model()
    state = torch.load(ckpt_path, map_location=DEVICE, weights_only=True)
    model.load_state_dict(state, strict=False)
    model.to(DEVICE)
    model.eval()
    return model


def _preprocess(image_path: str | Path) -> torch.Tensor:
    img = Image.open(image_path).convert("RGB")
    return TRANSFORM(img).unsqueeze(0)


def _forward_prob(model: torch.nn.Module, x: torch.Tensor) -> float:
    logits = model(x)
    if logits.ndim > 1 and logits.shape[-1] == 1:
        p = torch.sigmoid(logits).view(-1)[0].item()
    elif logits.ndim > 1 and logits.shape[-1] == 2:
        p = F.softmax(logits, dim=-1)[0, 1].item()
    else:
        p = torch.sigmoid(logits.view(-1)[0]).item()
    return float(p)


@torch.inference_mode()
def predict_chd(image_path: str | Path) -> dict:
    x = _preprocess(image_path).to(DEVICE)
    probs: list[float] = []
    folds_used = 0

    for fold in range(3):
        ckpt = CHECKPOINT_DIR / f"fold{fold}_best_model.pth"
        if not ckpt.exists():
            continue
        model = None
        try:
            model = _load_one_fold(fold)
            probs.append(_forward_prob(model, x))
            folds_used += 1
        finally:
            if model is not None:
                del model
            _free_memory()

    if not probs:
        raise FileNotFoundError(f"No fold*_best_model.pth found under {CHECKPOINT_DIR}.")

    p_chd = float(np.mean(probs))
    label = "CHD" if p_chd >= 0.5 else "Non_CHD"

    return {
        "label": label,
        "probability_chd": round(p_chd, 4),
        "probability_non_chd": round(1.0 - p_chd, 4),
        "fold_probabilities": [round(p, 4) for p in probs],
        "folds_used": folds_used,
        "device": str(DEVICE),
        "model": "cardium_image_encoder_vit_small",
        "inference_mode": "sequential_folds_low_ram",
        "disclaimer": (
            "Decision support only — not a clinical diagnosis. "
            "Confirm with specialist review and full obstetric assessment."
        ),
    }


def model_ready() -> bool:
    return any((CHECKPOINT_DIR / f"fold{i}_best_model.pth").exists() for i in range(3))