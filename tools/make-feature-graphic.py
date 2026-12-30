#!/usr/bin/env python3
"""Make the 1024x500 Google Play feature graphic from the site's hero photo.

Usage:  python3 tools/make-feature-graphic.py   (needs Pillow)
Fonts are downloaded once to /tmp/grv-fonts.
"""
import os, urllib.request
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = '/tmp/grv-fonts'
os.makedirs(FONT_DIR, exist_ok=True)

FONTS = {
    'serif': ('CormorantGaramond.ttf', 'https://github.com/google/fonts/raw/main/ofl/cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf'),
    'sans': ('Manrope.ttf', 'https://github.com/google/fonts/raw/main/ofl/manrope/Manrope%5Bwght%5D.ttf'),
}
for key, (name, url) in FONTS.items():
    dest = os.path.join(FONT_DIR, name)
    if not os.path.exists(dest):
        print('downloading', name)
        urllib.request.urlretrieve(url, dest)


def font(key, size, weight=None):
    f = ImageFont.truetype(os.path.join(FONT_DIR, FONTS[key][0]), size)
    if weight:
        try:
            f.set_variation_by_name(weight)
        except Exception:
            pass
    return f


W, H = 1024, 500
hero = Image.open(os.path.join(ROOT, 'assets/img/hero-poster.jpg')).convert('RGB')
# centre crop to 1024:500
ratio = W / H
cw = hero.width
ch = int(round(cw / ratio))
if ch > hero.height:
    ch = hero.height
    cw = int(round(ch * ratio))
left = (hero.width - cw) // 2
top = (hero.height - ch) // 2
img = hero.crop((left, top, left + cw, top + ch)).resize((W, H), Image.LANCZOS)

# dark gradient from the left so the text is readable
shade = Image.new('L', (W, H), 0)
px = shade.load()
for x in range(W):
    a = int(235 * max(0.0, 1 - x / (W * 0.78)))
    for y in range(H):
        px[x, y] = a
img = Image.composite(Image.new('RGB', (W, H), (7, 7, 9)), img, shade).filter(ImageFilter.GaussianBlur(0.4))

d = ImageDraw.Draw(img)

# arch emblem (gold lines, transparent background)
icon = Image.open(os.path.join(ROOT, 'assets/icons/icon-512.png')).convert('RGBA')
icon = icon.resize((84, 84), Image.LANCZOS)
img.paste(icon, (56, 62), icon)

GOLD = (212, 176, 115)
CREAM = (240, 234, 222)

# brand name
d.text((56, 176), 'GetRoomVibe', font=font('serif', 104, 'SemiBold'), fill=CREAM)
# gold rule
d.rectangle([60, 316, 170, 318], fill=GOLD)
# tagline
d.text((56, 338), 'Premium hotel websites', font=font('sans', 30, 'SemiBold'), fill=GOLD)
d.text((56, 376), '3D virtual tours  ·  Direct booking  ·  Monthly plans', font=font('sans', 24, 'Regular'), fill=CREAM)
d.text((56, 426), '30-day free trial  ·  getroomvibe.com', font=font('sans', 22, 'Medium'), fill=(200, 190, 172))

out = os.path.join(ROOT, 'files', 'play-feature-graphic-1024x500.png')
img.save(out, 'PNG', optimize=True)
print('wrote', os.path.relpath(out, ROOT), img.size)
