#!/usr/bin/env python3
"""Build app icon exports from the approved v1.2 icon pack.

Source of truth: art-source/something-in-the-static/icon-primary/
Approved mark: source-neon-signal-egg.png (the second selected design).

The pack already ships exact square, transparent, maskable and ICO exports, so
those are copied verbatim. Android launcher densities and splash screens are
derived here because the pack does not target Capacitor's resource layout.

Outputs (stable filenames — do not rename without a manifest migration):
  public/favicon-{16,24,32,48}.png
  public/apple-touch-icon.png
  public/pwa-{192x192,512x512,maskable-512x512}.png
  public/glyphs/{spectra,lineages}/*.svg
  build/icon.png, build/icon.ico
  android mipmap-*/ic_launcher{,_round,_foreground}.png
  android drawable*/splash.png
"""
from pathlib import Path
from PIL import Image, ImageDraw
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
ICON = ROOT / "art-source/something-in-the-static/icon-primary"
SPECTRA = ROOT / "art-source/something-in-the-static/assets/icons/svg/spectra"
LINEAGES = ROOT / "art-source/something-in-the-static/assets/icons/svg/lineages"

MIDNIGHT = (16, 28, 43, 255)


def need(path):
    if not path.exists():
        sys.exit(f"missing approved master: {path}")
    return path


SQUARE_1024 = need(ICON / "app-icon-square-1024.png")
SQUARE_512 = need(ICON / "app-icon-square-512.png")
TRANSPARENT_1024 = need(ICON / "app-icon-transparent-1024.png")
MARK = Image.open(TRANSPARENT_1024).convert("RGBA")
bbox = MARK.getbbox()
if not bbox:
    sys.exit("transparent icon master is empty")
MARK = MARK.crop(bbox)


def fit(mark, box):
    scale = min(box / mark.width, box / mark.height)
    size = (max(1, round(mark.width * scale)), max(1, round(mark.height * scale)))
    return mark.resize(size, Image.LANCZOS)


def save(im, rel):
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    return rel


def copy(src, rel):
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, out)
    return rel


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


def rounded_square(size, radius=0.22):
    image = Image.open(SQUARE_1024).convert("RGBA").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius), fill=255)
    image.putalpha(mask)
    return image


def circle_square(size):
    image = Image.open(SQUARE_1024).convert("RGBA").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    image.putalpha(mask)
    return image


written = []

# --- favicon and PWA: copy the pack exports verbatim ------------------------
for size in (16, 24, 32, 48):
    written.append(copy(ICON / f"app-icon-square-{size}.png", f"public/favicon-{size}x{size}.png"))
written.append(copy(ICON / "app-icon-square-180.png", "public/apple-touch-icon.png"))
written.append(copy(ICON / "icon-192.png", "public/pwa-192x192.png"))
written.append(copy(ICON / "icon-512.png", "public/pwa-512x512.png"))
written.append(copy(ICON / "icon-maskable-512.png", "public/pwa-maskable-512x512.png"))

# --- desktop ---------------------------------------------------------------
written.append(copy(SQUARE_512, "build/icon.png"))
written.append(copy(ICON / "icon.ico", "build/icon.ico"))

# --- glyph libraries (supplementary vector kit) ----------------------------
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
    written.append(save(rounded_square(size), f"android/app/src/main/res/mipmap-{density}/ic_launcher.png"))
    written.append(save(circle_square(size), f"android/app/src/main/res/mipmap-{density}/ic_launcher_round.png"))
for density, size in FG_DENSITY.items():
    base = canvas(size, None)
    mark = fit(MARK, int(size * 0.56))
    base.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    written.append(save(base, f"android/app/src/main/res/mipmap-{density}/ic_launcher_foreground.png"))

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

# Remove the obsolete hand-authored SVG favicon if it is still present.
old_svg = ROOT / "public/favicon.svg"
if old_svg.exists():
    old_svg.unlink()

print(f"built {len(written)} assets from {SQUARE_1024.relative_to(ROOT)}")
for rel in written:
    print(" ", rel)
