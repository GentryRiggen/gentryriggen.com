"""Gran's living room at night: everything that is in it, and where.

Called by build.py. Coordinates are the game's: the room is x 0..6, z 0..5, the
hall is x -3..0, the doorway is in x = 0 from z 2 to 3.1.
"""

import math
import random

import bpy

from kit import *

H = 2.7
DADO = 0.96

# What each object becomes: lit by a lightmap, lit per vertex, or free to move.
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


# The pieces that can be taken away to look in from outside. Everything else is
# "room". A wall takes its mouldings and whatever hangs on it along.
PARTS = ["room", "ceiling", "wall_n", "wall_e", "wall_s", "wall_w", "hall_n", "hall_s", "hall_w", "outside"]
HUNG = ("fancy_picture", "hanging_picture", "ornate_mirror", "plate", "arm", "cup", "shade_wall", "pole", "curtain", "tie", "ring", "rod_end", "bracket", "arch", "tile", "rosette", "night")


def part_at(x, y, z):
    """Which wall a point belongs to."""
    if x < -0.2:
        return "hall_w" if x < -2.8 else "hall_n" if z < 2.5 else "hall_s"
    if z > 4.84:
        return "wall_s"
    if x > 5.72:
        return "wall_e"
    if x < 0.17 and z > 0.02:
        return "wall_w"
    return "wall_n"


def mark_parts():
    """Writes each face's part on it, so that joined meshes can be taken apart again."""
    for o in LM + VTX + GLOW:
        name = o.name.split(".")[0]
        me = o.data
        c = [0.0] * (len(me.polygons) * 3)
        me.polygons.foreach_get("center", c)
        spots = [(c[i], c[i + 2], -c[i + 1]) for i in range(0, len(c), 3)]
        if name.startswith("ceiling") or name.startswith("lantern_chandelier"):
            ids = ["ceiling"] * len(spots)
        elif "part" in o:
            ids = [o["part"]] * len(spots)
        elif o.get("shell"):
            ids = [part_at(*p) for p in spots]
        elif name.startswith(HUNG):
            n = max(1, len(spots))
            ids = [part_at(*(sum(p[k] for p in spots) / n for k in range(3)))] * len(spots)
        else:
            ids = ["room"] * len(spots)
        a = me.attributes.new("part", "INT", "FACE")
        a.data.foreach_set("value", [PARTS.index(i) for i in ids])


def cut_faces():
    """What you see where the house has been cut: walls and floor as thick slabs."""
    e = 0.003
    t = 0.16
    door = (2.0, 3.1, 2.1)
    win = (1.72, 3.42, 0.72, 2.3)

    def slab(part, x, y, z):
        o = glow(box("cut", x, y, z, "cut", 0))
        o["part"] = part

    slab("wall_n", (-t, 6 + t), (0, H), (-t, -e))
    slab("wall_n", (2.2 + e, 4.0 - e), (H - 0.01, H), (-t, 0.36 - e))
    slab("ceiling", (-3 - t, 6 + t), (H + 0.004, H + 0.05), (-t, 5 + t))  # no light over the top
    slab("hall_n", (-3 - t, -t), (0, H), (-t, -e))
    slab("wall_s", (-t, 6 + t), (0, H), (5 + e, 5 + t))
    slab("hall_s", (-3 - t, -t), (0, H), (5 + e, 5 + t))
    slab("hall_w", (-3 - t, -3 - e), (0, H), (0, 5))
    X = (6 + e, 6 + t)
    slab("wall_e", X, (0, H), (0, win[0] - 0.02))
    slab("wall_e", X, (0, H), (win[1] + 0.02, 5))
    slab("wall_e", X, (0, win[2] - 0.036), (win[0] - 0.02, win[1] + 0.02))
    slab("wall_e", X, (win[3] + 0.02, H), (win[0] - 0.02, win[1] + 0.02))
    X = (-t + e, -e)
    slab("wall_w", X, (0, H), (0, door[0] - 0.02))
    slab("wall_w", X, (0, H), (door[1] + 0.02, 5))
    slab("wall_w", X, (door[2] + 0.02, H), (door[0] - 0.02, door[1] + 0.02))
    slab("room", (-3 - t, 6 + t), (-0.2, -e), (-t, 5 + t))
    # From outside the garden is not there; the night is in the glass instead.
    o = glow(panel("pane", "x", 6.166, (win[0], win[1]), (win[2], win[3]), "pane", -1, tile=1, step=9))
    o["part"] = "outside"


def materials():
    material("atlas", tex="atlas_color.png", orm="atlas_orm.png", normal="atlas_normal.png")
    material("cutout", tex="cutout_color.png", rough=0.55, alpha=True)
    material("floor", tex="floor_color.png", orm="floor_orm.png", normal="floor_normal.png")
    material("walnut", tex="walnut_color.png", orm="walnut_orm.png", normal="walnut_normal.png", normal_strength=0.6)
    material("paper", tex="wallpaper_color.png", normal="plaster_normal.png", rough=0.72)
    material("paint", color=(0.205, 0.225, 0.155), rough=0.42)
    material("plaster", color=(0.62, 0.56, 0.45), normal="plaster_normal.png", rough=0.9)
    material("brick", tex="brick_color.png", orm="brick_orm.png", normal="brick_normal.png")
    material("rug", tex="rug_color.png", rough=0.95)
    material("velvet", color=(0.25, 0.035, 0.028), normal="velvet_normal.png", rough=0.75)
    material("linen", color=(0.72, 0.62, 0.46), normal="linen_normal.png", rough=0.9)
    material("books", tex="books_color.png", rough=0.62)
    material("brass", color=(0.78, 0.53, 0.23), metal=1, rough=0.28)
    material("iron", color=(0.018, 0.017, 0.016), metal=0.6, rough=0.48)
    material("tile", color=(0.016, 0.085, 0.062), rough=0.09)
    material("slate", color=(0.045, 0.045, 0.048), rough=0.3)
    material("granny", tex="granny_color.png", normal="granny_normal.png", rough=0.95)
    material("log", color=(0.055, 0.032, 0.02), rough=0.9)
    # Things that shine. What the camera sees of them; the light itself is below.
    material("shade", color=(0.7, 0.55, 0.36), rough=0.9, emit=1, emit_color=(1.0, 0.52, 0.2))
    material("globe", tex="atlas_color.png", rough=0.25, emit=1)
    material("ember", color=(0.02, 0.01, 0.01), rough=1, emit=1, emit_color=(1, 0.22, 0.03))
    material("flame", color=(0, 0, 0), emit=1, emit_color=(1, 0.5, 0.15))
    material("night", tex="garden_color.png", rough=1, emit=1)
    material("fairy", color=(0, 0, 0), emit=1, emit_color=(1, 0.6, 0.26))
    material("cut", color=(0.02, 0.018, 0.016))
    material("pane", color=(0.02, 0.03, 0.06))
    material("bulb", color=(0, 0, 0), emit=1, emit_color=(1, 0.62, 0.3))


SKIRT = [(0, 0), (0.022, 0), (0.022, 0.11), (0.018, 0.125), (0.018, 0.135), (0.01, 0.15), (0.006, 0.165), (0, 0.168)]
RAIL = [(0, -0.035), (0.012, -0.032), (0.014, -0.012), (0.03, -0.006), (0.036, 0.006), (0.034, 0.018), (0.02, 0.024), (0, 0.026)]
PICTURE = [(0, -0.02), (0.012, -0.018), (0.018, -0.004), (0.026, 0.006), (0.022, 0.018), (0.008, 0.02), (0, 0.016)]
CORNICE = [(0, -0.16), (0.012, -0.155), (0.016, -0.13), (0.03, -0.12), (0.045, -0.085), (0.075, -0.05), (0.112, -0.034), (0.118, -0.018), (0.14, -0.012), (0.145, 0)]
CASING = [(0, 0), (0, 0.02), (0.012, 0.026), (0.03, 0.022), (0.07, 0.022), (0.085, 0.03), (0.1, 0.03), (0.105, 0)]
PANEL = [(0, 0.018), (0.01, 0.016), (0.022, 0.004), (0.03, 0.0)]


