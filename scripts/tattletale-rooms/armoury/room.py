"""The armoury: a stone hall at night, with its things in ranks, and where.

Built by ../real/build.py with ROOM=armoury. Coordinates are the game's: the hall
is x 0..9.6, z 0..6.4, in three bays with a stone arch between each and the next.
The door is in the west wall, three narrow windows are in the east wall.
"""

import math
import random

import bpy

from kit import *

W, D, H = 9.6, 6.4, 3.6
BAYS = (3.2, 6.4)
QUARTER = math.pi / 2
DOORWAY = (4.52, 5.78, 2.34)  # z from, z to, how high
SLITS = (1.55, 3.2, 4.85)
SLIT = (1.35, 2.95)  # y from and to
THICK = 0.62  # of the east wall

LM, VTX, MOVE, GLOW = [], [], [], []


def lm(o, weight=1.0):
    o["w"] = weight
    LM.append(o)
    return o


def vx(o):
    VTX.append(o)
    return o


def mv(o, name):
    o.name = name
    o["thing"] = name
    MOVE.append(o)
    return o


def glow(o):
    GLOW.append(o)
    return o


def on(part, o):
    o["part"] = part
    return o


PARTS = ["room", "ceiling", "wall_n", "wall_e", "wall_s", "wall_w", "outside", "outside_e"]
NEAR = ("ceiling", "wall_s")
PLAIN = "iron"
GRID = dict(lo=(0.14, 0.08, 0.14), hi=(9.46, 3.2, 6.26), n=(36, 12, 24))
ENV = dict(at=(4.8, 1.35, 3.3), lo=(0, 0, 0), hi=(W, H, D))
FIRES = ("ember",)
SHEER = ("night", "ember", "wick", "sky", "star", "lead")
SKY = 0.4


def materials():
    material("atlas", tex="atlas_color.png", orm="atlas_orm.png", normal="atlas_normal.png")
    material("cutout", tex="atlas_color.png", rough=0.55)
    material("stone", tex="stone_color.png", orm="stone_orm.png", normal="stone_normal.png")
    material("flags", tex="flags_color.png", orm="flags_orm.png", normal="flags_normal.png")
    material("oak", tex="oak_color.png", orm="oak_orm.png", normal="oak_normal.png")
    # Dressed stone: benches, arches, shafts. The same quarry, and smoother.
    material("ashlar", color=(0.225, 0.2, 0.165), normal="grit_normal.png", rough=0.82, normal_strength=1.0)
    material("iron", color=(0.022, 0.021, 0.02), metal=0.7, rough=0.5)
    material("steel", color=(0.55, 0.56, 0.58), metal=1, rough=0.3)
    material("red", color=(0.27, 0.022, 0.018), rough=0.92)
    material("cream", color=(0.62, 0.52, 0.36), rough=0.92)
    material("blue", color=(0.03, 0.07, 0.24), rough=0.92)
    material("gold", color=(0.62, 0.36, 0.07), rough=0.85)
    material("wax", color=(0.75, 0.62, 0.42), rough=0.6)
    for name, c in (("sky", (0.02, 0.05, 0.16)), ("star", (0.8, 0.9, 1)), ("lead", (0.002, 0.003, 0.004))):
        material(name, color=(0, 0, 0), emit=1, emit_color=c)
    material("night", color=(0, 0, 0), emit=1, emit_color=(0.2, 0.36, 0.9))
    material("ember", color=(0.02, 0.01, 0.01), rough=1, emit=1, emit_color=(1, 0.3, 0.06))
    material("wick", color=(0, 0, 0), emit=1, emit_color=(1, 0.6, 0.26))
    material("cut", color=(0.045, 0.04, 0.036))


T_STONE = 1.7  # one repeat of the wall, in metres: four courses
T_FLAGS = 2.3
T_OAK = 1.5


def block(name, x, y, z, bevel=0.02, **k):
    """One dressed stone, a little out of true at its edges."""
    return box(name, x, y, z, "ashlar", bevel, 1.3, seg=2, **k)


