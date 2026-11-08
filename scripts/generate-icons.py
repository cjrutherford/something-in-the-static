#!/usr/bin/env python3
"""Generate Something in the Static PWA icons from a single pixel-art master.

The artwork is authored on a 64x64 logical pixel grid.  Every logical pixel
becomes an 8x8 block in the 512x512 master (NEAREST, no filtering), which
keeps the block edges crisp.  The 192x192 install icon is a single LANCZOS
downsample of that master so it stays readable on phone launchers.

Outputs (all in public/):
  pwa-192x192.png            192x192  purpose "any"
  pwa-512x512.png            512x512  purpose "any"
  pwa-maskable-512x512.png   512x512  purpose "maskable" (safe-zone aware)

Run:
  python3 scripts/generate-icons.py

No network access, no external assets.  Requires Pillow.
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

GRID = 64
SCALE = 8
MASTER = GRID * SCALE  # 512

# --- Palette (matches src/style.css tokens + manifest colors) --------------
BG = (7, 9, 14)  # #07090e
BG_GLOW = (10, 15, 23)
BG_GLOW_INNER = (12, 20, 31)
RING = (16, 56, 67)  # #103843 dim circuit ring
RING_NODE = (0, 120, 138)
CYAN = (0, 242, 254)  # #00f2fe
CYAN_DIM = (0, 150, 168)
CYAN_DEEP = (0, 78, 94)
EMBER = (249, 115, 22)  # #f97316
AMBER = (255, 183, 3)  # #ffb703
AMBER_HOT = (255, 241, 184)
BODY = (15, 26, 42)
BODY_LIGHT = (21, 37, 58)
BODY_DARK = (11, 17, 27)
FRAME = (22, 32, 44)

# Row spans for the creature body silhouette (inclusive x ranges).
BODY_SPANS = {
    16: (26, 37),
    17: (24, 39),
    18: (22, 41),
    19: (21, 42),
    20: (20, 43),
    21: (19, 44),
    22: (18, 45),
    23: (17, 46),
    24: (17, 46),
    25: (16, 47),
    26: (16, 47),
    27: (16, 47),
    28: (16, 47),
    29: (16, 47),
    30: (16, 47),
    31: (16, 47),
    32: (16, 47),
    33: (16, 47),
    34: (16, 47),
    35: (16, 47),
    36: (17, 46),
    37: (17, 46),
    38: (18, 45),
    39: (18, 45),
    40: (19, 44),
    41: (20, 43),
    42: (21, 42),
    43: (23, 40),
    44: (25, 38),
    45: (27, 36),
}


def rect(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, color) -> None:
    """Filled rectangle using inclusive pixel coordinates."""
    draw.rectangle((x0, y0, x1, y1), fill=color)


# Ears are part of the same silhouette so the cyan rim wraps them cleanly.
EAR_SPANS = {
    13: (22, 23),
    14: (21, 23),
    15: (20, 23),
    16: (19, 23),
    17: (18, 23),
    18: (17, 23),
    19: (17, 22),
    20: (17, 22),
    21: (17, 21),
    22: (17, 20),
}
EAR_SPANS_RIGHT = {y: (63 - x1, 63 - x0) for y, (x0, x1) in EAR_SPANS.items()}

# Feet merge into the bottom of the body silhouette.
FOOT_SPANS = {
    45: [(21, 26), (37, 42)],
    46: [(21, 26), (37, 42)],
    47: [(21, 26), (37, 42)],
    48: [(22, 25), (38, 41)],
}


def _add_spans(cells: set[tuple[int, int]], spans: dict[int, tuple[int, int]]) -> None:
    for y, (x0, x1) in spans.items():
        for x in range(x0, x1 + 1):
            cells.add((x, y))


def body_mask() -> set[tuple[int, int]]:
    cells: set[tuple[int, int]] = set()
    _add_spans(cells, BODY_SPANS)
    _add_spans(cells, EAR_SPANS)
    _add_spans(cells, EAR_SPANS_RIGHT)
    for y, spans in FOOT_SPANS.items():
        for x0, x1 in spans:
            cells.update((x, y) for x in range(x0, x1 + 1))
    return cells


def _outline(draw: ImageDraw.ImageDraw, cells: set[tuple[int, int]], color) -> None:
    for x, y in sorted(cells):
        neighbours = ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
        if any(cell not in cells for cell in neighbours):
            draw.point((x, y), fill=color)


def draw_stepped_glow(draw: ImageDraw.ImageDraw, cx: float, cy: float) -> None:
    """Two flat elliptical bands instead of an anti-aliased radial blur."""
    bands = [(30.5, BG_GLOW), (24.0, BG_GLOW_INNER)]
    for radius, color in bands:
        draw.ellipse(
            (cx - radius, cy - radius * 0.92, cx + radius, cy + radius * 0.92),
            fill=color,
        )


def draw_hex_ring(draw: ImageDraw.ImageDraw, cx: float, cy: float, radius: float) -> None:
    """Flat-top hexagon outline plus dim nodes at its vertices."""
    points = []
    for index in range(6):
        angle = math.radians(60 * index)
        points.append((round(cx + radius * math.cos(angle)), round(cy + radius * math.sin(angle))))
    draw.line(points + [points[0]], fill=RING, width=1, joint="curve")
    for index, (x, y) in enumerate(points):
        color = CYAN_DEEP if index % 2 else RING_NODE
        draw.point((x, y), fill=color)
        draw.point((x + 1, y), fill=color)
        draw.point((x, y + 1), fill=color)
        draw.point((x + 1, y + 1), fill=color)


def draw_circuit_traces(draw: ImageDraw.ImageDraw) -> None:
    """Short traces leaving the hex ring, each ending in a solder pad.

    They are attached to the ring on purpose; floating traces read as noise
    at launcher sizes.
    """
    traces = [
        # (ring anchor, pad)
        ((9, 32), (6, 32)),
        ((54, 32), (57, 32)),
        ((20, 52), (15, 57)),
        ((43, 52), (48, 57)),
        ((20, 12), (17, 9)),
        ((43, 12), (46, 9)),
    ]
    for (x0, y0), (x1, y1) in traces:
        draw.line((x0, y0, x1, y1), fill=RING, width=1)
        rect(draw, x1 - 1, y1 - 1, x1, y1, RING_NODE)


def draw_body(draw: ImageDraw.ImageDraw) -> None:
    # Ears first: body fill then rim, all from the union silhouette.
    for spans in (EAR_SPANS, EAR_SPANS_RIGHT):
        for y, (x0, x1) in spans.items():
            draw.line((x0, y, x1, y), fill=BODY)

    # Lit crown and darker base, flat bands only (no gradients).
    for y, (x0, x1) in BODY_SPANS.items():
        if y <= 23:
            color = BODY_LIGHT
        elif y >= 40:
            color = BODY_DARK
        else:
            color = BODY
        draw.line((x0, y, x1, y), fill=color)

    cells = body_mask()

    # Inner-ear ember pixels.
    for ex in (20, 42):
        rect(draw, ex, 15, ex + 1, 16, EMBER)

    # Antenna stalk and ember orb.
    rect(draw, 31, 12, 32, 16, CYAN)
    rect(draw, 31, 12, 31, 16, CYAN_DIM)
    orb = [
        (30, 7, 33, 7),
        (29, 8, 34, 8),
        (29, 9, 34, 9),
        (29, 10, 34, 10),
        (30, 11, 33, 11),
    ]
    for x0, y0, x1, y1 in orb:
        draw.line((x0, y0, x1, y1), fill=AMBER)
    rect(draw, 30, 8, 31, 9, AMBER_HOT)
    draw.point((29, 9), fill=EMBER)
    draw.point((34, 9), fill=EMBER)
    draw.point((30, 11), fill=EMBER)
    draw.point((33, 11), fill=EMBER)

    # Eyes: chunky amber blocks with a hot 2x2 catchlight.
    for ex in (22, 36):
        rect(draw, ex, 25, ex + 5, 31, AMBER)
        rect(draw, ex + 1, 26, ex + 2, 27, AMBER_HOT)
        draw.line((ex, 31, ex + 5, 31), fill=EMBER)

    # Smile: a chunky ember crescent, legible down to 32px without a dark hole.
    rect(draw, 29, 35, 30, 35, EMBER)
    rect(draw, 33, 35, 34, 35, EMBER)
    rect(draw, 28, 36, 35, 36, EMBER)
    rect(draw, 29, 37, 34, 37, EMBER)
    rect(draw, 30, 36, 33, 36, AMBER)

    # Cheek circuit studs.
    for side in (0, 1):
        x = 19 if side == 0 else 44
        step = 2 if side == 0 else -2
        draw.line((x, 33, x + step, 33), fill=CYAN_DEEP)
        draw.line((x + step, 33, x + step, 35), fill=CYAN_DEEP)
        draw.point((x + step, 35), fill=CYAN_DIM)

    # Feet: ember blocks with dark tread, rim comes from the silhouette pass.
    for y, spans in FOOT_SPANS.items():
        for x0, x1 in spans:
            draw.line((x0, y, x1, y), fill=EMBER)
    for pad0, pad1 in ((22, 25), (38, 41)):
        rect(draw, pad0, 47, pad1, 48, BODY_DARK)
        rect(draw, pad0 + 1, 47, pad1 - 1, 47, AMBER)
    _outline(draw, cells, CYAN)


def draw_sparkles(draw: ImageDraw.ImageDraw) -> None:
    """Two small pixel sparks to balance the ring."""
    draw.point((12, 12), fill=CYAN)
    draw.point((13, 12), fill=CYAN_DIM)
    draw.point((12, 13), fill=CYAN_DIM)
    rect(draw, 51, 51, 52, 51, EMBER)
    rect(draw, 51, 50, 51, 52, EMBER)
    draw.point((52, 49), fill=AMBER)


def draw_frame(draw: ImageDraw.ImageDraw) -> None:
    """Rounded-square bezel for the 'any' icons.

    Not used by the maskable asset, where Android may crop the outer edge.
    """
    draw.rounded_rectangle((3, 3, 60, 60), radius=9, outline=FRAME, width=1)
    # Cyan corner brackets just inside the bezel.
    for cx, cy, dx, dy in (
        (7, 7, 1, 1),
        (56, 7, -1, 1),
        (7, 56, 1, -1),
        (56, 56, -1, -1),
    ):
        draw.line((cx, cy, cx + dx * 4, cy), fill=CYAN_DEEP)
        draw.line((cx, cy, cx, cy + dy * 4), fill=CYAN_DEEP)
        draw.point((cx, cy), fill=CYAN_DIM)


def render(maskable: bool) -> Image.Image:
    image = Image.new("RGB", (GRID, GRID), BG)
    draw = ImageDraw.Draw(image)

    draw_stepped_glow(draw, 31.5, 32.0)
    draw_hex_ring(draw, 31.5, 31.5, 23.0)
    if not maskable:
        # Background circuitry is decorative; the maskable asset stays inside
        # the conservative circular safe zone, so it gets the ring only.
        draw_circuit_traces(draw)
    draw_body(draw)
    if not maskable:
        draw_sparkles(draw)
        draw_frame(draw)

    return image.resize((MASTER, MASTER), Image.Resampling.NEAREST)


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)

    any_master = render(maskable=False)
    maskable_master = render(maskable=True)

    any_master.save(PUBLIC / "pwa-512x512.png", optimize=True)
    any_master.resize((192, 192), Image.Resampling.LANCZOS).save(
        PUBLIC / "pwa-192x192.png", optimize=True
    )
    maskable_master.save(PUBLIC / "pwa-maskable-512x512.png", optimize=True)

    for name in ("pwa-192x192.png", "pwa-512x512.png", "pwa-maskable-512x512.png"):
        path = PUBLIC / name
        with Image.open(path) as check:
            print(f"{name}: {check.width}x{check.height} {check.mode} {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