def wainscot(plane, fixed, a, face, n=None):
    """Framed panels between skirting and dado rail."""
    u0, u1 = a
    L = u1 - u0
    if L < 0.25:
        return
    n = n or max(1, round(L / 0.62))
    st = 0.075
    d = 0.018
    w = (L - st) / n
    lo, hi = 0.15, DADO - 0.03

    def board(ua, ub, ya, yb, grain):
        f = sorted((fixed, fixed + face * d))
        back = {("x", 1): "-x", ("x", -1): "+x", ("z", 1): "-z", ("z", -1): "+z"}[(plane, face)]
        if plane == "x":
            return lm(box("rail", f, (ya, yb), (ua, ub), "paint", 0.0025, 1.0, grain, 1, skip=(back,)), 0.8)
        return lm(box("rail", (ua, ub), (ya, yb), f, "paint", 0.0025, 1.0, grain, 1, skip=(back,)), 0.8)

    board(u0, u1, lo, lo + 0.09, None)
    board(u0, u1, hi - 0.075, hi, None)
    for i in range(n + 1):
        board(u0 + i * w, u0 + i * w + st, lo + 0.09, hi - 0.075, 2)
    for i in range(n):
        p = (u0 + i * w + st, u0 + (i + 1) * w)
        q = (lo + 0.09, hi - 0.075)
        lm(frame("bead", plane, fixed, p, q, PANEL, "paint", face), 0.8)
        # A raised field in the middle of each panel.
        e = 0.05
        if p[1] - p[0] > 0.2:
            lm(frame("field", plane, fixed, (p[0] + e, p[1] - e), (q[0] + e, q[1] - e), [(0, 0.0), (0.03, 0.009)], "paint", face), 0.8)
            lm(panel("fieldc", plane, fixed + face * 0.009, (p[0] + e + 0.03, p[1] - e - 0.03), (q[0] + e + 0.03, q[1] - e - 0.03), "paint", face, step=9), 0.8)


def shell():
    door = (2.0, 3.1, 0, 2.1)
    win = (1.72, 3.42, 0.72, 2.3)
    # Floor runs through the doorway into the hall.
    lm(panel("floor", "y", 0, (-3, 6), (0, 5), "floor", 1, tile=2.03, step=1.0), 1.25)
    # It stops at the cornice: what is hidden above that is black, and would bleed.
    c = 0.141
    lm(panel("ceiling", "y", H, (c, 6 - c), (c, 5 - c), "plaster", -1, tile=1.5, step=1.5, holes=[(2.2 - c, 4.0 + c, 0, 0.36 + c)]), 0.45)
    lm(panel("ceiling_h", "y", H, (-3, -0.16), (0, 5), "plaster", -1, tile=1.5, step=1.5), 0.3)
    P = 0.74  # one repeat of the paper, in metres
    w = lambda *k, **q: lm(panel(*k, tile=P, **q), 0.9)
    BR = (2.2, 4.0, 0.36)  # chimney breast: x0, x1, depth
    top = (0, H)
    w("n1", "z", 0, (0, BR[0]), top, "paper")
    w("n2", "z", 0, (BR[1], 6), top, "paper")
    w("breast", "z", BR[2], (BR[0], BR[1]), top, "paper", holes=[(2.62, 3.58, 0, 0.99)])
    w("cheek1", "x", BR[0], (0, BR[2]), top, "paper", face=-1)
    w("cheek2", "x", BR[1], (0, BR[2]), top, "paper", face=1)
    w("w", "x", 0, (0, 5), top, "paper", holes=[door])
    w("e", "x", 6, (0, 5), top, "paper", face=-1, holes=[win])
    w("s", "z", 5, (0, 6), top, "paper", face=-1)
    h = lambda *k, **q: lm(panel(*k, tile=P, **q), 0.4)
    h("hw", "x", -3, (0, 5), top, "paper")
    h("he", "x", -0.16, (0, 5), top, "paper", face=-1, holes=[door])
    h("hn", "z", 0, (-3, -0.16), top, "paper")
    h("hs", "z", 5, (-3, -0.16), top, "paper", face=-1)
    # Mouldings round the living room, turning in and out at the chimney.
    nw = [(0, 0), (BR[0], 0), (BR[0], BR[2]), (BR[1], BR[2]), (BR[1], 0), (6, 0), (6, 5), (0, 5)]
    at = lambda y, pts: [(x, y, z) for x, z in pts]
    lm(sweep("cornice", CORNICE, at(H, nw), "plaster", closed=True, side=-1), 0.85)
    lm(sweep("picture_rail", PICTURE, at(2.28, [(6, 1.6), (6, 0), (BR[1], 0), (BR[1], BR[2]), (BR[0], BR[2]), (BR[0], 0), (0, 0), (0, 5), (6, 5), (6, 3.54)]), "paint"), 0.6)
    runs = [
        [(0, 1.89), (0, 0), (BR[0], 0), (BR[0], BR[2]), (2.34, BR[2])],
        [(3.86, BR[2]), (BR[1], BR[2]), (BR[1], 0), (6, 0), (6, 5), (0, 5), (0, 3.21)],
    ]
    for r in runs:
        lm(sweep("skirting", SKIRT, at(0, r), "paint", side=-1), 0.8)
    # The dado rail stops at the window's casing, and behind the bookcases.
    for r in ([(0, 1.89), (0, 0), (1.1, 0)], [(5.16, 0), (6, 0), (6, 1.6)], [(6, 3.54), (6, 5), (0, 5), (0, 3.21)]):
        lm(sweep("dado", RAIL, at(DADO, r), "paint", side=-1), 0.8)
    for pl, fx, a, f in (
        ("z", 0, (0, BR[0]), 1),
        ("z", 0, (BR[1], 6), 1),
        ("x", 0, (0, 1.89), 1),
        ("x", 0, (3.21, 5), 1),
        ("x", 6, (0, 1.6), -1),
        ("x", 6, (3.54, 5), -1),
        ("z", 5, (0, 6), -1),
    ):
        wainscot(pl, fx, a, f)
    lm(panel("underwin", "x", 5.995, (1.6, 3.54), (0.15, 0.62), "paint", -1), 0.6)
    lm(sweep("skirting_h", SKIRT, at(0, [(-3, 0), (-3, 5)]), "paint", side=1), 0.5)
    wainscot("x", -3, (0, 5), 1, 7)
    lm(sweep("dado_h", RAIL, at(DADO, [(-3, 0), (-3, 5)]), "paint", side=1), 0.5)
    lm(sweep("cornice_h", CORNICE, at(H, [(-3, 0), (-3, 5)]), "plaster", side=1), 0.4)

    # The doorway: a lining with a stop, and a casing on both sides.
    z0, z1, _, y1 = door
    lm(box("jamb", (-0.165, 0.005), (0, y1), (z0 - 0.02, z0 + 0.012), "paint", 0.003))
    lm(box("jamb", (-0.165, 0.005), (0, y1), (z1 - 0.012, z1 + 0.02), "paint", 0.003))
    lm(box("head", (-0.165, 0.005), (y1 - 0.012, y1 + 0.02), (z0, z1), "paint", 0.003))
    for side, fx in ((1, 0.0), (-1, -0.16)):
        k = 0.1
        for a in ((z0 - k - 0.01, z0 - 0.005), (z1 + 0.005, z1 + k + 0.01)):
            f = sorted((fx, fx + side * 0.026))
            lm(box("casing", f, (0, y1 + 0.02), a, "paint", 0.007, seg=3))
            f2 = sorted((fx, fx + side * 0.036))
            c = (a[0], a[0] + 0.022) if a[0] < z0 else (a[1] - 0.022, a[1])
            lm(box("casing_b", f2, (0, y1 + 0.02), c, "paint", 0.008, seg=3))
        f = sorted((fx, fx + side * 0.032))
        lm(box("casing_t", f, (y1 + 0.02, y1 + 0.15), (z0 - k - 0.02, z1 + k + 0.02), "paint", 0.006))
        f = sorted((fx, fx + side * 0.06))
        lm(box("casing_cap", f, (y1 + 0.15, y1 + 0.175), (z0 - k - 0.045, z1 + k + 0.045), "paint", 0.008, seg=3))
    window(win)
    fireplace(BR)