def shell():
    lm(panel("floor", "y", 0, (0, W), (0, D), "flags", 1, tile=T_FLAGS, step=0.8), 1.3)
    c = 0.02
    o = lm(panel("ceiling", "y", H, (c, W - c), (c, D - c), "oak", -1, tile=T_OAK, step=1.6), 0.35)
    on("ceiling", o)
    w = lambda *k, **q: lm(panel(*k, tile=T_STONE, **q), 1.0)
    on("wall_n", w("n", "z", 0, (0, W), (0, H), "stone"))
    on("wall_s", w("s", "z", D, (0, W), (0, H), "stone", face=-1))
    z0, z1, y1 = DOORWAY
    on("wall_w", w("w", "x", 0, (0, D), (0, H), "stone", holes=[(z0, z1, 0, y1)]))
    # The windows: wide on the inside, a hand wide on the outside.
    a, b = SLIT
    half, slit = 0.36, 0.1
    on("wall_e", w("e", "x", W, (0, D), (0, H), "stone", face=-1, holes=[(z - half, z + half, a, b) for z in SLITS]))
    for z in SLITS:
        for s in (-1, 1):
            q = [(W, a, z + s * half), (W + THICK, a, z + s * slit), (W + THICK, b, z + s * slit), (W, b, z + s * half)]
            f = lambda u, v, q=q: tuple(p0 + (p1 - p0) * u for p0, p1 in zip((q[0][0], a + (b - a) * v, q[0][2]), (q[1][0], a + (b - a) * v, q[1][2])))
            o = surface("splay", f, 4, 8, "stone", (0.38, 0.94), face=(-0.3, 0, -s))
            on("wall_e", lm(o, 1.0))
        for y, up in ((a, 1), (b, -1)):
            drop = 0.12 if up > 0 else 0
            f = lambda u, v, y=y, drop=drop, z=z: (W + THICK * u, y + drop * u, z + (half + (slit - half) * u) * (v * 2 - 1))
            on("wall_e", lm(surface("splay", f, 4, 4, "ashlar", (0.4, 0.5), face=(0, up, 0)), 1.0))
        # A dressed frame round it, as if it were cut by hand.
        for s in (-1, 1):
            n = 4
            for i in range(n):
                y = a - 0.02 + (b - a + 0.04) * i / n
                e = z + s * half
                wide = 0.2 if i % 2 else 0.29
                on("wall_e", lm(block("quoin", (W - 0.022, W + 0.01), (y + 0.004, y + (b - a + 0.04) / n - 0.004), tuple(sorted((e, e + s * wide))), 0.008), 0.7))
        on("wall_e", lm(block("lintel", (W - 0.03, W + 0.01), (b + 0.01, b + 0.27), (z - half - 0.3, z + half + 0.3), 0.01), 0.7))
        on("wall_e", lm(block("ledge", (W - 0.07, W + 0.02), (a - 0.11, a), (z - half - 0.06, z + half + 0.06), 0.014), 0.8))
        o = glow(panel("night", "x", W + THICK + 0.02, (z - slit - 0.06, z + slit + 0.06), (a, b), "night", -1, tile=1, step=9))
        on("wall_e", o)
    # A course of bigger stones along the foot of the walls.
    plinth = [(0, 0), (0.07, 0), (0.07, 0.17), (0.055, 0.2), (0.0, 0.235)]
    runs = [
        ("wall_n", [(0, 0), (W, 0)], -1),
        ("wall_e", [(W, 0), (W, D)], -1),
        ("wall_s", [(W, D), (0, D)], -1),
        ("wall_w", [(0, D), (0, DOORWAY[1] + 0.22)], -1),
        ("wall_w", [(0, DOORWAY[0] - 0.22), (0, 0)], -1),
    ]
    for part, pts, side in runs:
        on(part, lm(sweep("plinth", plinth, [(x, 0, z) for x, z in pts], "ashlar", side=side, tile=1.3), 0.7))


SPRING = 1.95
APEX = 3.28


def curve(z):
    """How high the underside of an arch is over z: pointed, in the middle."""
    half = D / 2 - 0.3
    u = min(1, abs(z - D / 2) / half)
    # Two big circles that meet over the middle.
    r = 1.16
    c = r - 1
    return SPRING + (APEX - SPRING) * math.sqrt(max(0, r * r - (u + c) ** 2)) / math.sqrt(r * r - c * c)


def arches():
    n = 26
    for x in BAYS:
        t = 0.17
        zs = [0.3 + (D - 0.6) * i / n for i in range(n + 1)]
        # Its two faces up to the roof, as courses of stone; then the underside.
        for s in (-1, 1):
            f = lambda u, v, s=s: (x + s * t, curve(0.3 + (D - 0.6) * u) * (1 - v) + H * v, 0.3 + (D - 0.6) * u)
            o = surface("arch", f, n, 4, "stone", ((D - 0.6) / T_STONE, 1), face=(s, 0, 0))
            uv = o.data.uv_layers[0].data
            for l in o.data.loops:
                c = o.data.vertices[l.vertex_index].co
                uv[l.index].uv = (-c.y / T_STONE, c.z / T_STONE)
            on("ceiling", lm(o, 0.7))
            for z in (0, D):  # above the capital, back to the wall
                lo, hi = (0, 0.3) if z == 0 else (D - 0.3, D)
                on("ceiling", lm(panel("arch_end", "x", x + s * t, (lo, hi), (SPRING, H), "stone", s, tile=T_STONE, step=0.8), 0.7))
        # Wedge stones, each a little proud of the next.
        rnd2 = random.Random(5)
        m = 23
        for i in range(m):
            za, zb = 0.3 + (D - 0.6) * i / m, 0.3 + (D - 0.6) * (i + 1) / m
            pa, pb = (za, curve(za)), (zb, curve(zb))
            d = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
            nz, ny = -(pb[1] - pa[1]) / d, (pb[0] - pa[0]) / d
            e = 0.03 + rnd2.random() * 0.012
            deep = 0.27 if i != m // 2 else 0.36
            bm = bmesh.new()
            vs = []
            for xx in (x - t - e, x + t + e):
                for (pz, py), k in ((pa, 1), (pb, -1), (pb, -1), (pa, 1)):
                    out = deep if len(vs) % 4 in (2, 3) else 0
                    g = 0.004 * k
                    vs.append(bm.verts.new(B(xx, py + ny * out + (pb[1] - pa[1]) / d * g, pz + nz * out + (pb[0] - pa[0]) / d * g)))
            for q in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
                bm.faces.new([vs[j] for j in q])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.009, segments=1, affect="EDGES")
            bm.normal_update()
            world_uv(bm, 1.3)
            on("ceiling", lm(new_object("voussoir", bm, "ashlar", 40), 0.6))
        # What holds it up: a shaft against either wall, with a foot and a head.
        for z, s, part in ((0, 1, "wall_n"), (D, -1, "wall_s")):
            at = lambda a, b: tuple(sorted((z + s * a, z + s * b)))
            ys = [0.3, 0.72, 1.06, 1.42, SPRING - 0.16]
            for a, b in zip(ys, ys[1:]):
                on(part, lm(block("shaft", (x - 0.15, x + 0.15), (a + 0.003, b - 0.003), at(-0.01, 0.2), 0.012), 0.8))
            on(part, lm(block("shaft", (x - 0.21, x + 0.21), (0, 0.24), at(-0.01, 0.27), 0.02), 0.8))
            on(part, lm(block("shaft", (x - 0.18, x + 0.18), (0.24, 0.3), at(-0.01, 0.235), 0.02), 0.8))
            on(part, lm(block("shaft", (x - 0.19, x + 0.19), (SPRING - 0.16, SPRING - 0.08), at(-0.01, 0.25), 0.02), 0.8))
            on(part, lm(block("shaft", (x - 0.24, x + 0.24), (SPRING - 0.08, SPRING), at(-0.01, 0.32), 0.015), 0.8))


