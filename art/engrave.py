"""Гравировка: тон из 3D-сцены -> штрих вдоль формы. python3 art/engrave.py g.png out.png"""

import sys, numpy as np
from PIL import Image


def blur(a, r):
    for ax in (0, 1):
        p = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(a.ndim)], "edge").cumsum(ax, dtype="f8")
        s = [slice(None)] * a.ndim
        t = s[:]
        s[ax] = slice(2 * r + 1, None)
        t[ax] = slice(None, -(2 * r + 1))
        a = ((p[tuple(s)] - p[tuple(t)]) / (2 * r + 1)).astype("f4")
    return a


def lic(noise, cx, cy, L):
    h, w = noise.shape
    Y, X = np.mgrid[0:h, 0:w].astype("f4")
    acc = noise.copy()
    for sg in (1, -1):
        x, y = X.copy(), Y.copy()
        px, py = cx * sg, cy * sg
        for i in range(L):
            x += px
            y += py
            iy = np.clip(y + 0.5, 0, h - 1).astype("i4")
            ix = np.clip(x + 0.5, 0, w - 1).astype("i4")
            acc += noise[iy, ix]
            nx, ny = cx[iy, ix], cy[iy, ix]
            d = np.where(nx * px + ny * py < 0, -1, 1)
            px, py = nx * d, ny * d
    return acc


def rank(a):  # выравниваем гистограмму, чтобы порог = доля чернил
    s = np.sort(a.ravel()[::37])
    return np.searchsorted(s, a).astype("f4") / len(s)


def engrave(im, seed=4, L=13):
    a = np.asarray(im.convert("RGB")).astype("f4") / 255
    lum, mat, ang = a[..., 0], np.round(a[..., 1] * 3), a[..., 2] * np.pi
    rng = np.random.default_rng(seed)
    h, w = lum.shape
    cx, cy = np.cos(ang), -np.sin(ang)
    g = blur(blur(blur(lum, 34), 34), 20)
    gy, gx = np.gradient(g)
    m = np.hypot(gx, gy) + 1e-6  # небо: вдоль облаков
    sky = mat == 0
    k = np.clip(m * 420, 0, 1) * 0.72
    ux, uy = -gy / m, gx / m
    f = np.where(ux < 0, -1, 1)
    sx, sy = ux * f * k + (1 - k), uy * f * k
    q = np.hypot(sx, sy) + 1e-6
    cx = np.where(sky, sx / q, cx)
    cy = np.where(sky, sy / q, cy)
    n = rng.random((h, w)).astype("f4")
    n2 = np.asarray(Image.fromarray(rng.random((h // 2 + 1, w // 2 + 1)).astype("f4")).resize((w, h), Image.BICUBIC))
    fine = rank(lic(n, cx, cy, L))
    wide = rank(lic(n2, cx, cy, L + 6))
    line = np.where(mat == 1, wide * 0.6 + fine * 0.4, fine * 0.8 + wide * 0.2)
    line = rank(line)
    line = line * 0.86 + n * 0.14
    t = np.clip(lum, 0, 1) ** np.where(sky, 0.8, np.where(mat == 1, 0.82, 0.6))
    t = t + (t - blur(t, 18)) * np.where(sky, 0.25, 0.9)
    t = np.where(sky, t * 0.92, np.where(mat == 1, t * 0.98, t * 1.12)) - 0.03
    t = np.clip(t, 0, 1)
    ink = 1 / (1 + np.exp(-(t - line) * 13))  # белый штрих на чёрном
    out = ink * (0.30 + 0.70 * np.clip(t * 1.5, 0, 1))
    star = (rng.random((h, w)) > 0.9993) & sky & (t < 0.12)
    out = np.maximum(out, blur(star.astype("f4"), 1) * 4 * rng.random((h, w)))
    return np.clip(out, 0, 1), mat


if __name__ == "__main__":
    o, _ = engrave(Image.open(sys.argv[1]))
    Image.fromarray((o * 255).astype("u1")).save(sys.argv[2])
