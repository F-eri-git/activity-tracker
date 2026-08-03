#!/usr/bin/env python3
"""Icon generator: draws an accent-purple square with a mountain + flag +
clock glyph (goal / milestone motif) and writes it as PNG at 180/192/512px.
Uses Pillow, supersampled 4x then downscaled for anti-aliased edges.
Not used at runtime; run once, then icons/*.png outputs are what the app ships."""
from PIL import Image, ImageDraw

BG = (0x91, 0x84, 0xd9, 255)  # --color-accent
FG = (0x16, 0x18, 0x26, 255)  # --color-bg, glyph color so it reads on the accent square

DESIGN = 512  # all coordinates below are authored in this 512x512 space
SUPERSAMPLE = 4


def render(size):
    S = size * SUPERSAMPLE
    img = Image.new('RGBA', (S, S), BG)
    d = ImageDraw.Draw(img)

    def pt(x, y):
        return (x * S / DESIGN, y * S / DESIGN)

    # Back peak (smaller, upper-left)
    d.polygon([pt(210, 140), pt(150, 292), pt(272, 292)], fill=FG)

    # Front peak (larger, lower-right), drawn on top
    d.polygon([pt(302, 192), pt(188, 342), pt(392, 342)], fill=FG)

    # Flag pole, rising from the back peak's summit
    pole_w = 6 * S / DESIGN
    d.line([pt(210, 140), pt(210, 88)], fill=FG, width=int(pole_w))
    # Flag pennant
    d.polygon([pt(210, 90), pt(262, 106), pt(210, 122)], fill=FG)

    # Clock, overlapping the base of the front peak
    ccx, ccy, cr = 366, 312, 56
    d.ellipse([pt(ccx - cr, ccy - cr), pt(ccx + cr, ccy + cr)], fill=FG)
    inner = cr - 8
    d.ellipse([pt(ccx - inner, ccy - inner), pt(ccx + inner, ccy + inner)], fill=BG)
    # Hour + minute hands
    hand_w = 7 * S / DESIGN
    d.line([pt(ccx, ccy), pt(ccx, ccy - inner + 12)], fill=FG, width=int(hand_w))
    d.line([pt(ccx, ccy), pt(ccx + inner - 18, ccy)], fill=FG, width=int(hand_w))
    d.ellipse([pt(ccx - 5, ccy - 5), pt(ccx + 5, ccy + 5)], fill=FG)

    return img.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    for size in (180, 192, 512):
        render(size).save(f'icon-{size}.png')
        print(f'wrote icon-{size}.png')
