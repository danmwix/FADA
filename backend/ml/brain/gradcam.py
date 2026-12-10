"""Grad-CAM heatmap for YOLOv8 classification."""
from __future__ import annotations

import base64
import io
import threading

import cv2
import numpy as np
import torch
from PIL import Image
from ultralytics import YOLO


class GradCAM:
    def __init__(self, weights: str, device: str | None = None):
        self.dev = device or ("cuda" if torch.cuda.is_available() else "cpu")
        self.yolo = YOLO(weights)
        self.net = self.yolo.model.float().to(self.dev).eval()
        for p in self.net.parameters():
            p.requires_grad_(True)
        self.names = self.yolo.names
        self.store: dict = {}
        self.lock = threading.Lock()
        self.net.model[8].register_forward_hook(self._hook)

    def _hook(self, mod, inp, out):
        if out.requires_grad:
            self.store["a"] = out
            out.register_hook(lambda g: self.store.__setitem__("g", g))

    def explain(self, pil_img: Image.Image) -> tuple[str, float, str, dict]:
        img = pil_img.convert("RGB").resize((224, 224))
        x = torch.from_numpy(np.asarray(img).copy()).permute(2, 0, 1).float().div(255)
        x = x.unsqueeze(0).to(self.dev).requires_grad_(True)

        with self.lock:
            self.store.clear()
            with torch.enable_grad():
                out = self.net(x)
                logits = out[1] if isinstance(out, (tuple, list)) else out
                probs = torch.softmax(logits, 1)[0].detach().cpu().numpy()
                k = int(probs.argmax())
                self.net.zero_grad()
                logits[0, k].backward()
            a, g = self.store["a"], self.store["g"]
            w = g.mean(dim=(2, 3), keepdim=True)
            cam = torch.relu((w * a).sum(1))[0].detach().cpu().numpy()

        cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)
        cam = cv2.resize(cam, (224, 224), interpolation=cv2.INTER_CUBIC).clip(0, 1)

        peak_y, peak_x = np.unravel_index(int(cam.argmax()), cam.shape)
        peak = {
            "x_frac": float(peak_x) / 223.0,
            "y_frac": float(peak_y) / 223.0,
        }

        heat = cv2.applyColorMap((cam * 255).astype(np.uint8), cv2.COLORMAP_JET)[..., ::-1]
        overlay = (0.55 * np.asarray(img) + 0.45 * heat).astype(np.uint8)
        buf = io.BytesIO()
        Image.fromarray(overlay).save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")

        label = self.names[k] if isinstance(self.names, dict) else self.names[k]
        return str(label), float(probs[k]), b64, peak