def window(win):
    z0, z1, y0, y1 = win
    x = 6.0
    d = 0.17
    lm(box("reveal", (x, x + d), (y0 - 0.02, y1), (z0 - 0.02, z0), "paint", 0))
    lm(box("reveal", (x, x + d), (y0 - 0.02, y1), (z1, z1 + 0.02), "paint", 0))
    lm(box("reveal", (x, x + d), (y1, y1 + 0.02), (z0, z1), "paint", 0))
    lm(box("sill", (x - 0.085, x + d), (y0 - 0.035, y0), (z0 - 0.07, z1 + 0.07), "paint", 0.01, seg=3), 1.2)
    lm(box("apron", (x - 0.03, x), (y0 - 0.11, y0 - 0.035), (z0 - 0.04, z1 + 0.04), "paint", 0.006))
    for a in ((z0 - 0.1, z0), (z1, z1 + 0.1)):
        lm(box("wcase", (x - 0.026, x), (y0, y1), a, "paint", 0.007, seg=3))
    lm(box("wcase_t", (x - 0.032, x), (y1, y1 + 0.12), (z0 - 0.11, z1 + 0.11), "paint", 0.006))
    # Two sashes side by side, each of six panes.
    mid = (z0 + z1) / 2
    gx = (x + 0.095, x + 0.135)
    for a, b in ((z0, mid), (mid, z1)):
        s = 0.045
        lm(box("stile", gx, (y0, y1), (a, a + s), "paint", 0.004), 0.7)
        lm(box("stile", gx, (y0, y1), (b - s, b), "paint", 0.004), 0.7)
        lm(box("rail", gx, (y0, y0 + 0.07), (a + s, b - s), "paint", 0.004), 0.7)
        lm(box("rail", gx, (y1 - s, y1), (a + s, b - s), "paint", 0.004), 0.7)
        m = (a + b) / 2
        lm(box("bar", (gx[0] + 0.006, gx[1] - 0.006), (y0 + 0.07, y1 - s), (m - 0.011, m + 0.011), "paint", 0.004), 0.7)
        for k in (1, 2):
            yy = y0 + 0.07 + (y1 - s - y0 - 0.07) * k / 3
            lm(box("bar", (gx[0] + 0.006, gx[1] - 0.006), (yy - 0.011, yy + 0.011), (a + s, b - s), "paint", 0.004), 0.7)
    o = glow(panel("night", "x", x + 1.6, (z0 - 2.2, z1 + 2.2), (-0.9, 4.1), "night", -1, tile=1, step=9))
    uv = o.data.uv_layers[0].data
    for l in o.data.loops:
        c = o.data.vertices[l.vertex_index].co
        uv[l.index].uv = ((-c.y - (z0 - 2.2)) / (z1 - z0 + 4.4), (c.z + 0.9) / 5.0)
    # Heavy curtains on a brass pole, held back at the waist.
    rail_y = 2.47
    vx(tube("pole", [(5.86, rail_y, z0 - 0.5), (5.86, rail_y, z1 + 0.5)], 0.014, "brass", 12))
    for zz in (z0 - 0.5, z1 + 0.5):
        s = -1 if zz < 2 else 1
        vx(ball("rod_end", (5.86, rail_y, zz + s * 0.03), 0.032, "brass"))
    for zz in (z0 - 0.42, z1 + 0.42):
        vx(box("bracket", (5.86, 6), (rail_y - 0.008, rail_y + 0.008), (zz - 0.008, zz + 0.008), "brass", 0.002))
    for s, za, zb in ((1, z0 - 0.44, z0 + 0.3), (-1, z1 + 0.44, z1 - 0.3)):
        def drape(u, v, s=s, za=za, zb=zb):
            # u across, v from the hem to the top.
            y = 0.012 + v * (rail_y - 0.035)
            tie = 1.05
            t = (y - tie) / (rail_y - tie) if y > tie else (tie - y) / tie
            open_ = t ** 0.75 if y > tie else t ** 0.8 * 0.5
            inner = za + (zb - za) * (0.27 + 0.73 * open_)
            k = u + 0.035 * math.sin(u * 9 + v * 3)
            z = za + (inner - za) * k
            amp = 0.05 * (0.55 + 0.45 * open_) * (0.8 + 0.2 * math.sin(u * 23))
            ph = u * math.pi * 2 * 6.5 + math.sin(v * 2.2 + u * 5) * 0.55
            f = math.sin(ph) + 0.28 * math.sin(ph * 2 + 1.3)
            bulge = 0.05 * math.exp(-((y - tie - 0.16) / 0.13) ** 2)
            x = 5.865 - amp * f - bulge * (1 - u * 0.4)
            return (x, y, z)
        vx(surface("curtain", drape, 76, 44, "velvet", (3.2, 9.0), face=(-1, 0, 0)))
        zt = za + (zb - za) * 0.16
        rz = abs(zb - za) * 0.15
        ring = [(5.865 + 0.085 * math.cos(a), 1.05 + 0.015 * math.sin(a), zt + rz * math.sin(a)) for a in (2 * math.pi * i / 28 for i in range(28))]
        vx(tube("tie", ring, 0.013, "brass", 8, closed=True))
        for i in range(9):
            zz = za + (zb - za) * (i + 0.5) / 9
            r = [(5.86 + 0.021 * math.cos(a), rail_y - 0.008 + 0.021 * math.sin(a), zz) for a in (2 * math.pi * k / 12 for k in range(12))]
            vx(tube("ring", r, 0.0025, "brass", 5, closed=True))


def ball(name, c, r, mat, seg=14):
    n = 8
    pts = [(max(1e-4, r * math.sin(math.pi * i / n)), r - r * math.cos(math.pi * i / n)) for i in range(n + 1)]
    return lathe(name, pts, mat, (c[0], c[1] - r, c[2]), seg)


