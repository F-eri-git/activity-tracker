#!/usr/bin/env python3
"""One-off icon generator: draws an accent-purple square with a light
flame glyph and writes it as PNG at 180/192/512px. Pure stdlib (zlib +
struct) — no Pillow/cairosvg available in this environment. Not used at
runtime; run once, then the icons/*.png outputs are what the app ships."""
import math
import struct
import zlib

BG = (0x91, 0x84, 0xd9, 255)     # --color-accent
FG = (0x16, 0x18, 0x26, 255)     # --color-bg, used for the glyph so it reads on the accent square

def flame_polygon(cx, cy, r):
    """Teardrop/flame silhouette: a tip point plus a circular arc for the body,
    guaranteed to be a simple (non-self-intersecting) polygon."""
    tip = (cx, cy - r * 1.8)
    body_cy = cy + r * 0.25
    pts = [tip]
    start_deg, end_deg = -60, 240
    steps = 40
    for i in range(steps + 1):
        deg = start_deg + (end_deg - start_deg) * i / steps
        rad = math.radians(deg)
        pts.append((cx + r * math.cos(rad), body_cy + r * math.sin(rad)))
    return pts

def point_in_polygon(x, y, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside

def render(size):
    r = size * 0.24
    cx, cy = size / 2, size / 2 + size * 0.06
    poly = flame_polygon(cx, cy, r)
    minx = max(0, int(min(p[0] for p in poly)) - 1)
    maxx = min(size, int(max(p[0] for p in poly)) + 2)
    miny = max(0, int(min(p[1] for p in poly)) - 1)
    maxy = min(size, int(max(p[1] for p in poly)) + 2)

    pixels = [[BG for _ in range(size)] for _ in range(size)]
    for y in range(miny, maxy):
        for x in range(minx, maxx):
            if point_in_polygon(x + 0.5, y + 0.5, poly):
                pixels[y][x] = FG
    return pixels

def write_png(path, pixels):
    height = len(pixels)
    width = len(pixels[0])
    raw = bytearray()
    for row in pixels:
        raw.append(0)  # filter type 0 (none)
        for (r, g, b, a) in row:
            raw += bytes((r, g, b, a))
    compressed = zlib.compress(bytes(raw), 9)

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data +
                struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    with open(path, 'wb') as f:
        f.write(sig)
        f.write(chunk(b'IHDR', ihdr))
        f.write(chunk(b'IDAT', compressed))
        f.write(chunk(b'IEND', b''))

if __name__ == '__main__':
    for size in (180, 192, 512):
        write_png(f'icon-{size}.png', render(size))
        print(f'wrote icon-{size}.png')
