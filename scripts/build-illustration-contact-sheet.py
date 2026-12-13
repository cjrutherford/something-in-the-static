#!/usr/bin/env python3
"""Build a review contact sheet for the Season 1 Astral illustrations.

Usage:
  python3 scripts/build-illustration-contact-sheet.py

Reads art-source/illustrations.json, keeps only entries whose master exists,
and writes a labelled 3x2 sheet next to the species folders. This is a review
artifact; it does not modify the game bundle or the masters.
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
REGISTRY = ROOT / "art-source/illustrations.json"
OUT = ROOT / "art-source/species/season1-astral-contact-sheet.png"

NAMES = {
    "egg_prism": "PRISM SHARD EGG",
    "glintling": "GLINTLING",
    "chimelet": "CHIMELET",
    "sonari": "SONARI",
    "prismarch": "PRISMARCH",
    "apex_harmonic": "HARMONIC SOVEREIGN",
}

CELL = 512
GAP = 24
LABEL_H = 46
HEADER = 56
COLS = 3
ROWS = 2


def load_font(size: int):
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def main() -> int:
    registry = json.loads(REGISTRY.read_text())
    entries = registry.get("illustrations", {})
    present = []
    for species_id, meta in entries.items():
        master = ROOT / meta["master"]
        if master.exists():
            present.append((species_id, meta, master))

    if not present:
        raise SystemExit("No illustration masters found; nothing to build.")

    width = COLS * CELL + (COLS + 1) * GAP
    height = HEADER + ROWS * (CELL + LABEL_H) + (ROWS + 1) * GAP
    sheet = Image.new("RGB", (width, height), (7, 9, 14))
    draw = ImageDraw.Draw(sheet)
    title_font = load_font(22)
    label_font = load_font(20)
    meta_font = load_font(13)
    draw.text((GAP, 16), "SEASON 1 // ASTRAL LINEAGE // ILLUSTRATION REVIEW SHEET", font=title_font, fill=(56, 189, 248))

    for index, (species_id, meta, master) in enumerate(present[: COLS * ROWS]):
        col = index % COLS
        row = index // COLS
        x = GAP + col * (CELL + GAP)
        y = HEADER + GAP + row * (CELL + LABEL_H + GAP)

        with Image.open(master) as source:
            image = source.convert("RGB")
            image.thumbnail((CELL, CELL), Image.LANCZOS)
            source_width, source_height = image.size
            # Letterbox onto the cell so every form keeps its own aspect.
            cell = Image.new("RGB", (CELL, CELL), (10, 15, 26))
            cell.paste(image, ((CELL - image.width) // 2, (CELL - image.height) // 2))
            sheet.paste(cell, (x, y))

        draw.rectangle([x, y, x + CELL, y + CELL], outline=(56, 189, 248), width=2)
        draw.text((x, y + CELL + 6), NAMES.get(species_id, species_id.upper()), font=label_font, fill=(248, 250, 252))
        status = meta.get("status", "draft")
        detail = f"{status.upper()} · {meta.get('width', source_width)}x{meta.get('height', source_height)} master"
        draw.text((x, y + CELL + 30), detail, font=meta_font, fill=(148, 163, 184))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    print(f"wrote {OUT.relative_to(ROOT)} ({len(present)} illustrations)")

    # Small-size readability strip + 64 px derivatives for future UI use.
    thumb_cell = 128
    thumb_gap = 16
    strip = Image.new("RGB", (len(present) * (thumb_cell + thumb_gap) + thumb_gap, thumb_cell + 2 * thumb_gap + 24), (7, 9, 14))
    strip_draw = ImageDraw.Draw(strip)
    strip_draw.text((thumb_gap, 12), "64 / 128 PX READABILITY", font=meta_font, fill=(56, 189, 248))
    for index, (species_id, _meta, master) in enumerate(present):
        with Image.open(master) as source:
            full = source.convert("RGBA")
            thumb = full.copy()
            thumb.thumbnail((thumb_cell, thumb_cell), Image.LANCZOS)
            cell = Image.new("RGBA", (thumb_cell, thumb_cell), (10, 15, 26, 255))
            cell.alpha_composite(thumb, ((thumb_cell - thumb.width) // 2, (thumb_cell - thumb.height) // 2))
            strip.paste(cell.convert("RGB"), (thumb_gap + index * (thumb_cell + thumb_gap), thumb_gap + 16), cell)
            full.resize((64, 64), Image.LANCZOS).save(master.parent / "illustration-64.png")
    strip_path = ROOT / "art-source/species/season1-astral-128px-strip.png"
    strip.save(strip_path)
    print(f"wrote {strip_path.relative_to(ROOT)} and {len(present)} 64 px previews")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