def fireplace(BR):
    x0, x1, d = BR
    cx = 3.1
    # Firebox: splayed brick cheeks, sooty at the back.
    iw, ih, dp = 0.29, 0.62, 0.33
    zf = d + 0.012
    zb = d - dp

    def quad(a, b, c, e, mat, tile):
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        pts = [a, b, c, e]
        f = bm.faces.new([bm.verts.new(B(*p)) for p in pts])
        w, hh = math.dist(a, b), math.dist(b, c)
        for l, k in zip(f.loops, [(0, 0), (w, 0), (w, hh), (0, hh)]):
            l[uv].uv = (k[0] / tile, k[1] / tile)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=5, use_grid_fill=True)
        bm.normal_update()
        mid = B(cx, 0.3, d)
        if next(iter(bm.faces)).normal.dot(mid - B(*a)) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        return lm(new_object("firebox", bm, mat), 1.0)

    bw = 0.2
    quad((cx - bw, 0.04, zb), (cx + bw, 0.04, zb), (cx + bw, 0.8, zb), (cx - bw, 0.8, zb), "brick", 0.9)
    quad((cx - iw, 0.04, zf), (cx - bw, 0.04, zb), (cx - bw, 0.8, zb), (cx - iw, 0.8, zf), "brick", 0.9)
    quad((cx + iw, 0.04, zf), (cx + bw, 0.04, zb), (cx + bw, 0.8, zb), (cx + iw, 0.8, zf), "brick", 0.9)
    quad((cx - iw, 0.8, zf), (cx + iw, 0.8, zf), (cx + bw, 0.8, zb), (cx - bw, 0.8, zb), "brick", 0.9)
    quad((cx - iw, 0.041, zf), (cx + iw, 0.041, zf), (cx + bw, 0.041, zb), (cx - bw, 0.041, zb), "brick", 0.9)
    # Cast-iron arch.
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")
    n = 20
    inner, outer = [], []
    arch = [(-iw, 0.04)] + [(-iw * math.cos(math.pi * i / n), 0.40 + 0.22 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(iw, 0.04)]
    ow, oh = 0.33, 0.8
    for px, py in arch:
        t = max(abs(px) / ow, (py - 0.04) / (oh - 0.04))
        ox, oy = px / abs(px) * ow if abs(px) / ow >= (py - 0.04) / (oh - 0.04) and abs(px) > 1e-6 else px / max(t, 1e-3) , py
        k = min(ow / max(abs(px), 1e-6), (oh - 0.04) / max(py - 0.04, 1e-6))
        outer.append((px * k, 0.04 + (py - 0.04) * k) if py > 0.05 else (math.copysign(ow, px), 0.04))
        inner.append((px, py))
    layers = [[(p, z) for p in ring] for ring, z in ((outer, d - 0.03), (outer, zf + 0.012), (inner, zf + 0.03), (inner, zf - 0.03))]
    mids = [((a[0] * 0.85 + b[0] * 0.15, a[1] * 0.85 + b[1] * 0.15), zf + 0.012) for a, b in zip(inner, outer)]
    layers.insert(2, mids)
    V = [[bm.verts.new(B(cx + p[0], p[1], z)) for p, z in L] for L in layers]
    for A, C in zip(V, V[1:]):
        for i in range(len(A) - 1):
            bm.faces.new((A[i], A[i + 1], C[i + 1], C[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.dot(B(0, 0, 1)) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    vx(new_object("arch", bm, "iron", 35))
    # Glazed tiles down both sides and across the top.
    ts = 0.118
    for s in (-1, 1):
        for i in range(8):
            a = cx + s * (0.335 + ts / 2 + 0.002)
            vx(box("tile", (a - ts / 2, a + ts / 2), (0.045 + i * (ts + 0.003), 0.045 + i * (ts + 0.003) + ts), (d - 0.004, d + 0.011 + rnd.uniform(-0.0008, 0.0008)), "tile", 0.004, 0.2, seg=3, skip=("-z",)))
    for i in range(5):
        a = cx - 0.335 + (i + 0.5) * 0.134
        vx(box("tile", (a - 0.0655, a + 0.0655), (0.805, 0.989), (d - 0.004, d + 0.011 + rnd.uniform(-0.0008, 0.0008)), "tile", 0.004, 0.2, seg=3, skip=("-z",)))
    # Timber surround.
    pz = d + 0.075
    for s in (-1, 1):
        a, b = sorted((cx + s * 0.455, cx + s * 0.63))
        lm(box("plinth", (a - 0.012, b + 0.012), (0.03, 0.2), (d, pz + 0.018), "walnut", 0.006, 1, skip=("-z",)), 1.3)
        lm(box("pilaster", (a, b), (0.2, 0.98), (d, pz - 0.012), "walnut", 0.005, 1, skip=("-z",)), 1.3)
        for k in range(4):
            q = a + 0.03 + k * (b - a - 0.06) / 3
            lm(box("reed", (q - 0.012, q + 0.012), (0.24, 0.93), (pz - 0.014, pz + 0.002), "walnut", 0.007, 1, seg=3, skip=("-z",)), 1.0)
        lm(box("capital", (a - 0.014, b + 0.014), (0.95, 0.985), (d, pz + 0.012), "walnut", 0.008, 1, seg=3, skip=("-z",)), 1.3)
        lm(box("block", (a - 0.004, b + 0.004), (0.985, 1.165), (d, pz), "walnut", 0.005, 1, skip=("-z",)), 1.3)
        c = (a + b) / 2
        vx(lathe_z("rosette", (c, 1.075, pz - 0.002), [(0.056, 0), (0.056, 0.006), (0.046, 0.012), (0.04, 0.005), (0.026, 0.005), (0.02, 0.014), (0.0001, 0.018)], "walnut"))
    lm(box("frieze", (cx - 0.46, cx + 0.46), (0.985, 1.165), (d, pz - 0.02), "walnut", 0.004, 1, skip=("-z",)), 1.3)
    lm(frame("friezeb", "z", pz - 0.02, (cx - 0.42, cx + 0.42), (1.02, 1.13), [(0, 0), (0.004, 0.008), (0.014, 0.008), (0.02, 0)], "walnut", 1), 1.0)
    lm(sweep("bed", [(0, 0), (0.014, 0.003), (0.018, 0.018), (0.05, 0.042), (0.055, 0.056)], [(cx - 0.645, 1.155, d), (cx - 0.645, 1.155, pz), (cx + 0.645, 1.155, pz), (cx + 0.645, 1.155, d)], "walnut", side=1), 1.2)
    lm(box("mantel", (cx - 0.76, cx + 0.76), (1.205, 1.245), (d, d + 0.225), "walnut", 0.011, 1, seg=4, skip=("-z",)), 2.0)
    # Hearth and fender.
    lm(box("hearth", (cx - 0.78, cx + 0.78), (0, 0.042), (d - 0.02, d + 0.5), "slate", 0.008, 1, seg=3, skip=("-y",)), 1.5)
    hz = d + 0.455
    for y, r in ((0.065, 0.007), (0.19, 0.009)):
        vx(tube("fender", [(cx - 0.73, y, d + 0.02), (cx - 0.73, y, hz - 0.05), (cx - 0.715, y, hz - 0.015), (cx - 0.68, y, hz), (cx + 0.68, y, hz), (cx + 0.715, y, hz - 0.015), (cx + 0.73, y, hz - 0.05), (cx + 0.73, y, d + 0.02)], r, "brass", 10))
    for i in range(27):
        q = cx - 0.68 + i * 1.36 / 26
        vx(tube("spindle", [(q, 0.066, hz), (q, 0.19, hz)], lambda t: 0.0032 + 0.003 * math.sin(math.pi * t) ** 8, "brass", 6))
    for s in (-1, 1):
        vx(ball("knob", (cx + s * 0.73, 0.215, hz - 0.03), 0.02, "brass"))
    # The guard: a fine brass cage across the whole opening.
    gz = d + 0.13
    bow = lambda q: gz + 0.055 * (1 - (q / 0.36) ** 2)
    for y in (0.06, 0.665):
        vx(tube("guard", [(cx + q, y, bow(q)) for q in (i / 12 * 0.72 - 0.36 for i in range(13))], 0.006, "brass", 8))
    for i in range(37):
        q = -0.355 + i * 0.71 / 36
        vx(tube("wire", [(cx + q, 0.06, bow(q)), (cx + q, 0.665, bow(q))], 0.0014 if 0 < i < 36 else 0.006, "brass", 4))
    for k in range(1, 8):
        y = 0.06 + k * 0.605 / 8
        vx(tube("wire", [(cx + q, y, bow(q)) for q in (i / 8 * 0.71 - 0.355 for i in range(9))], 0.0014, "brass", 4))
    vx(tube("grip", [(cx - 0.05, 0.668, bow(0)), (cx - 0.05, 0.70, bow(0)), (cx + 0.05, 0.70, bow(0)), (cx + 0.05, 0.668, bow(0))], 0.005, "brass", 8))
    # Grate, logs, embers.
    for i in range(7):
        q = cx - 0.17 + i * 0.34 / 6
        vx(tube("grate", [(q, 0.11, zb + 0.06), (q, 0.11, d - 0.05), (q, 0.2, d - 0.035)], 0.007, "iron", 6))
    vx(tube("grate", [(cx - 0.2, 0.19, d - 0.036), (cx + 0.2, 0.19, d - 0.036)], 0.008, "iron", 6))
    for s in (-1, 1):
        vx(tube("grate", [(cx + s * 0.17, 0.045, d - 0.05), (cx + s * 0.17, 0.11, d - 0.05)], 0.009, "iron", 6))
    logs = [((-0.19, 0.155, -0.2), (0.17, 0.165, -0.1), 0.038), ((-0.15, 0.16, -0.09), (0.19, 0.15, -0.19), 0.036), ((-0.1, 0.222, -0.13), (0.15, 0.235, -0.17), 0.032), ((-0.16, 0.225, -0.18), (0.06, 0.285, -0.1), 0.026)]
    for a, b, r in logs:
        pts = [tuple((a[i] + (b[i] - a[i]) * t / 6) + (cx, 0, d)[i] for i in range(3)) for t in range(7)]
        vx(tube("log", pts, lambda t, r=r: r * (1 + 0.1 * math.sin(t * 17) + 0.06 * math.sin(t * 41)), "log", 11))

    def bed(u, v):
        x = cx + (u - 0.5) * 0.36
        z = zb + 0.05 + v * 0.235
        y = 0.118 + 0.03 * math.sin(u * 19 + v * 7) * math.sin(v * 15 + u * 3) + 0.014 * math.sin(u * 47) * math.sin(v * 39)
        return (x, y, z)
    glow(surface("embers", bed, 26, 16, "ember", (2, 1.3), face=(0, 1, 0)))


def lathe_z(name, c, pts, mat, seg=28):
    """Turned work that faces the viewer, like a rosette on a beam."""
    o = lathe(name, pts, mat, (0, 0, 0), seg)
    o.data.transform(Matrix.Translation(B(*c)) @ Matrix.Rotation(math.radians(90), 4, "X"))
    o.data.update()
    return o


# ---------------------------------------------------------------- furniture

BOOK_STRIPS = 16


def book(w, h, d, i, x, y, z, lean=0.0, lie=False, rot=0.0, name="book"):
    """A cloth-bound book, spine towards the viewer, standing at x (its left edge)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    u0 = (i % 15) / BOOK_STRIPS
    su = 1 / BOOK_STRIPS
    t = 0.0025
    r = w * 0.22
    # Spine: a shallow curve across the front.
    n = 4
    sp = [(-w / 2 + w * k / n, d / 2 + r * math.sin(math.pi * k / n) * 0.8) for k in range(n + 1)]

    def quad(p, c):
        f = bm.faces.new([bm.verts.new(Vector(q)) for q in p])
        for l, k in zip(f.loops, c):
            l[uv].uv = k
        return f

    for k in range(n):
        (xa, za), (xb, zb) = sp[k], sp[k + 1]
        ua, ub = u0 + su * (0.03 + 0.94 * k / n), u0 + su * (0.03 + 0.94 * (k + 1) / n)
        quad([(xa, -za, 0), (xb, -zb, 0), (xb, -zb, h), (xa, -za, h)], [(ua, 0.02), (ub, 0.02), (ub, 0.98), (ua, 0.98)])
        quad([(xa, -za, h), (xb, -zb, h), (xb, -(zb - t * 1.5), h), (xa, -(za - t * 1.5), h)], [(ua, 0.97), (ub, 0.97), (ub, 0.98), (ua, 0.98)])
    lo = -d / 2
    for s in (-1, 1):
        xo, xi = s * w / 2, s * (w / 2 - t)
        us = [u0 + su * 0.1, u0 + su * 0.9]
        side = [(xo, -d / 2, 0), (xo, -lo, 0), (xo, -lo, h), (xo, -d / 2, h)]
        quad(side if s > 0 else side[::-1], [(us[0], 0.45), (us[1], 0.45), (us[1], 0.62), (us[0], 0.62)])
        top = [(xo, -d / 2, h), (xo, -lo, h), (xi, -lo, h), (xi, -d / 2, h)]
        quad(top if s > 0 else top[::-1], [(us[0], 0.5), (us[1], 0.5), (us[1], 0.51), (us[0], 0.51)])
        back = [(xo, -lo, 0), (xi, -lo, 0), (xi, -lo, h), (xo, -lo, h)]
        quad(back if s > 0 else back[::-1], [(us[0], 0.5), (us[0] + 0.002, 0.5), (us[0] + 0.002, 0.6), (us[0], 0.6)])
    pu = [15 / BOOK_STRIPS + 0.003, 1 - 0.003]
    e = 0.004
    hp = h - e
    a, b = -w / 2 + t, w / 2 - t
    quad([(a, -d / 2 + 0.001, hp), (b, -d / 2 + 0.001, hp), (b, -lo - e, hp), (a, -lo - e, hp)], [(pu[0], 0.1), (pu[1], 0.1), (pu[1], 0.7), (pu[0], 0.7)])
    quad([(b, -lo - e, 0), (a, -lo - e, 0), (a, -lo - e, hp), (b, -lo - e, hp)], [(pu[1], 0.1), (pu[0], 0.1), (pu[0], 0.9), (pu[1], 0.9)])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    o = new_object(name, bm, "books", 40)
    if lie:
        m = Matrix.Translation(B(x, y + w / 2, z)) @ Matrix.Rotation(math.radians(rot), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "Y") @ Matrix.Translation((0, 0, -h / 2))
    else:
        m = Matrix.Translation(B(x + w / 2, y, z)) @ Matrix.Rotation(math.radians(rot), 4, "Z") @ Matrix.Translation((w / 2 * (1 if lean > 0 else -1), 0, 0)) @ Matrix.Rotation(math.radians(lean), 4, "Y") @ Matrix.Translation((-w / 2 * (1 if lean > 0 else -1), 0, 0))
    o.data.transform(m)
    return o


def row(x0, x1, y, zfront, hmax, seed, lean_end=True, tall=None):
    """Fills a shelf from x0 to x1 with books whose spines nearly line up."""
    r = random.Random(seed)
    x = x0
    run = 0
    i = r.randrange(15)
    w = h = d = 0.03
    while x < x1 - 0.02:
        if run <= 0:  # sets of the same book come in runs
            run = r.choice([1, 1, 1, 2, 3, 4, 5])
            i = (i + r.randrange(1, 14)) % 15
            w = r.uniform(0.018, 0.046)
            h = min(hmax - 0.02, r.uniform(0.165, 0.265)) if not tall else tall
            d = r.uniform(0.13, 0.175)
        if x + w > x1:
            break
        last = x + w * 1.9 > x1
        lean = -r.uniform(7, 13) if (last and lean_end and w < 0.035) else r.uniform(-0.6, 0.6)
        vx(book(w, h * r.uniform(0.994, 1.0), d, i, x, y + 0.0006, zfront - d / 2 - r.uniform(0.0, 0.014), lean))
        x += w + 0.0012 + (0.012 if lean < -5 else 0)
        run -= 1


def stack(x, y, z, n, seed, rot=0, grow=0.0):
    r = random.Random(seed)
    yy = y
    for k in range(n):
        w = r.uniform(0.02, 0.042)
        o = book(w, r.uniform(0.2, 0.25) - k * 0.008, r.uniform(0.145, 0.175) - k * 0.005, r.randrange(15), x + r.uniform(-0.008, 0.008), yy, z + r.uniform(-0.006, 0.006), lie=True, rot=rot + r.uniform(-9, 9))
        vx(o)
        yy += w + 0.0008
    return yy


def bookcase(x0, x1, shelves, height=2.2, depth=0.33):
    t = 0.028
    W = "walnut"
    for a in ((x0, x0 + t), (x1 - t, x1)):
        lm(box("side", a, (0, height), (0.0, depth), W, 0.004, 1), 1.0)
    lm(box("back", (x0 + t, x1 - t), (0.08, height), (0.04, 0.052), W, 0, 1, skip=("-z",)), 1.0)
    for y in shelves:
        lm(box("shelf", (x0 + t, x1 - t), (y - t, y), (0.052, depth - 0.012), W, 0.004, 1), 1.5)
    lm(box("kick", (x0 + t, x1 - t), (0, shelves[0] - t), (depth - 0.05, depth - 0.03), W, 0.002, 1), 1.0)
    # Face frame, a shaped head and a small cornice.
    for a in ((x0 - 0.006, x0 + 0.05), (x1 - 0.05, x1 + 0.006)):
        lm(box("face", a, (0, height), (depth, depth + 0.02), W, 0.005, 1), 1.0)
    lm(box("faceh", (x0 + 0.05, x1 - 0.05), (height - 0.085, height), (depth, depth + 0.018), W, 0.005, 1), 1.0)
    lm(sweep("bccornice", [(0, 0), (0.01, 0.004), (0.014, 0.0), (0.036, 0.046), (0.044, 0.06), (0.044, 0.07), (-0.02, 0.07)], [(x0 - 0.006, height - 0.01, 0.0), (x0 - 0.006, height - 0.01, depth + 0.02), (x1 + 0.006, height - 0.01, depth + 0.02), (x1 + 0.006, height - 0.01, 0.0)], W, side=1), 1.0)
    lm(box("bctop", (x0 - 0.006, x1 + 0.006), (height + 0.03, height + 0.05), (0.0, depth + 0.02), W, 0.002, 1), 0.5)


def floor_lamp(x, z):
    """Turned brass standard with a pleated, fringed shade."""
    vx(lathe("lampbase", [(0.0001, 0.0), (0.15, 0.0), (0.152, 0.012), (0.145, 0.022), (0.11, 0.03), (0.07, 0.044), (0.04, 0.07), (0.026, 0.1), (0.03, 0.115), (0.022, 0.13), (0.014, 0.16), (0.012, 0.5), (0.02, 0.52), (0.024, 0.535), (0.02, 0.55), (0.012, 0.57), (0.011, 1.1), (0.022, 1.12), (0.026, 1.135), (0.014, 1.16), (0.011, 1.2), (0.011, 1.38), (0.02, 1.385), (0.02, 1.43), (0.0001, 1.44)], "brass", (x, 0, z), 28))
    y0 = 1.3
    prof = [(0.265, 0.0), (0.262, 0.012), (0.245, 0.05), (0.215, 0.11), (0.185, 0.17), (0.158, 0.225), (0.145, 0.262), (0.147, 0.27)]
    sh = lathe("shade_floor", prof, "shade", (x, y0, z), 96, 0.3, 30, ripple=lambda a, t: 1 + 0.011 * math.cos(a * 48) * (1 - 0.3 * t) + 0.02 * abs(math.cos(a * 4)) * (1 - t))
    glow(sh)
    vx(tube("shade_rim", [(x + 0.148 * math.cos(a), y0 + 0.272, z + 0.148 * math.sin(a)) for a in (2 * math.pi * k / 32 for k in range(32))], 0.004, "brass", 6, closed=True))
    # Fringe: many short threads.
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for k in range(150):
        a = 2 * math.pi * k / 150
        rr = 0.267 * (1 + 0.02 * abs(math.cos(a * 4)))
        l = 0.042 + 0.006 * math.sin(k * 2.4)
        w = 0.0042
        vs = []
        for da, yy in ((-w, 0.004), (w, 0.004), (w * 0.7, -l), (-w * 0.7, -l)):
            b = a + da / rr
            vs.append(bm.verts.new(B(x + rr * math.cos(b), y0 + yy, z + rr * math.sin(b))))
        f = bm.faces.new(vs)
        for lp in f.loops:
            lp[uv].uv = (0.5, 0.5)
    glow(new_object("fringe", bm, "shade"))
    vx(tube("finial_rod", [(x, 1.43, z), (x, 1.6, z)], 0.003, "brass", 6))
    vx(ball("finial", (x, 1.615, z), 0.014, "brass"))
    vx(tube("chain", [(x + 0.05, 1.36, z - 0.06), (x + 0.052, 1.21, z - 0.062)], 0.0016, "brass", 4))
    vx(ball("pull", (x + 0.052, 1.2, z - 0.062), 0.007, "brass"))


def oil_lamp(x, y, z, scale=1.0):
    """The painted glass shines, and is its own piece so light can get out."""
    o = prop("vintage_oil_lamp", x, y, z, 0, scale)
    g = o.copy()
    g.data = o.data.copy()
    g.name = "globe"
    bpy.context.scene.collection.objects.link(g)
    for ob, keep in ((o, False), (g, True)):
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        dead = []
        for f in bm.faces:
            c = f.calc_center_median()
            is_glass = 0.245 < c.z < 0.43 and math.hypot(c.x, c.y) > 0.03
            if is_glass != keep:
                dead.append(f)
        bmesh.ops.delete(bm, geom=dead, context="FACES")
        bm.to_mesh(ob.data)
        bm.free()
    g.data.materials.clear()
    g.data.materials.append(MATS["globe"])
    vx(o)
    glow(g)


def sconce(x, y, z):
    """A brass wall light with a small pleated shade."""
    vx(lathe_z("plate", (x, y, z), [(0.05, 0), (0.05, 0.006), (0.04, 0.012), (0.02, 0.016), (0.014, 0.03), (0.0001, 0.034)], "brass", 24))
    arm = [(x, y, z + 0.02), (x, y - 0.035, z + 0.06), (x, y - 0.045, z + 0.1), (x, y - 0.02, z + 0.135), (x, y + 0.03, z + 0.14)]
    vx(tube("arm", arm, 0.0065, "brass", 8))
    vx(lathe("cup", [(0.0001, 0), (0.016, 0.004), (0.026, 0.016), (0.028, 0.02), (0.012, 0.022), (0.011, 0.06), (0.0001, 0.06)], "brass", (x, y + 0.025, z + 0.14), 20))
    glow(lathe("shade_wall", [(0.082, 0), (0.08, 0.004), (0.05, 0.1), (0.051, 0.104)], "shade", (x, y + 0.055, z + 0.14), 48, 0.3, 30, ripple=lambda a, t: 1 + 0.02 * math.cos(a * 24)))


def furniture():
    # Rug, a little askew, its fringe flat on the boards.
    def rug(u, v):
        a = math.radians(-2.2)
        x, z = (u - 0.5) * 3.55, (v - 0.5) * 2.45
        # Thin: what stands on it stands on the floor, its foot in the pile.
        y = 0.0042 + 0.0012 * math.sin(u * 13 + v * 4) * math.sin(v * 9) ** 2
        return (2.95 + x * math.cos(a) - z * math.sin(a), y, 2.48 + x * math.sin(a) + z * math.cos(a))
    o = lm(surface("rug", rug, 44, 30, "rug", (1, 1), face=(0, 1, 0)), 1.6)
    uv = o.data.uv_layers[0].data
    for l in uv:
        l.uv = (l.uv[1], l.uv[0])
    bm = bmesh.new()
    fuv = bm.loops.layers.uv.new("UVMap")
    r = random.Random(3)
    for e in (0, 1):
        for k in range(170):
            v = (k + 0.5) / 170
            p = rug(e, v)
            s = 1 if e else -1
            l = r.uniform(0.045, 0.07)
            dz = r.uniform(-0.014, 0.014)
            w = 0.0045
            a = math.radians(-2.2)
            vs = [bm.verts.new(B(*q)) for q in ((p[0], p[1] - 0.001, p[2] - w), (p[0], p[1] - 0.001, p[2] + w), (p[0] + s * l, 0.003, p[2] + dz + w * 0.6), (p[0] + s * l, 0.003, p[2] + dz - w * 0.6))]
            f = bm.faces.new(vs)
            f.normal_update()
            if f.normal.z < 0:
                f.normal_flip()
            for lp in f.loops:
                lp[fuv].uv = (0.5, 0.5)
    vx(new_object("rugfringe", bm, "linen"))

    # Alcove bookcases either side of the chimney.
    bookcase(1.02, 2.14, SL)
    bookcase(4.06, 5.24, SR)
    left(SL)
    right(SR)

    vx(prop("vintage_grandfather_clock_01", 0.58, 0, 0.3, 14, 1.0))
    sofa = vx(prop("sofa_03", 2.95, 0, 4.45, 180, 0.94))
    level_seat(sofa, (2.03, 3.87), (4.04, 4.42), 0.525)
    blanket(sofa)
    seat = vx(prop("ArmChair_01", 5.36, 0, 2.06, -90))
    level_seat(seat, (5.03, 5.53), (1.83, 2.29), 0.492)
    vx(prop("Rockingchair_01", 4.95, 0, 3.24, -118, 1.0, keep=0.7))
    lm(prop("round_wooden_table_02", 4.78, 0, 1.12, 20, 0.82), 1.4)
    low = lm(prop("small_wooden_table_01", 2.75, 0.004, 2.72, 0, 1.06), 1.6)
    level_seat(low, (2.24, 3.26), (2.44, 3.0), 0.566)
    lm(prop("GothicCommode_01", 0.34, 0, 4.1, 90, 0.86), 1.2)
    vx(prop("side_table_tall_01", 4.72, 0, 4.62, 0, 0.9, keep=0.4))
    vx(prop("side_table_tall_01", 5.66, 0, 0.42, 0, 1.0, keep=0.4))
    vx(prop("spinning_wheel_01", 0.5, 0, 1.12, 62, 1.0, keep=0.2))
    floor_lamp(5.5, 4.6)

    # On the walls.
    vx(prop("fancy_picture_frame_01", 2.35, 1.72, 4.985, 180, 1.25))
    vx(prop("fancy_picture_frame_02", 3.55, 1.68, 4.985, 180, 0.86, keep=0.1))
    vx(prop("hanging_picture_frame_03", 1.5, 1.66, 4.985, 180, 1.0, keep=0.1))
    vx(prop("hanging_picture_frame_03", 4.35, 1.5, 4.985, 180, 0.8, keep=0.1))
    vx(prop("ornate_mirror_01", 3.1, 1.74, 0.365, 0, 1.12, keep=0.5))
    vx(prop("fancy_picture_frame_01", 0.015, 1.72, 4.1, 90, 1.15))
    vx(prop("hanging_picture_frame_03", 0.015, 1.66, 1.1, 90, 0.9, keep=0.1))

    sconce(2.45, 1.86, 0.36)
    sconce(3.75, 1.86, 0.36)
    # On the mantelpiece.
    M = 1.245
    vx(prop("brass_candleholders", 3.735, M, 0.46, 30, 0.72, only="holder_01", recentre=True, keep=0.5))

    # By the lamp, the round table and the low table.
    T = 0.75 * 0.82
    oil_lamp(4.9, T, 1.0, 0.95)
    vx(prop("standing_picture_frame_01", 4.8, 0.685, 4.7, 200, 1.0))
    vx(prop("alarm_clock_01", 4.6, 0.685, 4.52, 190, 0.95, keep=0.5))
    for k, (px, pz, a) in enumerate(((2.84, 2.84, 24), (2.79, 2.78, -9), (3.05, 2.87, 61))):
        vx(box("letter", (px - 0.052, px + 0.052), (0.5662 + k * 0.0006, 0.5667 + k * 0.0006), (pz - 0.074, pz + 0.074), "linen", 0, rot=(a, "Z", (px, 0.566, pz))))
    cup = prop("tea_set_01", 3.12, 0.572, 2.6, 20, 1.0, only=["cup_small_01"], recentre=True, keep=0.5)
    saucer = prop("tea_set_01", 3.12, 0.5665, 2.6, 0, 1.0, only=["saucer_circular_03"], recentre=True, keep=0.5)
    vx(join([cup, saucer]))
    vx(prop("round_spectacles", 3.1, 0.584, 2.8, 30, 1.0, tilt=(0, 0), keep=0.3))

    # The hall: a small rug to match, and a plant on a stand.
    def mat(u, v):
        return (-1.42 + (u - 0.5) * 1.15, 0.004 + 0.001 * math.sin(u * 9) * math.sin(v * 14), 2.55 + (v - 0.5) * 1.66)
    lm(surface("rug", mat, 12, 16, "rug", (1, 1), face=(0, 1, 0)), 0.9)
    hall_bench()
    hall_table()
    vx(prop("vintage_grandfather_clock_01", -0.5, 0, 0.3, 0, 0.94, keep=0.5))
    vx(prop("hanging_picture_frame_03", -1.9, 1.62, 0.015, 0, 1.0, keep=0.1))
    vx(prop("lantern_chandelier_01", -1.35, 2.62, 2.45, 20, 0.8, keep=0.5))
    vx(prop("fancy_picture_frame_01", -2.975, 1.66, 2.5, 90, 1.5))
    vx(prop("hanging_picture_frame_03", -2.975, 1.6, 3.55, 90, 1.1, keep=0.1))


def blanket(sofa):
    """Gran's crocheted blanket, thrown over the arm of the sofa and left there."""
    a = math.radians(14)

    def flat(u, v):
        x, z = (u - 0.5) * 1.28, (v - 0.5) * 1.12
        return (3.62 + x * math.cos(a) - z * math.sin(a), 0.98 + 0.03 * math.sin(u * 7) * math.sin(v * 5), 4.22 + x * math.sin(a) + z * math.cos(a))

    vx(drape("blanket", flat, 50, 44, "granny", (1, 7 / 8), [sofa]))
    o = VTX[-1]
    for l in o.data.uv_layers[0].data:
        l.uv = (l.uv[0], l.uv[1] + 1 / 8)


def fairies(x0, x1, y, z, n):
    """A string of tiny warm lights along the underside of an edge, evenly from
    end to end. Every shelf has one: lights must never say where a good place is."""
    step = (x1 - x0) / n
    pts = []
    for i in range(n * 2 + 1):
        x = x0 + step / 2 * i
        pts.append((x, y + (0.004 if i % 2 == 0 else -0.006), z + 0.003 * math.sin(i * 1.7)))
    vx(tube("fairywire", pts, 0.0011, "iron", 3))
    for p in pts[1::2]:
        glow(ball("fairy", (p[0], p[1] - 0.007, p[2]), 0.0048, "fairy", 6))
    FAIRIES.append(dict(a=(pts[1][0], y - 0.014, z), b=(pts[-2][0], y - 0.014, z), n=n))


# Each string: from, to, and how many lights.
FAIRIES = []
FAIRY = 0.22  # watts, each


# How high the boards of the two bookcases are.
SL = [0.12, 0.53, 0.94, 1.35, 1.74]
SR = [0.12, 0.46, 0.76, 1.16, 1.58, 1.92]
# What stands for good on each board, as books from x to x. It leaves room for
# another of each thing beside the one that lives there: that is the best place
# there is to be one (real.test.ts holds it to that).
ROWS_L = [(0, 1.05, 1.44), (1, 1.77, 2.1), (2, 1.05, 1.34), (2, 1.88, 2.1), (3, 1.05, 1.48), (4, 1.42, 2.1)]
ROWS_R = [(0, 4.09, 4.58), (1, 4.09, 5.2), (2, 4.09, 4.25), (3, 5.11, 5.2), (4, 4.44, 5.2), (5, 4.09, 5.2)]


def left(S):
    for i, (k, a, b) in enumerate(ROWS_L):
        row(a, b, S[k], 0.318, min(0.32, (S[k + 1] if k < 4 else 2.14) - S[k] - 0.04), 31 + i)
    vx(prop("carved_wooden_elephant", 1.2, S[4], 0.2, 200, 1.5))
    vx(prop("brass_pot_01", 1.3, 2.24, 0.2, 30, 0.8, keep=0.35))
    for y in S[1:] + [2.143]:
        fairies(1.07, 2.09, y - 0.03, 0.327, 9)


def right(S):
    for i, (k, a, b) in enumerate(ROWS_R):
        row(a, b, S[k], 0.318, min(0.32, (S[k + 1] if k < 5 else 2.14) - S[k] - 0.04), 11 + i, lean_end=b - a > 0.2)
    vx(prop("brass_goblets", 4.25, S[4], 0.2, 0, 0.72, only="goblet_01", recentre=True, keep=0.4))
    vx(prop("brass_pot_01", 4.45, 2.24, 0.2, 40, 0.75, keep=0.35))
    for y in S[1:] + [2.143]:
        fairies(4.11, 5.19, y - 0.03, 0.327, 9)
    # And under the edge of the mantelpiece, to match.
    fairies(2.44, 3.76, MANTEL[1], MANTEL[2], 11)
    vx(prop("concrete_cat_statue", 3.7, 0.042, 0.66, -25, 0.95, keep=0.35))


def level_seat(o, x, z, y):
    """Presses a seat level where things are put, so that nothing floats or sinks."""
    me = o.data
    m = o.matrix_world
    back = m.inverted()
    step = lambda v, a, b: max(0, min(1, (v - a) / (b - a)))
    for v in me.vertices:
        p = m @ v.co
        gx, gy, gz = p.x, p.z, -p.y
        if not -0.1 < gy - y < 0.06 or gx < x[0] - 0.05 or gx > x[1] + 0.05 or gz < z[0] - 0.05 or gz > z[1] + 0.05:
            continue
        k = min(step(gx, x[0] - 0.05, x[0]), 1 - step(gx, x[1], x[1] + 0.05), step(gz, z[0] - 0.05, z[0]), 1 - step(gz, z[1], z[1] + 0.05))
        p.z += (y - gy) * k * k * (3 - 2 * k)
        v.co = back @ p


def turned_leg(x, z, h, r=0.022):
    return lathe("leg", [(0.0001, 0), (r * 0.6, 0), (r * 0.75, 0.01), (r * 0.6, 0.05), (r * 0.9, h * 0.5), (r * 0.7, h * 0.62), (r, h * 0.65), (r, h * 0.67), (r * 0.7, h * 0.7), (r * 0.9, h * 0.74), (r * 1.15, h * 0.76), (r * 1.15, h)], "walnut", (x, 0, z), 14)


def hall_table():
    """Narrow, for the post and a vase."""
    x0, x1, z0, z1, y = -2.25, -1.1, 0.045, 0.37, 0.78
    lm(box("ht_top", (x0, x1), (y - 0.024, y), (z0, z1), "walnut", 0.006), 1.2)
    lm(box("ht_front", (x0 + 0.05, x1 - 0.05), (y - 0.115, y - 0.024), (z1 - 0.045, z1 - 0.027), "walnut", 0.002), 0.8)
    for s in (x0 + 0.045, x1 - 0.063):
        lm(box("ht_side", (s, s + 0.018), (y - 0.115, y - 0.024), (z0 + 0.02, z1 - 0.045), "walnut", 0.002), 0.6)
    for x in (x0 + 0.05, x1 - 0.05):
        for z in (z0 + 0.035, z1 - 0.036):
            vx(turned_leg(x, z, y - 0.024))
    vx(ball("knob", ((x0 + x1) / 2, y - 0.07, z1 - 0.018), 0.013, "brass", 12))


def hall_bench():
    """To pull your boots on."""
    x0, x1, z0, z1, y = -2.95, -2.56, 3.34, 4.76, 0.44
    lm(box("hb_top", (x0, x1), (y - 0.032, y), (z0, z1), "walnut", 0.008), 1.2)
    for x in (x0 + 0.04, x1 - 0.06):
        lm(box("hb_rail", (x, x + 0.02), (y - 0.1, y - 0.032), (z0 + 0.06, z1 - 0.06), "walnut", 0.002), 0.6)
    for x in (x0 + 0.05, x1 - 0.05):
        for z in (z0 + 0.07, z1 - 0.07):
            vx(turned_leg(x, z, y - 0.032, 0.026))


# ------------------------------------------------- what the rules need to know

QUARTER = math.pi / 2
MANTEL = (1.245, 1.2, 0.574)  # how high it is; where its string of lights hangs

# Level places to stand: name, what sort, x from and to, z from and to, about how
# high, and which way things on it face. rules.py feels for the real height.
LEVELS = [("floor", "floor", (-3, 6), (0, 5), 0.0, None)]
LEVELS += [(f"left-{i}", "shelf", (1.05, 2.11), (0.055, 0.316), y, 0) for i, y in enumerate(SL)]
LEVELS += [(f"right-{i}", "shelf", (4.09, 5.21), (0.055, 0.316), y, 0) for i, y in enumerate(SR)]
LEVELS += [
    ("mantel", "shelf", (2.42, 3.78), (0.385, 0.555), MANTEL[0], 0),
    ("round", "table", (4.54, 5.02), (0.88, 1.36), 0.612, None),
    ("low", "table", (2.3, 3.2), (2.49, 2.95), 0.566, None),
    ("chest", "table", (0.13, 0.5), (3.62, 4.58), 1.041, QUARTER),
    ("corner", "table", (5.53, 5.79), (0.29, 0.55), 0.761, -QUARTER / 2),
    ("sofa", "seat", (2.05, 3.85), (4.06, 4.4), 0.525, math.pi),
    ("armchair", "seat", (5.04, 5.52), (1.84, 2.28), 0.492, -QUARTER),
    ("hall", "table", (-2.24, -1.11), (0.05, 0.365), 0.78, 0),
    ("bench", "seat", (-2.94, -2.57), (3.35, 4.75), 0.44, QUARTER),
]

# Everything a player can be that lives here: what, on what, x, z, and its turn.
# None of it is in the room's light: it is all drawn the way a player's is.
THINGS = [
    ("books", "left-0", 1.84, 0.185, 0.05),
    ("teddy", "left-1", 1.205, 0.16, 0.12),
    ("vase", "left-2", 1.45, 0.18, 0),
    ("clock", "left-3", 1.79, 0.19, -0.04),
    ("wool", "right-0", 4.92, 0.208, 0.2),
    ("duck", "right-2", 4.375, 0.185, 0.35),
    ("books", "right-2", 5.04, 0.185, -0.06),
    ("teapot", "right-3", 4.29, 0.205, 0.15),
    ("vase", "right-3", 4.995, 0.19, QUARTER),
    ("clock", "mantel", 3.435, 0.47, 0),
    ("vase", "mantel", 2.54, 0.49, QUARTER),
    ("books", "round", 4.68, 1.26, 0.5),
    ("teapot", "low", 2.58, 2.72, 0.5),
    ("gramophone", "chest", 0.32, 4.26, QUARTER),
    ("globe", "corner", 5.66, 0.42, -0.6),
    ("cushion", "sofa", 2.41, 4.243, math.pi - 0.1),
    ("cushion", "sofa", 3.3, 4.224, math.pi + 0.06),
    ("teddy", "armchair", 5.36, 2.06, -QUARTER),
    ("lamp", "floor", 1.56, 4.6, 0),
    ("plant", "floor", 1.0, 4.58, 0.4),
    ("plant", "floor", 5.42, 3.828, 2.2),
    ("chair", "floor", 4.14, 1.26, QUARTER - 0.15),
    ("cello", "floor", 5.5, 1.12, -1.3),
    ("stool", "floor", 1.72, 1.13, 0.3),
    ("horse", "floor", 1.12, 3.5, 2.2),
    ("bin", "floor", 4.11, 0.62, 0.4),
    ("can", "floor", 5.02, 4.2, 0.9),
    ("dummy", "floor", 0.42, 1.66, QUARTER),
    ("pumpkin", "floor", 2.06, 0.58, 0.8),
    ("hatstand", "floor", -2.66, 0.36, 0.3),
    ("umbrellas", "floor", -0.43, 1.73, 0.4),
    ("boots", "floor", -2.7, 2.94, QUARTER),
    ("vase", "chest", 0.3, 3.76, 0.7),
    ("clock", "hall", -1.97, 0.2, 0.05),
    ("cushion", "bench", -2.82, 4.3, QUARTER),
    ("chair", "floor", -2.66, 2.3, QUARTER),
    ("pumpkin", "floor", -2.74, 1.0, 0.2),
    ("broom", "floor", -0.24, 1.3, -QUARTER),
    ("plant", "floor", -0.56, 4.56, 1.1),
]


# A seeker's rounds: where they stand, and which ways are worth a look from there
# (0 is towards +z, a quarter is +x). Between them they see every place there is
# to stand: lib/tattletale/inside/__tests__/place.test.ts.
STOPS = [
    ("door", 0.5, 2.55, (1.1, 2.4, 0.5)),
    ("books", 1.35, 1.55, (math.pi, 2.4, -2.3, 1.1)),
    ("fire", 3.05, 1.6, (math.pi, 2.3, -2.3)),
    ("window", 4.3, 1.9, (2.4, 1.6, 2.9, -1.3)),
    ("rocker", 3.95, 3.3, (0.9, 0.25, 1.6)),
    ("sofa", 2.75, 3.4, (0, -0.8, 0.9)),
    ("corner", 1.8, 3.1, (-0.9, -0.3, 0.1, 1.3)),
    ("hall", -1.3, 2.5, (math.pi, -2.5, 2.6, -0.8, 0.5, 1.1)),
    ("bench", -1.75, 3.8, (-QUARTER, -0.6, 0.9, 3)),
    ("coats", -1.5, 1.4, (math.pi, -2.3, 2.3, 0)),
]
# Where Gran takes a photograph from.
SPIES = [
    ("door", 0.35, 2.55),
    ("rug", 2.9, 1.9),
    ("corner", 1.9, 3.3),
    ("window", 4.25, 2.2),
    ("hall", -0.5, 2.55),
    ("hall-front", -1.5, 4.4),
    ("hall-back", -1.5, 1.3),
]
DOOR = (-1.9, 2.5, QUARTER)
START = (3.75, 2.1, 0)


def things():
    """Puts them out, for a look in Blender; they are left out of the bake."""
    import kinds

    material("kinds", tex="kinds_color.png", orm="kinds_orm.png", normal="kinds_normal.png")
    heights = {n: y for n, _, _, _, y, _ in LEVELS}
    at = kinds.places()
    shape = {}
    for kind, on, x, z, turn in THINGS:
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
        o.location = B(x, heights[on], z)
        o.rotation_euler = (0, 0, turn)
        mv(o, kind)


# -------------------------------------------------------------------- light


# How bright the things that shine look; the lamps themselves are below.
EMIT = {"shade": 2.6, "globe": 5.5, "ember": 14, "night": 0.5, "fairy": 30}


def lights():
    """Warm lamps against the moon. Everything is in watts, as Cycles has it."""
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

    lamp("floor_lamp", "POINT", (5.5, 1.43, 4.6), 62, (1.0, 0.56, 0.25), 0.035)
    lamp("oil_lamp", "POINT", (4.9, 0.93, 1.0), 9, (1.0, 0.55, 0.24), 0.05)
    lamp("hall", "POINT", (-1.35, 2.15, 2.45), 38, (1.0, 0.6, 0.3), 0.06)
    lamp("sconce1", "POINT", (2.45, 1.965, 0.5), 11, (1.0, 0.56, 0.26), 0.02)
    lamp("sconce2", "POINT", (3.75, 1.965, 0.5), 11, (1.0, 0.56, 0.26), 0.02)
    for f in FAIRIES:
        for i in range(f["n"]):
            t = i / (f["n"] - 1)
            lamp("fairy", "POINT", tuple(a + (b - a) * t for a, b in zip(f["a"], f["b"])), FAIRY, (1.0, 0.58, 0.25), 0.008)
    # The night sky's own soft blue, coming in at the window.
    sky = lamp("sky", "AREA", (6.3, 1.5, 2.57), 26, (0.26, 0.45, 1.0))
    sky.data.shape = "RECTANGLE"
    sky.data.size, sky.data.size_y = 1.7, 1.55
    sky.rotation_euler = B(-1, -0.12, 0).to_track_quat("-Z", "Y").to_euler()
    sky.visible_camera = sky.visible_glossy = False
    for i, (dx, y, e) in enumerate(((-0.08, 0.25, 17), (0.08, 0.3, 17))):
        lamp(f"fire{i}", "POINT", (3.1 + dx, y, 0.27), e, (1.0, 0.36, 0.09), 0.07, "fire")
    # The moon: low, coming in across the rug.
    s = bpy.data.lights.new("moon", "SUN")
    s.energy = 7
    s.angle = math.radians(1.2)
    s.color = (0.36, 0.55, 1.0)
    o = bpy.data.objects.new("moon", s)
    d = B(-1, -0.62, 0.2)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    o["group"] = "room"
    bpy.context.scene.collection.objects.link(o)
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.12, 0.2, 0.42, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.25

    def e(name, v):
        MATS[name].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v
    for name, v in EMIT.items():
        e(name, v)


CAMERAS = {
    "doorway": ((0.12, 1.45, 2.72), (3.9, 0.98, 1.55), 62),
    "lamp": ((5.05, 1.45, 4.35), (1.9, 0.8, 1.35), 62),
    "shelf": ((4.37, 1.315, 0.98), (4.685, 1.275, 0.2), 36),
    "outside": ((1.9, 8.6, 13.4), (1.5, 0.75, 2.3), 29),
}


def build():
    materials()
    shell()
    for o in LM:
        if o.name.split(".")[0] not in ("floor", "hearth"):
            o["shell"] = True
    cut_faces()
    furniture()
    things()
    lights()
    for o in VTX:
        finer(o, 0.07 if "picture" in o.name else 0.17)
    for o in GLOW:
        o.visible_shadow = o.name.split(".")[0] not in ("fringe", "night", "fairy", "globe")
        if o.name.startswith("pane"):  # never there while the light is worked out
            o.hide_render = True
    for o in LM + VTX + GLOW:
        bake_transform(o)
    mark_parts()
