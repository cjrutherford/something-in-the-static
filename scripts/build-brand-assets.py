#!/usr/bin/env python3
"""Build app icon exports from the approved brand masters.

Source of truth: art-source/something-in-the-static/.
Approved mark: driftfall (egg carried on signal waves).

Outputs (stable filenames — do not rename without a manifest migration):
  public/favicon-{16,24,32,48}.png
  public/apple-touch-icon.png
  public/favicon.svg
  public/pwa-{192x192,512x512,maskable-512x512}.png
  public/glyphs/spectra/*.svg
  public/glyphs/lineages/*.svg
  build/icon.png
  android mipmap-*/ic_launcher{,_round,_foreground}.png
  android drawable*/splash.png

The Android resource names are frozen; only their pixels change.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "art-source/something-in-the-static/assets/icons/png/brand/driftfall-512.png"
FULL = ROOT / "art-source/something-in-the-static/icons/icon-source-1024.png"
MARK_SRC = ROOT / "art-source/something-in-the-static/icons/icon-mark-1024.png"
SVG = ROOT / "art-source/something-in-the-static/icon-source.svg"
SPECTRA = ROOT / "art-source/something-in-the-static/assets/icons/svg/spectra"
LINEAGES = ROOT / "art-source/something-in-the-static/assets/icons/svg/lineages"

MIDNIGHT = (16, 28, 43, 255)
CREAM = (241, 236, 221, 255)


def load_mark(path):
    if not path.exists():
        sys.exit(f"missing approved master: {path}")
    im = Image.open(path).convert("RGBA")
    bbox = im.getbbox()
    if not bbox:
        sys.exit(f"brand master is empty: {path}")
    return im.crop(bbox)


MARK = load_mark(MARK_SRC if MARK_SRC.exists() else SRC)
FULL_IMG = Image.open(FULL).convert("RGBA") if FULL.exists() else None


def fit(mark, box):
    scale = min(box / mark.width, box / mark.height)
    size = (max(1, round(mark.width * scale)), max(1, round(mark.height * scale)))
    return mark.resize(size, Image.LANCZOS)


def canvas(size, background=MIDNIGHT, radius=0.0):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if background is None:
        return im
    draw = ImageDraw.Draw(im)
    if radius <= 0:
        draw.rectangle([0, 0, size - 1, size - 1], fill=background)
    else:
        draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius), fill=background)
    return im


def icon(size, fraction, *, background=MIDNIGHT, radius=0.0, transparent=False):
    base = canvas(size, None if transparent else background, radius)
    mark = fit(MARK, int(size * fraction))
    base.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    return base


def full_bleed(size, radius=0.0):
    """Resize the full-bleed master; optionally mask rounded corners."""
    if FULL_IMG is None:
        return icon(size, 0.78, radius=radius)
    image = FULL_IMG.resize((size, size), Image.LANCZOS).convert("RGBA")
    if radius > 0:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius), fill=255)
        image.putalpha(mask)
    return image


def circle_full(size):
    if FULL_IMG is None:
        return circle_icon(size, 0.70)
    image = FULL_IMG.resize((size, size), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    image.putalpha(mask)
    return image


def circle_icon(size, fraction):
    base = canvas(size, MIDNIGHT)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    base.putalpha(mask)
    mark = fit(MARK, int(size * fraction))
    base.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    return base


def save(im, rel):
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    return rel


written = []

# --- favicon ladder --------------------------------------------------------
for size in (16, 24, 32, 48):
    written.append(save(full_bleed(size, radius=0.22), f"public/favicon-{size}x{size}.png"))
written.append(save(full_bleed(180, radius=0.22), "public/apple-touch-icon.png"))
shutil.copyfile(SVG, ROOT / "public/favicon.svg")
written.append("public/favicon.svg")

# --- PWA -------------------------------------------------------------------
written.append(save(full_bleed(192, radius=0.22), "public/pwa-192x192.png"))
written.append(save(full_bleed(512, radius=0.22), "public/pwa-512x512.png"))
written.append(save(full_bleed(512, radius=0.0), "public/pwa-maskable-512x512.png"))

# --- desktop ---------------------------------------------------------------
written.append(save(full_bleed(512, radius=0.22), "build/icon.png"))

# --- glyph libraries -------------------------------------------------------
glyphs = ROOT / "public/glyphs"
for family, src_dir in (("spectra", SPECTRA), ("lineages", LINEAGES)):
    (glyphs / family).mkdir(parents=True, exist_ok=True)
    for svg in sorted(src_dir.glob("*-color.svg")):
        name = svg.name.replace("-color.svg", ".svg")
        shutil.copyfile(svg, glyphs / family / name)
        written.append(f"public/glyphs/{family}/{name}")

# --- Android launcher ------------------------------------------------------
RES = ROOT / "android/app/src/main/res"
DENSITY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FG_DENSITY = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
for density, size in DENSITY.items():
    written.append(save(full_bleed(size, radius=0.22), f"android/app/src/main/res/mipmap-{density}/ic_launcher.png"))
    written.append(save(circle_full(size), f"android/app/src/main/res/mipmap-{density}/ic_launcher_round.png"))
for density, size in FG_DENSITY.items():
    written.append(save(
        icon(size, 0.56, transparent=True),
        f"android/app/src/main/res/mipmap-{density}/ic_launcher_foreground.png"
    ))

# Adaptive background colour (resource name frozen).
bg_xml = ROOT / "android/app/src/main/res/values/ic_launcher_background.xml"
if bg_xml.exists():
    bg_xml.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<resources>\n'
        '    <color name="ic_launcher_background">#101C2B</color>\n'
        '</resources>\n'
    )
    written.append("android/app/src/main/res/values/ic_launcher_background.xml")

# --- splash ----------------------------------------------------------------
for splash in sorted(RES.glob("drawable*/splash.png")):
    w, h = Image.open(splash).size
    base = Image.new("RGBA", (w, h), MIDNIGHT)
    mark = fit(MARK, int(min(w, h) * 0.30))
    base.alpha_composite(mark, ((w - mark.width) // 2, (h - mark.height) // 2))
    base.convert("RGB").save(splash)
    written.append(str(splash.relative_to(ROOT)))

print(f"built {len(written)} assets from {(FULL if FULL_IMG is not None else SRC).relative_to(ROOT)}")
for rel in written:
    print(" ", rel)
