"""Превращает постер в гравюру: python3 art/engrave_photo.py вход выход.webp [ширина]"""

import sys, numpy as np
from PIL import Image, ImageOps
from engrave import blur, lic, rank


def engrave_photo(im, w=760, seed=5, L=7):
    im = im.convert("RGB")
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    g = np.asarray(im.convert("L")).astype("f4") / 255
    h = g.shape[0]
    r = w // 9
    m = blur(blur(g, r), r)
    sd = np.sqrt(np.maximum(blur(blur((g - m) ** 2, r), r), 1e-4))
    t = np.clip(0.40 + (g - m) / sd * 0.25 + (m - 0.5) * 0.36, 0, 1)
    t = np.clip(t + (t - blur(t, 2)) * 2.6, 0, 1)  # местный контраст + резкость контуров
    gy, gx = np.gradient(blur(g, 1))
    a, b, c = (blur(blur(q, 4), 4) for q in (gx * gx, gx * gy, gy * gy))  # тензор структуры
    th = 0.5 * np.arctan2(2 * b, a - c) + np.pi / 2
    coh = np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-5)
    cx, cy = np.cos(th), np.sin(th)
    f = np.where(cx < 0, -1, 1)
    cx *= f
    cy *= f
    k = np.clip(coh * 1.5, 0, 1)
    dx, dy = 0.80, 0.60
    cx = cx * k + dx * (1 - k)
    cy = cy * k + dy * (1 - k)
    q = np.hypot(cx, cy) + 1e-6
    cx /= q
    cy /= q
    n = np.random.default_rng(seed).random((h, w)).astype("f4")
    line = rank(lic(n, cx, cy, L))
    ink = 1 / (1 + np.exp(-(t - (line * 0.74 + 0.13)) * 13))
    o = ink * (0.34 + 0.66 * np.clip(t * 1.35, 0, 1))
    return ImageOps.colorize(Image.fromarray((np.clip(o, 0, 1) * 255).astype("u1")), (9, 9, 10), (226, 220, 206))


if __name__ == "__main__":
    engrave_photo(Image.open(sys.argv[1]), int(sys.argv[3]) if len(sys.argv) > 3 else 760).save(
        sys.argv[2], quality=66, method=5
    )