def beams():
    """Oak across every bay, and a rafter down the middle."""
    for a, b in ((0, BAYS[0]), BAYS, (BAYS[1], W)):
        for z in (0.45, 1.5, 2.55, 3.85, 4.9, 5.95):
            on("ceiling", lm(box("beam", (a, b), (H - 0.2, H - 0.005), (z - 0.085, z + 0.085), "oak", 0.014, T_OAK, skip=("+y",)), 0.5))
        on("ceiling", lm(box("beam", ((a + b) / 2 - 0.12, (a + b) / 2 + 0.12), (H - 0.36, H - 0.17), (0, D), "oak", 0.02, T_OAK), 0.5))


def door():
    z0, z1, y1 = DOORWAY
    # Cut stones round it, and an oak door that is shut.
    for s, e in ((-1, z0), (1, z1)):
        n = 6
        for i in range(n):
            y = y1 * i / n
            wide = 0.2 if i % 2 else 0.32
            on("wall_w", lm(block("jamb", (-0.1, 0.05), (y + 0.003, y + y1 / n - 0.003), tuple(sorted((e - s * 0.02, e + s * wide))), 0.012), 0.8))
    m = 7
    for i in range(m):
        a, b = z0 - 0.3 + (z1 - z0 + 0.6) * i / m, z0 - 0.3 + (z1 - z0 + 0.6) * (i + 1) / m
        on("wall_w", lm(block("jamb", (-0.1, 0.055), (y1 - 0.02, y1 + 0.3 + (0.05 if i == m // 2 else 0)), (a + 0.003, b - 0.003), 0.012), 0.8))
    k = (z1 - z0) / 6
    for i in range(6):
        on("wall_w", lm(box("leaf", (-0.1, -0.035), (0.012, y1), (z0 + k * i + 0.002, z0 + k * (i + 1) - 0.002), "oak", 0.006, 1.1, grain=2), 1.0))
    for y in (0.35, 1.1, 1.9):
        on("wall_w", vx(box("strap", (-0.036, -0.022), (y - 0.035, y + 0.035), (z0 + 0.03, z1 - 0.06), "iron", 0.005)))
        for i in range(6):
            on("wall_w", vx(ball("stud", (-0.02, y, z0 + k * (i + 0.5)), 0.017, "iron", 10)))
    ring = [(-0.01 + 0.012 * math.cos(a), 1.0 + 0.075 * math.sin(a) - 0.06, z0 + 0.2 + 0.07 * math.cos(a)) for a in (2 * math.pi * i / 22 for i in range(22))]
    on("wall_w", vx(tube("knocker", ring, 0.009, "iron", 8, closed=True)))
    on("wall_w", vx(ball("stud", (-0.01, 1.015, z0 + 0.2), 0.026, "iron", 12)))


def ball(name, at, r, mat, seg=14):
    return lathe(name, [(max(0.0001, r * math.sin(math.pi * i / 8)), -r * math.cos(math.pi * i / 8)) for i in range(9)], mat, at, seg)


# ------------------------------------------------------------ what things stand on


def stone_bench(x, z, y, feet):
    """A long slab on blocks."""
    n = max(1, round((x[1] - x[0]) / 1.35))
    for i in range(n):
        a = x[0] + (x[1] - x[0]) * i / n
        b = x[0] + (x[1] - x[0]) * (i + 1) / n
        lm(block("bench", (a + (0.002 if i else 0), b), (y - 0.13, y), z, 0.016), 1.25)
    for f in feet:
        lm(block("bench", (f - 0.17, f + 0.17), (0, y - 0.13), (z[0] + 0.06, z[1] - 0.06), 0.02), 0.9)


def table(x, z, y):
    n = 3
    k = (z[1] - z[0]) / n
    for i in range(n):
        lm(box("table", x, (y - 0.05, y), (z[0] + k * i + 0.0015, z[0] + k * (i + 1) - 0.0015), "oak", 0.006, 1.2), 1.25)
    for e in (x[0] + 0.3, x[1] - 0.3):
        lm(box("table", (e - 0.05, e + 0.05), (y - 0.13, y - 0.05), (z[0] + 0.03, z[1] - 0.03), "oak", 0.01, 1.2), 0.7)
        for s, g in ((-1, z[0] + 0.1), (1, z[1] - 0.1)):
            o = box("table", (e - 0.04, e + 0.04), (0, y - 0.12), (g - 0.04, g + 0.04), "oak", 0.01, 1.2)
            lm(o, 0.7)
    lm(box("table", (x[0] + 0.3, x[1] - 0.3), (0.2, 0.3), ((z[0] + z[1]) / 2 - 0.03, (z[0] + z[1]) / 2 + 0.03), "oak", 0.01, 1.2), 0.7)


def board(x, z, y, part, face):
    """A shelf of oak on iron brackets."""
    lm(on(part, box("board", x, (y - 0.045, y), z, "oak", 0.007, 1.2)), 1.25)
    if face == "z":
        for i in range(4):
            e = x[0] + 0.12 + (x[1] - x[0] - 0.24) * i / 3
            on(part, vx(tube("bracket", [(e, y - 0.05, z[1] - 0.05), (e, y - 0.12, z[1] - 0.12), (e, y - 0.3, z[0])], 0.011, "iron", 7)))
    else:
        for i in range(4):
            e = z[0] + 0.12 + (z[1] - z[0] - 0.24) * i / 3
            on(part, vx(tube("bracket", [(x[1] - 0.05, y - 0.05, e), (x[1] - 0.12, y - 0.12, e), (x[0], y - 0.3, e)], 0.011, "iron", 7)))


# ------------------------------------------------------------------- what hangs


def cloth(name, part, plane, fixed, face, mid, top, wide, tall, tail, bands, seed=0):
    """A long hanging cloth with a fork at its foot; bands: material by column."""
    n = len(bands)
    for i, mat in enumerate(bands):
        def f(u, v, i=i):
            g = (i + u) / n
            y = top - tall * v
            fork = tail * (1 - abs(g * 2 - 1)) * v**6
            fold = 0.02 * v * math.sin(g * 9 + seed) + 0.012 * v * math.sin(g * 21 + seed * 2)
            out = fixed + face * (0.05 + fold + 0.02 * v)
            a = mid + (g - 0.5) * wide
            return (a, y + fork, out) if plane == "z" else (out, y + fork, a)
        o = surface(name, f, 8, 26, mat, (1, 1), face=(0, 0, face) if plane == "z" else (face, 0, 0))
        on(part, vx(o))
    e = wide / 2 + 0.07
    p = lambda a: (mid + a, top + 0.005, fixed + face * 0.05) if plane == "z" else (fixed + face * 0.05, top + 0.005, mid + a)
    on(part, vx(tube("rod", [p(-e), p(e)], 0.014, "iron", 9)))
    for s in (-1, 1):
        on(part, vx(ball("stud", p(s * e), 0.026, "iron", 10)))


TORCHES = [
    # where its fire is, which wall, and which way it comes out of it
    ((3.2, 2.2, 0.42), "wall_n", (0, 0, 1)),
    ((6.4, 2.2, 0.42), "wall_n", (0, 0, 1)),
    ((0.3, 2.2, 3.95), "wall_w", (1, 0, 0)),
    ((4.8, 2.2, 6.1), "wall_s", (0, 0, -1)),
]


def torches():
    for (x, y, z), part, d in TORCHES:
        f = lambda out, up: (x - d[0] * out, y + up, z - d[2] * out)
        on(part, vx(tube("torch", [f(0.13, -0.52), f(0.02, -0.1)], lambda t: 0.017 + 0.012 * t, "oak", 9)))
        on(part, vx(tube("torch", [f(0.3, -0.3), f(0.12, -0.34), f(0.06, -0.25)], 0.011, "iron", 7)))
        cup = [(0.03, -0.14), (0.045, -0.12), (0.062, -0.06), (0.07, -0.005), (0.062, -0.005), (0.05, -0.05), (0.0001, -0.055)]
        on(part, vx(lathe("torch", cup, "iron", f(0, 0), 14)))
        for k in range(5):
            a = 2 * math.pi * k / 5
            p = f(0, 0)
            on(part, vx(tube("torch", [(p[0] + math.cos(a) * 0.066, p[1] - 0.06, p[2] + math.sin(a) * 0.066), (p[0] + math.cos(a) * 0.088, p[1] + 0.03, p[2] + math.sin(a) * 0.088), (p[0] + math.cos(a) * 0.07, p[1] + 0.085, p[2] + math.sin(a) * 0.07)], 0.006, "iron", 6)))
        on(part, glow(lathe("ember", [(0.0001, -0.045), (0.05, -0.04), (0.055, -0.01), (0.03, 0.012), (0.0001, 0.018)], "ember", f(0, 0), 12)))


RING = (4.8, 2.5, 3.25, 0.52)  # the wheel of candles: x, y, z, how wide


def wheel():
    x, y, z, r = RING
    at = lambda a, k=1: (x + math.cos(a) * r * k, y, z + math.sin(a) * r * k)
    on("ceiling", vx(tube("wheel", [at(2 * math.pi * i / 40) for i in range(40)], 0.022, "iron", 8, closed=True)))
    for i in range(3):
        a = math.pi * i / 3
        on("ceiling", vx(tube("wheel", [at(a), at(a + math.pi)], 0.014, "iron", 7)))
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.3
        p = at(a)
        on("ceiling", vx(tube("wheel", [p, (x, y + 0.72, z)], 0.006, "iron", 6)))
    on("ceiling", vx(tube("wheel", [(x, y + 0.72, z), (x, H - 0.3, z)], 0.008, "iron", 6)))
    for i in range(8):
        p = at(2 * math.pi * i / 8 + 0.2)
        on("ceiling", vx(lathe("wheel", [(0.0001, 0.02), (0.045, 0.024), (0.05, 0.036), (0.0001, 0.032)], "iron", p, 12)))
        tall = 0.1 + 0.03 * ((i * 5) % 3)
        on("ceiling", vx(lathe("candle", [(0.02, 0.03), (0.019, tall), (0.014, tall + 0.005), (0.0001, tall)], "wax", p, 10)))
        on("ceiling", glow(lathe("wick", [(0.0001, tall + 0.008), (0.007, tall + 0.022), (0.006, tall + 0.036), (0.0001, tall + 0.066)], "wick", p, 8)))


def crossed(mid, y, fixed, plane, face, part, tilt=36):
    """Two halberds crossed on the wall, well out of anybody's reach."""
    for s in (-1, 1):
        a = math.radians(tilt) * s
        L = 0.86
        c, t = math.cos(a), math.sin(a)
        def p(along, side=0.0, out=0.0, s=s):
            u = mid + t * along + c * side * s
            v = y + c * along - t * side * s
            o = fixed + face * (0.05 + out + (0.02 if s > 0 else 0))
            return (u, v, o) if plane == "z" else (o, v, u)
        on(part, vx(tube("halberd", [p(-L), p(L * 0.84)], 0.014, "oak", 8)))
        on(part, vx(tube("halberd", [p(L * 0.8), p(L * 0.96), p(L * 1.24)], lambda k: 0.016 * (1 - k) + 0.001, "steel", 8)))
        blade = [(0.0, 0.7), (0.05, 0.69), (0.17, 0.6), (0.2, 0.74), (0.17, 0.9), (0.05, 0.81), (0.0, 0.8)]
        for side, w in ((1, 1), (-1, 0.55)):
            bm = bmesh.new()
            fr = [bm.verts.new(B(*p(v * L / 0.86, side * u * w, 0.006))) for u, v in blade]
            bk = [bm.verts.new(B(*p(v * L / 0.86, side * u * w, -0.006))) for u, v in blade]
            bm.faces.new(fr)
            bm.faces.new(bk[::-1])
            for i in range(len(fr)):
                j = (i + 1) % len(fr)
                bm.faces.new((fr[i], bk[i], bk[j], fr[j]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.normal_update()
            world_uv(bm, 1)
            on(part, vx(new_object("halberd", bm, "steel", 30)))


def rack(x0, x1, y, part):
    """Spears in a rack on the near wall: only ever seen from inside."""
    for yy in (0.5, 1.5):
        on(part, lm(box("rack", (x0, x1), (yy, yy + 0.08), (D - 0.1, D - 0.01), "oak", 0.01, 1.2), 0.8))
    n = 7
    for i in range(n):
        x = x0 + 0.12 + (x1 - x0 - 0.24) * i / (n - 1)
        on(part, vx(tube("spear", [(x, 0.03, D - 0.17), (x, 2.0, D - 0.12)], 0.013, "oak", 7)))
        on(part, vx(tube("spear", [(x, 1.98, D - 0.12), (x, 2.06, D - 0.12), (x, 2.3, D - 0.115)], lambda t: 0.014 + 0.016 * math.sin(math.pi * min(1, t * 1.6)) * (1 - t) - 0.012 * t, "steel", 8)))


def hangings():
    cloth("hanging", "wall_n", "z", 0, 1, 1.62, 3.12, 0.62, 1.34, 0.2, ["red", "cream", "red"], 1)
    cloth("hanging", "wall_n", "z", 0, 1, 7.98, 3.12, 0.62, 1.34, 0.2, ["blue", "gold", "blue"], 3)
    crossed(4.8, 2.5, 0, "z", 1, "wall_n")
    crossed(2.1, 2.55, 0, "x", 1, "wall_w", 32)
    cloth("hanging", "wall_s", "z", D, -1, 1.6, 2.9, 1.1, 1.7, 0.25, ["red", "gold", "red", "gold", "red"], 2)
    rack(7.0, 9.0, 0, "wall_s")
    cloth("hanging", "wall_e", "x", W, -1, 2.38, 2.85, 0.4, 1.15, 0.16, ["red", "cream"], 4)
    cloth("hanging", "wall_e", "x", W, -1, 4.03, 2.85, 0.4, 1.15, 0.16, ["cream", "blue"], 6)


# ------------------------------------------------- what the rules need to know

BENCH = ((1.45, 5.55), (2.12, 2.6), 0.6)
TABLE = ((1.9, 4.85), (4.28, 4.82), 0.76)
LEDGE = ((0.3, 2.86), (0.0, 0.46), 0.3)
LOW = ((6.75, 9.3), (0.0, 0.44), 0.34)
HIGH = ((6.75, 9.3), (0.0, 0.38), 1.02)
SILL = ((0.0, 0.44), (0.72, 3.5), 0.42)
JUGS = ((0.0, 0.3), (0.72, 3.5), 1.24)

e = 0.02
inside = lambda p, a=e, b=e: (p[0] + a, p[1] - b)
# Level places to stand: name, what sort, x from and to, z from and to, about how
# high, and which way things on it face. rules.py feels for the real height.
LEVELS = [
    ("floor", "floor", (0, W), (0, D), 0.0, None),
    ("bench", "table", inside(BENCH[0]), inside(BENCH[1]), BENCH[2], 0),
    ("table", "table", inside(TABLE[0]), inside(TABLE[1]), TABLE[2], 0),
    ("ledge", "shelf", inside(LEDGE[0]), (0.08, LEDGE[1][1] - e), LEDGE[2], 0),
    ("low", "shelf", inside(LOW[0]), (0.08, LOW[1][1] - e), LOW[2], 0),
    ("high", "shelf", inside(HIGH[0]), (0.03, HIGH[1][1] - e), HIGH[2], 0),
    ("west", "seat", (0.08, SILL[0][1] - e), inside(SILL[1]), SILL[2], QUARTER),
    ("jugs", "shelf", (0.03, JUGS[0][1] - e), inside(JUGS[1]), JUGS[2], QUARTER),
]


def rank(kind, on_, start, step, n, gaps, turn=0.0):
    """A row of one thing, with some of it missing: that is where you go."""
    return [(kind, on_, round(start[0] + step[0] * i, 4), round(start[1] + step[1] * i, 4), turn) for i in range(n) if i not in gaps]


THINGS = [
    *rank("helmet", "bench", (1.74, 2.36), (0.44, 0), 9, (3, 6)),
    *rank("goblet", "table", (2.1, 4.55), (0.255, 0), 11, (4, 8)),
    *rank("shield", "ledge", (0.53, 0.27), (0.42, 0), 6, (2,)),
    *rank("banner", "floor", (3.66, 0.46), (0.455, 0), 6, (3,)),
    *rank("lute", "high", (6.98, 0.21), (0.42, 0), 6, (4,)),
    *rank("lantern", "low", (6.95, 0.26), (0.36, 0), 7, (2, 5)),
    *rank("greaves", "west", (0.25, 0.96), (0, 0.46), 6, (4,), QUARTER),
    *rank("jug", "jugs", (0.16, 0.92), (0, 0.345), 8, (2, 5), QUARTER),
    *rank("barrel", "floor", (9.08, 1.0), (0, 0.74), 7, (3,), -QUARTER),
    *rank("drum", "floor", (6.35, 3.55), (0.5, 0), 5, (2,)),
]
THINGS += rank("drum", "floor", (6.35, 4.75), (0.5, 0), 5, (1,))

# His rounds: one stop for each rank, looking along it, and some that see into the
# corners and just inside the door. 0 is towards +z, a quarter is +x.
PI = math.pi
STOPS = [
    ("door", 1.1, 5.2, (1.2, 2.3, -QUARTER, 0.5)),
    ("helmets-west", 2.3, 3.3, (PI, 2.7, -2.5)),
    ("helmets-east", 4.6, 3.3, (PI, -2.6, 2.6)),
    ("goblets", 3.4, 5.55, (PI, 2.5, -2.5)),
    ("shields", 1.55, 1.35, (PI, 2.6, -2.5)),
    ("banners", 4.8, 1.4, (PI, 2.5, -2.5)),
    ("lutes", 8.0, 1.5, (PI, 2.6, -2.6)),
    ("west", 1.2, 2.9, (-QUARTER, -2.3, -0.8)),
    ("barrels", 8.15, 2.6, (QUARTER, 2.3, 0.7)),
    ("drums", 7.4, 5.65, (PI, 2.4, -2.4, 1.2)),
    ("corner", 5.6, 5.5, (1.5, 2.2, -1.5)),
    ("by-door", 2.4, 5.6, (-QUARTER, -1.1, -2.1)),
]
SPIES = [
    ("door", 1.0, 5.2),
    ("helmets", 3.5, 3.45),
    ("goblets", 3.4, 5.7),
    ("shields", 1.55, 1.5),
    ("banners", 4.8, 1.55),
    ("lutes", 8.0, 1.75),
    ("west", 1.35, 2.3),
    ("barrels", 7.9, 2.7),
    ("drums", 7.4, 5.75),
    ("middle", 5.9, 3.1),
]
DOOR = (0.55, 5.15, QUARTER)
START = (5.75, 4.9)

T = 0.3
wall = lambda i, x, y, z: dict(id=i, x=x, y=y, z=z, isWall=True)
RULES = dict(
    shell=("floor", "ceiling", "n", "s", "w", "e", "splay", "quoin", "lintel", "ledge", "night", "sky", "star", "lead", "arch", "arch_end", "voussoir", "beam", "jamb", "leaf", "strap", "stud", "knocker", "bracket", "hanging", "rod", "torch", "ember", "wheel", "candle", "wick", "halberd", "plinth", "cut"),
    planks=("shaft", "bench", "table", "board", "rack"),
    boxes=[
        dict(id="plinth-north", x=(0, W), y=(0, 0.235), z=(0, 0.07)),
        dict(id="plinth-south", x=(0, W), y=(0, 0.235), z=(D - 0.07, D)),
        dict(id="plinth-east", x=(W - 0.07, W), y=(0, 0.235), z=(0, D)),
        dict(id="plinth-west", x=(0, 0.07), y=(0, 0.235), z=(0, D)),
    ],
    bounds=((0, W), (0, H), (0, D)),
    lights=[(x, y, z, "#ff9a4a", 4.2) for (x, y, z), _, _ in TORCHES] + [(RING[0], RING[1], RING[2], "#ffc07a", 3.2), (8.9, 2.4, 3.2, "#7fa4ff", 1.2)],
    tall=1.5,
)


def furniture():
    stone_bench(BENCH[0], BENCH[1], BENCH[2], (1.8, 3.5, 5.2))
    table(TABLE[0], TABLE[1], TABLE[2])
    for (x, z, y), k in ((LEDGE, 2), (LOW, 2)):
        for i in range(k):
            a, b = x[0] + (x[1] - x[0]) * i / k, x[0] + (x[1] - x[0]) * (i + 1) / k
            lm(block("bench", (a + 0.001, b - 0.001), (0, y), (0.0, z[1]), 0.018), 1.2)
    board(HIGH[0], (0.0, HIGH[1][1]), HIGH[2], "wall_n", "z")
    k = 2
    for i in range(k):
        a, b = SILL[1][0] + (SILL[1][1] - SILL[1][0]) * i / k, SILL[1][0] + (SILL[1][1] - SILL[1][0]) * (i + 1) / k
        lm(block("bench", (0.0, SILL[0][1]), (0, SILL[2]), (a + 0.001, b - 0.001), 0.018), 1.2)
    board((0.0, JUGS[0][1]), JUGS[1], JUGS[2], "wall_w", "x")


def things():
    """Puts them out, for a look in Blender; they are left out of the bake."""
    import os

    import kinds

    if not os.path.exists(os.path.join(WORK, "tex", "kinds_color.png")):
        return
    import things as mine

    mine.use(kinds)
    material("kinds", tex="kinds_color.png", orm="kinds_orm.png", normal="kinds_normal.png")
    heights = {n: y for n, _, _, _, y, _ in LEVELS}
    at = kinds.places()
    shape = {}
    for kind, on_, x, z, turn in THINGS:
        if not os.path.exists(os.path.join(kinds.HERE, kind + ".blend")):
            continue
        if kind not in shape:
            me = kinds.load(kind)
            for l in me.uv_layers[0].data:
                u, v = l.uv
                cx, cy, n = at[kind]
                l.uv = ((cx + u * n) / kinds.COLS, 1 - (cy + (1 - v) * n) / kinds.ROWS)
            me.materials.clear()
            me.materials.append(MATS["kinds"])
            shape[kind] = me
        o = bpy.data.objects.new(kind, shape[kind])
        bpy.context.scene.collection.objects.link(o)
        o.location = B(x, heights[on_], z)
        o.rotation_euler = (0, 0, turn)
        mv(o, kind)


# -------------------------------------------------------------------- the cut


def cut_faces():
    """What you see where the hall has been cut: walls and floor as thick slabs."""
    e = 0.004

    def slab(part, x, y, z):
        on(part, glow(box("cut", x, y, z, "cut", 0)))

    slab("wall_n", (-T, W + THICK), (0, H), (-T, -e))
    slab("wall_s", (-T, W + THICK), (0, H), (D + e, D + T))
    slab("ceiling", (-T, W + THICK), (H + 0.006, H + 0.07), (-T, D + T))
    z0, z1, y1 = DOORWAY
    slab("wall_w", (-T, -e), (0, H), (0, z0 - 0.02))
    slab("wall_w", (-T, -e), (0, H), (z1 + 0.02, D))
    slab("wall_w", (-T, -e), (y1 + 0.02, H), (z0 - 0.02, z1 + 0.02))
    slab("wall_w", (-T, -0.11), (0, y1 + 0.02), (z0 - 0.02, z1 + 0.02))
    X = (W + e, W + THICK)
    a, b = SLIT
    half = 0.365
    ends = [0] + [v for z in SLITS for v in (z - half, z + half)] + [D]
    for i in range(0, len(ends), 2):
        slab("wall_e", X, (0, H), (ends[i], ends[i + 1]))
    for z in SLITS:
        slab("wall_e", X, (0, a - 0.005), (z - half, z + half))
        slab("wall_e", X, (b + 0.005, H), (z - half, z + half))
    slab("room", (-T, W + THICK), (-0.28, -e), (-T, D + T))


def skies():
    """The night itself in each window, for whoever looks down from outside: from
    there you would only see the thickness of the wall. Not in the light."""
    a, b = SLIT
    half, X = 0.36, W + 0.05
    rnd = random.Random(8)

    def put(o):
        glow(o)["sheer"] = True
        on("outside_e", o)

    def flat(name, mat, pts, x):
        bm = bmesh.new()
        bm.faces.new([bm.verts.new(B(x, y, z)) for y, z in pts])
        put(new_object(name, bm, mat))

    disc = lambda y, z, r, n: [(y + r * math.cos(math.tau * i / n), z + r * math.sin(math.tau * i / n)) for i in range(n)]
    for i, z in enumerate(SLITS):
        flat("sky", "sky", [(a, z - half), (b, z - half), (b, z + half), (a, z + half)], X)
        for k in range(9):
            y = a + 0.25 + (b - a - 0.35) * (k + rnd.random() * 0.8) / 9
            flat("star", "star", disc(y, z + (rnd.random() - 0.5) * 1.2 * half, 0.007 + 0.008 * rnd.random() ** 2, 5), X - 0.004)
        if i == 1:
            flat("star", "star", disc(b - 0.5, z - 0.08, 0.13, 28), X - 0.006)
        bar = lambda y, zz: put(box("lead", (X - 0.03, X - 0.012), y, zz, "lead", 0))
        bar((a, b), (z - 0.012, z + 0.012))
        for k in range(1, 4):
            y = a + (b - a) * k / 4
            bar((y - 0.01, y + 0.01), (z - half, z + half))


# -------------------------------------------------------------------- light

EMIT = {"night": 1.6, "ember": 26, "wick": 30}
WARM = (1.0, 0.57, 0.27)
TORCH = 84
MOON = (1, 0.58, -0.16)


def lights():
    def lamp(name, kind, at, energy, color, size=0.03, group="room"):
        d = bpy.data.lights.new(name, kind)
        d.energy = energy
        d.color = color
        if kind == "POINT":
            d.shadow_soft_size = size
        o = bpy.data.objects.new(name, d)
        o.location = B(*at)
        o["group"] = group
        bpy.context.scene.collection.objects.link(o)
        return o

    for i, ((x, y, z), _, d) in enumerate(TORCHES):
        lamp(f"torch{i}", "POINT", (x + d[0] * 0.03, y + 0.14, z + d[2] * 0.03), TORCH, WARM, 0.07, "fire")
    lamp("wheel", "POINT", (RING[0], RING[1] + 0.1, RING[2]), 20, (1.0, 0.75, 0.52), 0.3)
    for z in SLITS:
        sky = lamp("sky", "AREA", (W + THICK - 0.04, (SLIT[0] + SLIT[1]) / 2, z), 22, (0.36, 0.56, 1.0))
        sky.data.shape = "RECTANGLE"
        sky.data.size, sky.data.size_y = 0.2, 1.5
        sky.rotation_euler = B(-1, -0.12, 0).to_track_quat("-Z", "Y").to_euler()
        sky.visible_camera = sky.visible_glossy = False
    s = bpy.data.lights.new("moon", "SUN")
    s.energy = 13
    s.angle = math.radians(1.2)
    s.color = (0.42, 0.62, 1.0)
    o = bpy.data.objects.new("moon", s)
    o.rotation_euler = B(-MOON[0], -MOON[1], -MOON[2]).to_track_quat("-Z", "Y").to_euler()
    o["group"] = "room"
    bpy.context.scene.collection.objects.link(o)
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.12, 0.2, 0.42, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = SKY
    for name, v in EMIT.items():
        MATS[name].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v


CAMERAS = {
    "outside": ((4.9, 9.2, 15.4), (4.85, 0.95, 2.75), 31),
    "door": ((0.75, 1.5, 5.5), (5.2, 0.85, 2.0), 62),
    "helmets": ((3.3, 1.25, 4.0), (3.6, 0.7, 2.3), 55),
    "east": ((6.2, 1.5, 5.6), (8.9, 0.9, 1.4), 62),
}


def build():
    materials()
    shell()
    arches()
    beams()
    door()
    furniture()
    hangings()
    torches()
    wheel()
    cut_faces()
    skies()
    things()
    lights()
    for o in VTX:
        finer(o, 0.17)
    for o in GLOW:
        o.visible_shadow = o.name.split(".")[0] not in SHEER
        if o.get("sheer"):
            o.visible_shadow = o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_transmission = False
    for o in LM + VTX + GLOW:
        bake_transform(o)
    for o in LM + VTX + GLOW:
        ids = [PARTS.index(o.get("part", "room"))] * len(o.data.polygons)
        a = o.data.attributes.new("part", "INT", "FACE")
        a.data.foreach_set("value", ids)
