#!/usr/bin/env python3
"""Icon generator: recreates a "mountain summit + flag + clock" goal glyph
(gradient purple/teal/blue peaks, white rounded-square backdrop, navy clock)
and writes it as PNG at 180/192/512px. Uses Pillow + numpy, supersampled 4x
then downscaled for anti-aliased edges. Not used at runtime; run once, then
icons/*.png outputs are what the app ships."""
import numpy as np
from PIL import Image, ImageDraw

DESIGN = 512  # all coordinates below are authored in this 512x512 space
SUPERSAMPLE = 4

BG_TOP = (255, 255, 255)
BG_BOTTOM = (233, 240, 252)

PURPLE_TOP = (167, 156, 245)
PURPLE_BOTTOM = (109, 98, 222)

GREEN_TOP = (129, 224, 194)
BLUE_BOTTOM = (37, 136, 193)

SNOW = (232, 244, 248)
SNOW_SHADOW = (150, 195, 205)

POLE = (79, 90, 130)
CLOCK = (75, 85, 122)


def lerp(c1, c2, t):
    return tuple(c1[i] + (c2[i] - c1[i]) * t for i in range(3))


def linear_gradient(size, c1, c2, x0, y0, x1, y1):
    """RGB array with a linear gradient from c1 at (x0,y0) to c2 at (x1,y1)."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float64)
    dx, dy = (x1 - x0), (y1 - y0)
    length2 = dx * dx + dy * dy
    t = ((xx - x0) * dx + (yy - y0) * dy) / length2
    t = np.clip(t, 0, 1)
    out = np.empty((size, size, 3), dtype=np.uint8)
    for i in range(3):
        out[:, :, i] = (c1[i] + (c2[i] - c1[i]) * t).astype(np.uint8)
    return Image.fromarray(out, 'RGB')


def render(size):
    S = size * SUPERSAMPLE
    scale = S / DESIGN

    def pt(x, y):
        return (x * scale, y * scale)

    def poly_mask(points):
        m = Image.new('L', (S, S), 0)
        ImageDraw.Draw(m).polygon([pt(x, y) for x, y in points], fill=255)
        return m

    def ellipse_mask(cx, cy, r):
        m = Image.new('L', (S, S), 0)
        ImageDraw.Draw(m).ellipse([pt(cx - r, cy - r), pt(cx + r, cy + r)], fill=255)
        return m

    img = linear_gradient(S, BG_TOP, BG_BOTTOM, 0, 0, S, S).convert('RGBA')
    d = ImageDraw.Draw(img)

    # Back peak (purple, smaller, upper-left)
    purple_grad = linear_gradient(S, PURPLE_TOP, PURPLE_BOTTOM, *pt(70, 240), *pt(150, 392))
    img.paste(purple_grad, (0, 0), poly_mask([(146.6, 256.0), (68.6, 392.0), (229.4, 392.0)]))

    # Front peak (green -> blue, larger, taller), drawn on top
    peak_grad = linear_gradient(S, GREEN_TOP, BLUE_BOTTOM, *pt(200, 190), *pt(300, 392))
    img.paste(peak_grad, (0, 0), poly_mask([(245.9, 183.9), (173.2, 392.0), (321.0, 392.0)]))

    # Snow cap near the summit, with a small shadow facet
    img.paste(Image.new('RGBA', (S, S), SNOW), (0, 0),
              poly_mask([(245.9, 183.9), (216, 246), (245, 224), (276, 250)]))
    img.paste(Image.new('RGBA', (S, S), SNOW_SHADOW), (0, 0),
              poly_mask([(245.9, 183.9), (245, 224), (276, 250), (256, 232)]))

    # Flag pole
    pole_w = 7 * scale
    d.line([pt(245.9, 183.9), pt(245.9, 90)], fill=POLE, width=int(pole_w))

    # Swallow-tail flag pennant, gradient green -> blue
    flag_pts = [(245.9, 93), (316, 100), (330, 117), (301, 130), (330, 143), (245.9, 150)]
    flag_grad = linear_gradient(S, GREEN_TOP, BLUE_BOTTOM, *pt(246, 120), *pt(330, 120))
    img.paste(flag_grad, (0, 0), poly_mask(flag_pts))

    # Clock: ring outline + tick marks + hands, face left transparent (shows backdrop)
    cx, cy, r = 368.4, 329.9, 74
    ring_w = 15 * scale
    d.ellipse([pt(cx - r, cy - r), pt(cx + r, cy + r)], outline=CLOCK, width=int(ring_w))
    tick_r = 5.5
    for ang in (0, 90, 180, 270):
        import math
        rad = math.radians(ang)
        tx, ty = cx + (r - 20) * math.sin(rad), cy - (r - 20) * math.cos(rad)
        d.ellipse([pt(tx - tick_r, ty - tick_r), pt(tx + tick_r, ty + tick_r)], fill=CLOCK)
    hand_w = 8 * scale
    d.line([pt(cx, cy), pt(cx, cy - r + 22)], fill=CLOCK, width=int(hand_w))
    d.line([pt(cx, cy), pt(cx + (r - 30) * 0.85, cy + (r - 30) * 0.55)], fill=CLOCK, width=int(hand_w))
    hub = 7
    d.ellipse([pt(cx - hub, cy - hub), pt(cx + hub, cy + hub)], fill=CLOCK)

    return img.convert('RGB').resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    for size in (180, 192, 512):
        render(size).save(f'icon-{size}.png')
        print(f'wrote icon-{size}.png')
