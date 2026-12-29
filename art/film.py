"""Демо-ролик для плеера из кадров art/scene.js: python3 art/film.py папка_с_кадрами выход.mp4"""

import sys, subprocess, os, tempfile, wave
import numpy as np
from PIL import Image, ImageOps, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engrave import engrave
from multiprocessing import Pool

D, OUT = sys.argv[1:3]
W, H, FPS = 1280, 720, 24
# кадр, секунды, окно в начале и в конце: центр x, центр y, ширина (доли кадра)
SHOTS = [
    ("a", 8.5, (0.50, 0.50, 1), (0.57, 0.42, 0.74)),
    ("c", 8.5, (0.44, 0.50, 0.86), (0.56, 0.50, 0.86)),
    ("d", 8, (0.48, 0.5, 0.96), (0.52, 0.46, 0.8)),
    ("b", 8, (0.5, 0.52, 0.98), (0.5, 0.40, 0.76)),
    ("e", 9, (0.5, 0.6, 0.8), (0.5, 0.4, 0.8)),
]
FADE = 0.7


def prep(k):
    im = Image.open(f"{D}/{k}.png").convert("RGB")
    if im.width > 1920:
        im = im.resize((1920, 1080), Image.LANCZOS)
    line, _ = engrave(im)
    tone = np.asarray(im)[..., 0].astype("f4") / 255
    x = np.clip(line * 0.62 + tone**0.7 * 0.42, 0, 1)
    return ImageOps.colorize(Image.fromarray((x * 255).astype("u1")), (9, 9, 10), (226, 220, 206)).filter(
        ImageFilter.GaussianBlur(0.6)
    )


def frame(src, a, b, u):
    u = u * u * (3 - 2 * u) * 0.5 + u * 0.5
    cx, cy, w = (p + (q - p) * u for p, q in zip(a, b))
    w *= src.width
    h = w * H / W
    x = min(max(cx * src.width - w / 2, 0), src.width - w)
    y = min(max(cy * src.height - h / 2, 0), src.height - h)
    return np.asarray(src.transform((W, H), Image.EXTENT, (x, y, x + w, y + h), Image.BICUBIC)).astype("f4")


if __name__ == "__main__":
    with Pool(4) as p:
        src = p.map(prep, [s[0] for s in SHOTS])
    starts = np.cumsum([0] + [s[1] - FADE for s in SHOTS])
    T = float(starts[-1] + FADE)
    N = int(T * FPS)
    rng = np.random.default_rng(2)
    n = 70
    p0 = rng.random((n, 2)) * [W, H]
    sp = rng.random((n, 2)) * [34, -26] + [14, -9]
    z = rng.random(n) * 0.8 + 0.3  # пепел на ветру
    t = np.arange(int(T * 22050)) / 22050
    nz = rng.normal(0, 1, len(t))
    f = np.fft.rfft(nz)
    q = np.fft.rfftfreq(len(t), 1 / 22050)
    wind = np.fft.irfft(f * (1 / (1 + (q / 260) ** 2)) * (q > 45), len(t))
    wind /= np.abs(wind).max()
    snd = wind * (0.45 + 0.3 * np.sin(t * 0.7) + 0.2 * np.sin(t * 1.9 + 1)) * 0.5 + np.sin(
        2 * np.pi * 55 * t
    ) * 0.05 * (1 + np.sin(t * 0.4))
    snd *= np.clip(np.minimum(t, T - t) / 1.5, 0, 1)
    wv = tempfile.mktemp(".wav")
    w = wave.open(wv, "wb")
    w.setparams((1, 2, 22050, 0, "NONE", ""))
    w.writeframes((snd * 20000).astype("<i2").tobytes())
    w.close()
    ff = subprocess.Popen(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            f"{W}x{H}",
            "-r",
            str(FPS),
            "-i",
            "-",
            "-i",
            wv,
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            os.environ.get("CRF", "31"),
            "-pix_fmt",
            "yuv420p",
            "-g",
            "48",
            "-c:a",
            "aac",
            "-b:a",
            "56k",
            "-movflags",
            "+faststart",
            "-shortest",
            OUT,
        ],
        stdin=subprocess.PIPE,
    )
    for i in range(N):
        s = i / FPS
        fr = np.zeros((H, W, 3), "f4")
        for k, (name, d, a, b) in enumerate(SHOTS):
            u = s - starts[k]
            if 0 <= u < d:
                al = min(1, u / FADE) if k else 1
                fr = fr * (1 - al) + frame(src[k], a, b, u / d) * al
        pos = (p0 + sp * s + np.stack([np.sin(s * 1.3 + p0[:, 1]) * 9, np.cos(s + p0[:, 0]) * 6], 1)) % [W, H]
        for (x, y), k in zip(pos.astype(int), z):
            r = 2 if k > 0.8 else 1
            fr[max(y - r, 0) : y + r, max(x - r, 0) : x + r] += np.array([226, 216, 196]) * k * 0.55
        fr *= min(1, s / 1.2, (T - s) / 1.2)
        ff.stdin.write(np.clip(fr, 0, 255).astype("u1").tobytes())
    ff.stdin.close()
    ff.wait()
    os.remove(wv)
