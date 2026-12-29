"""Готовит webp и гравюры из скачанных постеров: python3 tools/make-media.py"""

import sys, glob, os
from multiprocessing import Pool

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, R + "/art")
from PIL import Image
from engrave_photo import engrave_photo


def one(f):
    o = f.rsplit(".", 1)[0]
    last = o + ("-be" if f.endswith(".bsrc") else "-te") + ".webp"
    if os.path.exists(last) and os.path.getmtime(last) > os.path.getmtime(f):
        return
    im = Image.open(f).convert("RGB")
    if f.endswith(".bsrc"):
        w = min(1600, im.width)
        im.resize((w, im.height * w // im.width), 3).save(o + "-b.webp", quality=80)
        engrave_photo(im, 1600).save(o + "-be.webp", quality=55, method=5)
    else:
        w = min(720, im.width)
        im.resize((w, im.height * w // im.width), 3).save(o + ".webp", quality=82)
        engrave_photo(im, 760).save(o + "-e.webp", quality=58, method=5)
        im.resize((200, im.height * 200 // im.width), 3).save(o + "-t.webp", quality=80)
        engrave_photo(im, 230).save(o + "-te.webp", quality=66, method=5)


if __name__ == "__main__":
    with Pool(4) as p:
        p.map(one, glob.glob(R + "/site/img/a/*.*src"))
