"""Prepare the drawer pictures for the web.

One-off asset preparation, not a build step: run it again only when the pictures in
assets/drawer/states/ change, and commit what it writes.

    python tools/build_drawer_assets.py

Reads   assets/drawer/states/{empty,back,front,selected}.png   (originals, never served)
Writes  assets/img/drawer/{empty,back,front,selected}-<width>.webp

What it does to each picture, following assets/drawer/README.md and preview.html:
  empty     the background of the photograph is not quite white (253–254 of 255), which would
            show as a faint rectangle on the pure white page. The white point is moved so
            that it becomes 255 (everything gets 1.2 % brighter), and the edge mask of the
            preview is baked in on top, so the page needs no CSS mask or filter.
  back,     only the top 60 % is ever shown (the preview clips the rest), so the rest is
  front     cropped away.
  selected  kept whole.
The layers keep their full canvas otherwise, so the positions in
assets/js/lib/drawer-geometry.js apply unchanged.

Needs Pillow with WebP support and NumPy.
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "drawer" / "states"
OUT = ROOT / "assets" / "img" / "drawer"

# Largest size on screen: the visible drawer is at most 320 CSS px wide, the whole picture
# 1160/966 of that (384 px), a folder 72.76 % of the picture (280 px). 1×, 2×, 3×.
EMPTY_WIDTHS = (400, 800, 1160)
FOLDER_WIDTHS = (280, 560, 840)
WHITE_VISIBLE = 0.6  # keep in step with DRAWER.folder.whiteVisible
WHITE_POINT = 252    # values from here up become pure white in the empty drawer
QUALITY = 88


def ramp(length, start, full_from, full_to, end):
    """1 between full_from and full_to, falling linearly to 0 at start and end (fractions)."""
    x = (np.arange(length) + 0.5) / length
    up = np.clip((x - start) / (full_from - start), 0, 1)
    down = np.clip((end - x) / (end - full_to), 0, 1)
    return np.minimum(up, down)


def bake_empty():
    im = Image.open(SRC / "empty.png").convert("RGB")
    w, h = im.size
    px = np.minimum(np.asarray(im).astype(np.float32) * (255.0 / WHITE_POINT), 255.0)
    # preview.html: mask-image: linear-gradient(90deg, transparent 1%, black 5% 95%, transparent 99%),
    #                           linear-gradient(transparent 1%, black 7% 91%, transparent 99%); intersect
    mask = np.outer(ramp(h, .01, .07, .91, .99), ramp(w, .01, .05, .95, .99))[..., None]
    baked = px * mask + 255.0 * (1 - mask)
    return Image.fromarray(np.clip(np.rint(baked), 0, 255).astype(np.uint8), "RGB")


def clean_layer(name):
    im = Image.open(SRC / f"{name}.png").convert("RGBA")
    px = np.asarray(im).copy()
    # The generated cut-outs carry specks of alpha 1–8 in the empty margins: invisible,
    # but they cost bytes. Clear them.
    px[px[..., 3] < 9] = 0
    im = Image.fromarray(px, "RGBA")
    if name in ("back", "front"):
        im = im.crop((0, 0, im.width, round(im.height * WHITE_VISIBLE)))
    return im


def save(im, stem, width):
    height = round(im.height * width / im.width)
    resized = im.resize((width, height), Image.LANCZOS) if width != im.width else im
    path = OUT / f"{stem}-{width}.webp"
    resized.save(path, "WEBP", quality=QUALITY, alpha_quality=90, method=6)
    return path


def median_colour(px, box):
    x0, y0, x1, y1 = box
    region = px[y0:y1, x0:x1, :3].reshape(-1, 3)
    return "#%02x%02x%02x" % tuple(int(v) for v in np.median(region, axis=0))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    written = []

    empty = bake_empty()
    for width in EMPTY_WIDTHS:
        written.append(save(empty, "empty", width))
    for name in ("back", "front", "selected"):
        layer = clean_layer(name)
        for width in FOLDER_WIDTHS:
            written.append(save(layer, name, width))

    total = 0
    for path in written:
        size = path.stat().st_size
        total += size
        with Image.open(path) as check:
            print(f"{path.relative_to(ROOT).as_posix():44s} {check.width:5d} x {check.height:<5d} {size / 1024:7.1f} KB")
    print(f"{'total':44s} {'':13s} {total / 1024:7.1f} KB")

    # The background must really be white, or the picture shows as a rectangle on the page.
    for width in EMPTY_WIDTHS:
        with Image.open(OUT / f"empty-{width}.webp") as check:
            px = np.asarray(check.convert("RGB"))
            h, w = px.shape[:2]
            edge = np.concatenate([px[0].ravel(), px[-1].ravel(), px[:, 0].ravel(), px[:, -1].ravel()])
            # a band between the picture's edge and the drawer, well clear of the contact shadow
            band = np.concatenate([px[round(h * .04):round(h * .08)].ravel(), px[:, round(w * .02):round(w * .06)].ravel()])
            print(f"empty-{width}: darkest value on the outer edge = {edge.min()}, in the margin = {band.min()} (255 is pure white)")

    # Colours for assets/css/site.css
    red = np.asarray(Image.open(SRC / "selected.png").convert("RGBA"))
    panel = np.asarray(Image.open(SRC / "empty.png").convert("RGB"))
    print("--red      (tab of the red folder):", median_colour(red, (260, 80, 800, 125)))
    print("--graphite (front panel)          :", median_colour(panel, (140, 860, 1020, 960)))


if __name__ == "__main__":
    main()
