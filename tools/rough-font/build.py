"""Builds the rough "printed" cut of Inter Tight used where SVG filters are too slow (Safari and phones).

    python3 -m venv /tmp/fonts && /tmp/fonts/bin/pip install fonttools brotli skia-pathops
    /tmp/fonts/bin/python tools/rough-font/build.py InterTight[wght].ttf

Source: https://github.com/google/fonts/tree/main/ofl/intertight (SIL Open Font License, see app/fonts/OFL.txt)
"""
import math
import sys
from pathlib import Path

import pathops
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

OUT = Path(__file__).resolve().parents[2] / "app" / "fonts"
CHARS = [*range(0x20, 0x7F), *map(ord, "©–—‘’“”…·")]
# name, weight, point spacing, then (wavelength, strength) of each layer of wobble, in font units (2048 per em)
CUTS = [
    ("text", 640, 40, [(300, 9), (90, 12)]),
    ("title", 740, 22, [(330, 13), (110, 14), (45, 12)]),
]


def grain(ix, iy, seed):
    n = math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453
    return n - math.floor(n)


def noise(x, y, seed):
    ix, iy = math.floor(x), math.floor(y)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    top = grain(ix, iy, seed) * (1 - fx) + grain(ix + 1, iy, seed) * fx
    low = grain(ix, iy + 1, seed) * (1 - fx) + grain(ix + 1, iy + 1, seed) * fx
    return (top * (1 - fy) + low * fy) * 2 - 1


def flatten(path):
    """Every contour as a list of on-curve points."""
    points = []
    for verb, pts in path:
        if verb == pathops.PathVerb.MOVE:
            points = [pts[0]]
        elif verb == pathops.PathVerb.LINE:
            points.append(pts[0])
        elif verb == pathops.PathVerb.QUAD:
            a, (c, b) = points[-1], pts
            for t in (n / 12 for n in range(1, 13)):
                points.append(tuple((1 - t) ** 2 * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k] for k in (0, 1)))
        elif verb == pathops.PathVerb.CLOSE:
            yield points
        else:
            raise ValueError(f"unexpected {verb}")


def resample(points, step):
    ring = points if points[0] == points[-1] else [*points, points[0]]
    out = []
    for a, b in zip(ring, ring[1:]):
        length = math.dist(a, b)
        # keep every corner, add points along long edges
        n = max(1, round(length / step))
        for i in range(n):
            p = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
            if not out or math.dist(out[-1], p) > step * 0.45:
                out.append(p)
    return out


for name, weight, step, layers in CUTS:
    font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": weight})
    options = Options(layout_features=["kern", "mark", "ccmp"], hinting=False, notdef_outline=True)
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=CHARS)
    subsetter.subset(font)
    source = font.getGlyphSet()
    rough = {}
    for index, glyph in enumerate(font.getGlyphOrder()):
        path = pathops.Path()
        source[glyph].draw(path.getPen(glyphSet=source))
        path.simplify(fix_winding=True, keep_starting_points=False)
        pen = TTGlyphPen(None)
        for points in flatten(path):
            ring = resample(points, step)
            if len(ring) < 3:
                continue
            for i, (x, y) in enumerate(ring):
                # one smooth field pushes neighbouring points together, so strokes never cross themselves
                dx = sum(noise(x / w, y / w, index * 7 + w) * s for w, s in layers)
                dy = sum(noise(x / w + 50, y / w + 50, index * 7 + w) * s for w, s in layers)
                (pen.lineTo if i else pen.moveTo)((round(x + dx), round(y + dy)))
            pen.closePath()
        rough[glyph] = pen.glyph()
    for glyph, outline in rough.items():
        font["glyf"][glyph] = outline
        advance, _ = font["hmtx"][glyph]
        outline.recalcBounds(font["glyf"])
        font["hmtx"][glyph] = (advance, getattr(outline, "xMin", 0))
    for record in font["name"].names:
        if record.nameID in (1, 3, 4, 6, 16):
            record.string = f"InkTight{name.title()}"
    font.flavor = "woff2"
    file = OUT / f"ink-tight-{name}.woff2"
    font.save(file)
    print(file.name, file.stat().st_size // 1024, "KB", len(rough), "glyphs")
