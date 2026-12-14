#!/usr/bin/env python3
"""Randomizer icon generator.
Pure Python (no Pillow needed). Renders anti-aliased PNGs from signed-distance
shapes and writes the SVG source plus favicon.ico.
Mark: a selector ring with a pointer and a center dot on a teal-green gradient."""
import math
import os
import struct
import zlib

OUT_DIR = os.path.join("public", "icons")
PUB_DIR = "public"

TOP = (52, 211, 153)
BOTTOM = (15, 118, 110)
WHITE = (255, 255, 255)
SHADOW = (6, 60, 54)

CX, CY = 0.5, 0.56
RING_R, RING_T, DOT_R = 0.245, 0.075, 0.065
TRI = [(0.42, 0.15), (0.58, 0.15), (0.5, 0.335)]
CORNER = 0.22


def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else hi if x > hi else x


def mix(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def cover(d, aa):
    return clamp(0.5 - d / aa)


def sd_rrect(u, v, r):
    qx = abs(u - 0.5) - (0.5 - r)
    qy = abs(v - 0.5) - (0.5 - r)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r


def sd_tri(u, v):
    d = -1e9
    n = len(TRI)
    for i in range(n):
        x1, y1 = TRI[i]
        x2, y2 = TRI[(i + 1) % n]
        ex, ey = x2 - x1, y2 - y1
        ln = math.hypot(ex, ey)
        d = max(d, (u - x1) * (ey / ln) + (v - y1) * (-ex / ln))
    return d


def sd_mark(u, v):
    r = math.hypot(u - CX, v - CY)
    ring = abs(r - RING_R) - RING_T / 2
    dot = r - DOT_R
    return min(ring, dot, sd_tri(u, v))


def pixel(u, v, aa):
    t = clamp((u * 0.55 + v * 0.9) / 1.45)
    col = mix(TOP, BOTTOM, t)
    hl = clamp(1.0 - math.hypot(u - 0.28, v - 0.18) / 0.7)
    col = mix(col, WHITE, 0.16 * hl * hl)
    shadow = clamp(0.5 - sd_mark(u, v - 0.016) / 0.035)
    col = mix(col, SHADOW, 0.30 * shadow)
    disc = cover(math.hypot(u - CX, v - CY) - (RING_R - RING_T / 2), aa)
    col = mix(col, WHITE, 0.14 * disc)
    col = mix(col, WHITE, cover(sd_mark(u, v), aa))
    return col


def png(size, rounded):
    aa = 1.0 / size
    raw = bytearray()
    for py in range(size):
        v = (py + 0.5) / size
        raw.append(0)
        for px in range(size):
            u = (px + 0.5) / size
            r, g, b = pixel(u, v, aa)
            a = cover(sd_rrect(u, v, CORNER), aa) if rounded else 1.0
            raw += bytes((min(255, int(r + 0.5)), min(255, int(g + 0.5)), min(255, int(b + 0.5)), min(255, int(a * 255 + 0.5))))

    def chunk(tag, data):
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")


def ico_from_png(data, size):
    header = struct.pack("<HHH", 0, 1, 1)
    entry = struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), 22)
    return header + entry + data


def svg_source():
    s = 512
    pts = " ".join("%.2f,%.2f" % (x * s, y * s) for x, y in TRI)
    cx, cy = CX * s, CY * s
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">\n'
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs>\n'
        '<rect width="%d" height="%d" rx="%.2f" fill="url(#g)"/>\n'
        '<circle cx="%.2f" cy="%.2f" r="%.2f" fill="#fff" fill-opacity="0.14"/>\n'
        '<circle cx="%.2f" cy="%.2f" r="%.2f" fill="none" stroke="#fff" stroke-width="%.2f"/>\n'
        '<circle cx="%.2f" cy="%.2f" r="%.2f" fill="#fff"/>\n'
        '<polygon points="%s" fill="#fff"/>\n'
        '</svg>\n'
    ) % (s, s, s, s, s, s, CORNER * s,
         cx, cy, (RING_R - RING_T / 2) * s,
         cx, cy, RING_R * s, RING_T * s,
         cx, cy, DOT_R * s, pts)


def write(path, data, mode="wb"):
    with open(path, mode) as fh:
        fh.write(data)
    print("wrote", path)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, True),
        ("icon-512.png", 512, True),
        ("icon-maskable-512.png", 512, False),
        ("apple-touch-icon.png", 180, False),
        ("favicon-32.png", 32, True),
    ]
    made = {}
    for name, size, rounded in jobs:
        made[name] = png(size, rounded)
        write(os.path.join(OUT_DIR, name), made[name])
    write(os.path.join(PUB_DIR, "favicon.ico"), ico_from_png(made["favicon-32.png"], 32))
    svg = svg_source()
    write(os.path.join(OUT_DIR, "icon.svg"), svg, "w")
    write(os.path.join(PUB_DIR, "favicon.svg"), svg, "w")
    print("Icon set complete.")


main()
