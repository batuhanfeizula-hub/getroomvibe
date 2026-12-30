#!/usr/bin/env python3
"""Generate the GetRoomVibe app icons (PNG) for the web manifest / Android app.

The design is the same gold arch as assets/favicon.svg, drawn on a 40x40 grid.
Usage:  python3 tools/make-icons.py      (needs Pillow: pip install pillow)
"""
import os
from PIL import Image, ImageDraw, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'icons')
os.makedirs(OUT, exist_ok=True)

SS = 4  # supersampling factor for smooth edges
BG = (10, 10, 13)          # #0a0a0d
GOLD_DARK = (156, 122, 69)
GOLD_MID = (200, 165, 106)
GOLD_LIGHT = (239, 217, 168)


def arch(draw, left, right, top, bottom, stroke, value=255):
    """Draw a rounded-top arch (doorway) outline."""
    cx = (left + right) / 2.0
    half = (right - left) / 2.0
    cy = top + half
    r = stroke / 2.0
    # top half circle
    draw.arc([left, top, right, top + 2 * half], 180, 360, fill=value, width=int(round(stroke)))
    # two straight sides
    draw.rectangle([left + r - r, cy, left + r, bottom - r], fill=value)
    draw.rectangle([right - r, cy, right - r + r, bottom - r], fill=value)
    # rounded bottom caps
    draw.ellipse([left, bottom - stroke, left + stroke, bottom], fill=value)
    draw.ellipse([right - stroke, bottom - stroke, right, bottom], fill=value)


def make(size, rounded, scale, path):
    n = size * SS
    unit = n / 40.0 * scale
    off = (n - 40.0 * unit) / 2.0

    def u(v):
        return off + v * unit

    # --- background ---
    bg_mask = Image.new('L', (n, n), 0)
    bd = ImageDraw.Draw(bg_mask)
    if rounded:
        bd.rounded_rectangle([0, 0, n - 1, n - 1], radius=int(round(9 * unit)), fill=255)
    else:
        bd.rectangle([0, 0, n - 1, n - 1], fill=255)

    # --- gold emblem mask (same geometry as assets/favicon.svg) ---
    em = Image.new('L', (n, n), 0)
    d = ImageDraw.Draw(em)
    arch(d, u(9), u(31), u(7), u(32), 2.2 * unit)
    arch(d, u(15), u(25), u(15), u(32), 1.3 * unit)
    dot_r = 1.8 * unit
    d.ellipse([u(20) - dot_r, u(24) - dot_r, u(20) + dot_r, u(24) + dot_r], fill=255)

    # --- diagonal gold gradient ---
    col = Image.new('L', (1, n))
    col.putdata([int(255 * y / (n - 1)) for y in range(n)])
    grad = col.resize((n, n)).rotate(-45, resample=Image.BILINEAR, expand=False)
    grad = ImageOps.colorize(grad, black=GOLD_DARK, white=GOLD_LIGHT, mid=GOLD_MID, midpoint=115)

    # --- compose ---
    canvas = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    bg = Image.new('RGBA', (n, n), BG + (255,))
    canvas.paste(bg, (0, 0), bg_mask)
    canvas.paste(grad, (0, 0), em)

    out = canvas.resize((size, size), Image.LANCZOS)
    out.save(path, 'PNG', optimize=True)
    print('wrote', os.path.relpath(path, ROOT), out.size)


if __name__ == '__main__':
    make(512, True, 1.0, os.path.join(OUT, 'icon-512.png'))
    make(192, True, 1.0, os.path.join(OUT, 'icon-192.png'))
    make(512, False, 0.78, os.path.join(OUT, 'icon-maskable-512.png'))
    make(180, False, 1.0, os.path.join(OUT, 'apple-touch-icon.png'))
