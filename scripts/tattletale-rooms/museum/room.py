"""The great hall of the museum at night, built round the rules' own numbers.

Called by ../real/build.py with ROOM=museum. WORK/hall.json is what hall.ts says
(README.md here has the line that writes it). x 0..14, z 0..9, up to the crown of
the glass roof at 8.3. Two rows of pillars, an arcade and a gallery along either
long side; the near side comes away to look in, cut off low.
"""

import json
import math
import os
import random

import bpy

from kit import *

HALL = json.load(open(os.path.join(WORK, "hall.json")))
W, D = HALL["wide"], HALL["deep"]
FAR, NEAR_Z = HALL["rows"]["far"], HALL["rows"]["near"]
STUMP = HALL["stump"]
SOLID = {b["id"]: b for b in HALL["solids"]}
PX = [SOLID[f"pillar-far-{i}"]["x0"] + 0.28 for i in range(4)]
CX = [(SOLID[f"case-{i}"]["x0"] + SOLID[f"case-{i}"]["x1"]) / 2 for i in range(5)]

# Heights: the gallery's floor, where the walls stop, the roof's spring and crown.
GAL = 3.62
TOP = 6.2
SPRING, RISE = 6.34, 1.95
R0, R1 = 1.82, 7.18  # the glass roof, front to back

LM, VTX, MOVE, GLOW = [], [], [], []
PARTS = ["room", "back", "front", "west", "east", "roof_back", "roof_front", "outside"]
NEAR = ("front", "roof_front")
EMIT = {"sky": 0.55, "globe": 26, "bulb": 60}
SHEER = ("sky", "globe", "bulb")
SKY = 0.0
PLAIN = "plaster"
GRID = dict(lo=(0.14, 0.08, 0.14), hi=(13.86, 2.9, 8.86), n=(50, 9, 32))
ENV = dict(at=(7.0, 1.5, 4.5), lo=(0, 0, 0), hi=(W, 6.6, D))
QUALITY = {
    "draft": dict(lm=24, vtx=48, probe=64, env=48),
    "mid": dict(lm=110, vtx=160, probe=256, env=128),
    "final": dict(lm=420, vtx=640, probe=900, env=400),
}


def lm(o, part="room", weight=1.0):
    o["w"] = weight
    o["part"] = part
    LM.append(o)
    return o


def vx(o, part="room"):
    o["part"] = part
    VTX.append(o)
    return o


def glow(o, part="room"):
    o["part"] = part
    GLOW.append(o)
    return o


def materials():
    material("atlas", tex="atlas_color.png", orm="atlas_orm.png", normal="atlas_normal.png")
    material("cutout", tex="atlas_color.png")
    material("floor", tex="floor_color.png", orm="floor_orm.png")
    material("blocks", tex="blocks_color.png", normal="blocks_normal.png", rough=0.8)
    material("stone", color=(0.47, 0.385, 0.275), normal="plaster_normal.png", rough=0.8)
    material("plaster", color=(0.52, 0.45, 0.34), normal="plaster_normal.png", rough=0.9)
    material("marble", tex="marble_color.png", rough=0.3)
    material("green", color=(0.028, 0.075, 0.058), rough=0.25)
    material("walnut", tex="walnut_color.png", orm="walnut_orm.png", normal="walnut_normal.png", normal_strength=0.6)
    material("brass", color=(0.78, 0.53, 0.23), metal=1, rough=0.28)
    material("iron", color=(0.022, 0.036, 0.05), metal=0.4, rough=0.45)
    material("velvet", color=(0.25, 0.022, 0.026), normal="velvet_normal.png", rough=0.8)
    material("felt", color=(0.05, 0.085, 0.075), normal="velvet_normal.png", rough=0.95)
    material("sky", tex="sky_color.png", rough=0.1, emit=1)
    material("globe", color=(0.7, 0.55, 0.36), rough=0.3, emit=1, emit_color=(1.0, 0.66, 0.34))
    material("bulb", color=(0, 0, 0), emit=1, emit_color=(1, 0.62, 0.3))
    material("cut", color=(0.02, 0.018, 0.016))


# ------------------------------------------------------------------ masonry

BASE = [(0, 0), (0.07, 0), (0.07, 0.17), (0.055, 0.19), (0.055, 0.21), (0.02, 0.26), (0, 0.27)]
CAP = [(0, -0.2), (0.015, -0.19), (0.018, -0.14), (0.05, -0.1), (0.075, -0.07), (0.075, -0.02), (0.06, 0), (0, 0)]
BAND = [(0, -0.05), (0.03, -0.04), (0.045, -0.01), (0.045, 0.02), (0.02, 0.04), (0, 0.045)]
EAVES = [(0, -0.26), (0.02, -0.25), (0.03, -0.19), (0.07, -0.17), (0.07, -0.13), (0.12, -0.08), (0.16, -0.06), (0.16, 0), (0, 0)]


def pier(name, x, y, z, bevel, skip=("+y", "-y")):
    """Something square built of blocks, whose courses run on from piece to piece."""
    o = box(name, x, y, z, "blocks", bevel, 1, 2, 1, skip=skip)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    world_uv(bm, 1.7, 2, (0.0, 0.0))
    bm.to_mesh(o.data)
    bm.free()
    return o


def square(x, z, h):
    return [(x - h, 0, z - h), (x + h, 0, z - h), (x + h, 0, z + h), (x - h, 0, z + h)]


def up(path, y):
    return [(x, y, z) for x, _, z in path]


def ring(name, x, z, h, y, profile, part, mat="stone"):
    """A moulding right round a square pillar."""
    return vx(sweep(name, profile, up(square(x, z, h), y), mat, closed=True, tile=0.8, side=1), part)


def arch_face(name, plane, fixed, a, b, holes, mat, face, part, weight, tile=1.7, n=20):
    """A wall with round-headed openings. holes: (middle, half, spring, rise)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    at = (lambda u, v: B(u, v, fixed)) if plane == "z" else (lambda u, v: B(fixed, v, u))

    def quad(pts):
        vs = [bm.verts.new(at(u, v)) for u, v in pts]
        f = bm.faces.new(vs)
        for l, (u, v) in zip(f.loops, pts):
            l[uv].uv = (u / tile, v / tile)

    def sheet(u0, u1, v0, v1):
        nu = max(1, round((u1 - u0) / 0.6))
        nv = max(1, round((v1 - v0) / 0.6))
        for i in range(nu):
            for j in range(nv):
                p, q = u0 + (u1 - u0) * i / nu, u0 + (u1 - u0) * (i + 1) / nu
                r, s = v0 + (v1 - v0) * j / nv, v0 + (v1 - v0) * (j + 1) / nv
                quad([(p, r), (q, r), (q, s), (p, s)])

    at_u = a[0]
    for m, h, spring, rise in sorted(holes):
        if m - h > at_u + 1e-4:
            sheet(at_u, m - h, b[0], b[1])
        for i in range(n):
            t0, t1 = math.pi * (1 - i / n), math.pi * (1 - (i + 1) / n)
            p = (m + h * math.cos(t0), spring + rise * math.sin(t0))
            q = (m + h * math.cos(t1), spring + rise * math.sin(t1))
            quad([p, q, (q[0], b[1]), (p[0], b[1])])
        at_u = m + h
    if a[1] > at_u + 1e-4:
        sheet(at_u, a[1], b[0], b[1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.normal_update()
    want = B(0, 0, face) if plane == "z" else B(face, 0, 0)
    if sum(f.normal.dot(want) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return lm(new_object(name, bm, mat), part, weight)


def soffit(name, plane, lo, hi, hole, foot, part, mat="stone", n=20):
    """The inside of an opening, from one face of the wall to the other."""
    m, h, spring, rise = hole
    pts = [(m - h, foot)] + [(m + h * math.cos(math.pi * (1 - i / n)), spring + rise * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(m + h, foot)]

    def fn(u, v):
        i = min(len(pts) - 1, round(u * (len(pts) - 1)))
        a, y = pts[i]
        d = lo + (hi - lo) * v
        return (a, y, d) if plane == "z" else (d, y, a)

    o = surface(name, fn, len(pts) - 1, 1, mat, (4, 0.4))
    # Towards the middle of the opening.
    me = o.data
    mid = B(m, spring, (lo + hi) / 2) if plane == "z" else B((lo + hi) / 2, spring, m)
    if sum((mid - p.center).dot(p.normal) * p.area for p in me.polygons) < 0:
        me.flip_normals()
    return vx(o, part)


def hood(name, plane, fixed, face, hole, part, wide=0.1, deep=0.05, mat="stone", n=20):
    """A raised band round the head of an opening."""
    m, h, spring, rise = hole
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    prof = [(0, 0), (0.0, deep), (wide * 0.35, deep), (wide * 0.45, deep * 0.65), (wide * 0.9, deep * 0.65), (wide, 0)]
    rings = []
    for i in range(n + 1):
        t = math.pi * (1 - i / n)
        r = []
        for o, d in prof:
            a, y = m + (h + o) * math.cos(t), spring + (rise + o) * math.sin(t)
            f = fixed + face * d
            r.append(bm.verts.new(B(a, y, f) if plane == "z" else B(f, y, a)))
        rings.append(r)
    for i in range(n):
        for k in range(len(prof) - 1):
            f = bm.faces.new((rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]))
            for l, c in zip(f.loops, [(i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k)]):
                l[uv].uv = (c[0] * 0.15, c[1] * 0.05)
    bm.normal_update()
    want = B(0, 0, face) if plane == "z" else B(face, 0, 0)
    if sum(f.normal.dot(want) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return vx(new_object(name, bm, mat, 40), part)


def key_stone(x, z, y, face, part):
    vx(box("key", (x - 0.085, x + 0.085), (y - 0.03, y + 0.24), sorted((z, z + face * 0.085)), "stone", 0.01, 0.8), part)


EDGES = [0.0] + PX + [W]


def bays(inner):
    """The middle and half the width of each opening between pillars so wide."""
    out = []
    for i in range(5):
        a = EDGES[i] + (inner if i else 0.18)
        b = EDGES[i + 1] - (inner if i < 4 else 0.18)
        out.append(((a + b) / 2, (b - a) / 2))
    return out


def side(z, face, part, wall, wall_part):
    """One long side: arcade, gallery and the wall behind. `face` is towards the middle."""
    half = 0.25
    zs = sorted((z - half, z + half))
    edge = z + face * half
    back = z - face * half
    low = [(m, h, 2.3, 0.86) for m, h in bays(0.3)]
    high = [(m, h * 0.9, 5.0, 0.72) for m, h in bays(0.24)]
    # Between the foot of the arches and the ground there are only pillars.
    for i, x in enumerate(PX):
        foot = "room"
        for y0, y1, p in ((0, STUMP, foot), (STUMP, GAL - 0.3, part)):
            lm(pier("pillar", (x - 0.26, x + 0.26), (y0, y1), (z - 0.26, z + 0.26), 0.004), p, 1.0)
        ring("base", x, z, 0.26, 0, BASE, foot, "stone")
        ring("cap", x, z, 0.26, 2.32, CAP, part)
    for x in (0.09, W - 0.09):  # half pillars at the ends
        lm(pier("pillar", (x - 0.09, x + 0.09), (0, GAL - 0.3), (z - 0.26, z + 0.26), 0.004), part if part == "front" else "room", 0.8)
    arch_face("arcade", "z", edge, (0, W), (2.3, GAL + 0.02), low, "blocks", face, part, 0.9)
    arch_face("arcade_b", "z", back, (0, W), (2.3, GAL - 0.1), low, "blocks", -face, part, 0.5)
    for h in low:
        soffit("soffit", "z", *zs, h, 2.3, part)
        hood("hood", "z", edge, face, h, part)
        key_stone(h[0], edge, 2.3 + 0.86, face, part)
    # The gallery's floor, its eaves and its balustrade.
    under = sorted((wall, back))
    lm(panel("under", "y", GAL - 0.1, (0, W), under, "plaster", -1, tile=1.5, step=1.5), part, 0.5)
    lm(panel("walk", "y", GAL + 0.1, (0, W), sorted((wall, edge)), "marble", 1, tile=1.4, step=1.5), part, 0.3)
    vx(sweep("eaves", [(a, b + 0.1) for a, b in EAVES], [(0, GAL, edge), (W, GAL, edge)] if face < 0 else [(W, GAL, edge), (0, GAL, edge)], "stone", tile=0.8, cap=False), part)
    rail = z + face * 0.14
    vx(box("plinth", (0, W), (GAL + 0.1, GAL + 0.2), (rail - 0.08, rail + 0.08), "stone", 0.008, 0.8), part)
    vx(box("rail", (0, W), (GAL + 0.8, GAL + 0.9), (rail - 0.1, rail + 0.1), "stone", 0.02, 0.8), part)
    turned = [(0.045, 0), (0.045, 0.05), (0.025, 0.08), (0.055, 0.2), (0.048, 0.28), (0.022, 0.42), (0.022, 0.5), (0.045, 0.53), (0.045, 0.6)]
    for m, h in bays(0.3):
        n = round(h * 2 / 0.19)
        for k in range(n):
            x = m - h + (k + 0.5) * h * 2 / n
            vx(lathe("baluster", turned, "stone", (x, GAL + 0.2, rail), 8, 0.8), part)
    for x in PX:
        vx(box("die", (x - 0.16, x + 0.16), (GAL + 0.1, GAL + 0.84), (rail - 0.11, rail + 0.11), "stone", 0.01, 0.8), part)
        lm(pier("upper", (x - 0.2, x + 0.2), (GAL + 0.1, 5.05), (z - 0.2, z + 0.2), 0.004), part, 0.6)
        ring("cap2", x, z, 0.2, 5.02, CAP, part)
    top = z + face * 0.2
    arch_face("upper_arcade", "z", top, (0, W), (5.0, TOP), high, "blocks", face, part, 0.6)
    for h in high:
        soffit("soffit2", "z", *sorted((z - 0.2, z + 0.2)), h, 5.0, part)
        hood("hood2", "z", top, face, h, part, 0.08, 0.04)
    vx(sweep("cornice", EAVES, [(0, TOP + 0.02, top), (W, TOP + 0.02, top)] if face < 0 else [(W, TOP + 0.02, top), (0, TOP + 0.02, top)], "stone", tile=0.8, cap=False), part)
    vx(box("gutter", (0, W), (TOP + 0.02, SPRING), sorted((top, top + face * 0.16)), "iron", 0.01, 0.8), part)
    lm(panel("upper_ceiling", "y", TOP, (0, W), sorted((wall, top)), "plaster", -1, tile=1.5, step=1.5), part, 0.35)
    # The wall behind it all: green marble to the knee, blocks, a band between.
    lm(panel("wall", "z", wall, (0, W), (0.9, GAL - 0.1), "blocks", face, tile=1.7, step=0.7), wall_part, 0.9)
    lm(panel("wall_up", "z", wall, (0, W), (GAL + 0.1, TOP), "blocks", face, tile=1.7, step=0.7), wall_part, 0.45)
    lm(panel("dado", "z", wall, (0, W), (0.16, 0.9), "green", face, tile=1, step=0.7), wall_part, 0.7)
    run = [(0, 0, wall), (W, 0, wall)] if face < 0 else [(W, 0, wall), (0, 0, wall)]
    vx(sweep("skirt", [(0, 0), (0.05, 0), (0.05, 0.13), (0.03, 0.15), (0.0, 0.17)], run, "marble", tile=1, cap=False), wall_part)
    vx(sweep("dado_rail", BAND, up(run, 0.9), "stone", tile=0.8, cap=False), wall_part)


def ends():
    for x, face, part in ((0.0, 1, "west"), (W, -1, "east")):
        # A great round-headed window of dark glass over a pair of doors, or a niche.
        door = (4.5, 0.95, 2.25, 0.72)
        arch_face("end", "x", x, (0, D), (0.9, TOP), [], "blocks", face, part, 0.9)
        lm(panel("end_dado", "x", x, (0, D), (0.16, 0.9), "green", face, tile=1, step=0.7), part, 0.7)
        run = [(x, 0, 0), (x, 0, D)] if face > 0 else [(x, 0, D), (x, 0, 0)]
        vx(sweep("skirt", [(0, 0), (0.05, 0), (0.05, 0.13), (0.03, 0.15), (0.0, 0.17)], run, "marble", tile=1, cap=False), part)
        vx(sweep("dado_rail", BAND, up(run, 0.9), "stone", tile=0.8, cap=False), part)
        inner = [(x, 0, R0 + 0.35), (x, 0, R1 - 0.35)] if face > 0 else [(x, 0, R1 - 0.35), (x, 0, R0 + 0.35)]
        vx(sweep("end_eaves", EAVES, up(inner, GAL + 0.1), "stone", tile=0.8), part)
        vx(sweep("end_cornice", EAVES, up(inner, TOP + 0.02), "stone", tile=0.8), part)
        # The half round up under the roof.
        n = 24
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        zc, hw = (R0 + R1) / 2, (R1 - R0) / 2
        for i in range(n):
            t0, t1 = math.pi * i / n, math.pi * (i + 1) / n
            pts = [(zc + hw * math.cos(t0), TOP), (zc + hw * math.cos(t0), SPRING + RISE * math.sin(t0)), (zc + hw * math.cos(t1), SPRING + RISE * math.sin(t1)), (zc + hw * math.cos(t1), TOP)]
            f = bm.faces.new([bm.verts.new(B(x, v, u)) for u, v in pts])
            for l, (u, v) in zip(f.loops, pts):
                l[uv].uv = (u / 1.7, v / 1.7)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.normal_update()
        if sum(f.normal.dot(B(face, 0, 0)) for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        lm(new_object("lunette", bm, "blocks"), part, 0.35)
        hood("lunette_hood", "x", x, face, (zc, 1.25, SPRING + 0.1, 1.2), part, 0.14, 0.07)
        # Doors, shut for the night: panelled, with brass.
        hood("door_hood", "x", x, face, door, part, 0.16, 0.09)
        X = sorted((x, x + face * 0.05))
        for s in (-1, 1):
            vx(box("jamb", sorted((x, x + face * 0.09)), (0, 2.27), sorted((4.5 + s * 0.95, 4.5 + s * 1.11)), "stone", 0.012, 0.8), part)
            vx(box("leaf", X, (0, 2.25), sorted((4.5 + s * 0.008, 4.5 + s * 0.95)), "walnut", 0.006, 1.0, 2), part)
            for ya, yb in ((0.16, 0.86), (1.0, 1.55), (1.67, 2.15)):
                vx(frame("leaf_panel", "x", x + face * 0.05, sorted((4.5 + s * 0.12, 4.5 + s * 0.84)), (ya, yb), [(0, 0), (0.012, 0.02), (0.03, 0.018), (0.045, 0.004), (0.05, 0)], "walnut", face), part)
            vx(tube("pull", [(x + face * 0.05, 1.0, 4.5 + s * 0.07), (x + face * 0.1, 1.03, 4.5 + s * 0.07), (x + face * 0.1, 1.27, 4.5 + s * 0.07), (x + face * 0.05, 1.3, 4.5 + s * 0.07)], 0.012, "brass", 8), part)
        o = surface("fan", lambda u, v: (x + face * 0.03, 2.25 + 0.72 * v * math.sin(math.pi * u), 4.5 + 0.95 * v * math.cos(math.pi * u)), 20, 1, "walnut", (2, 1), face=(face, 0, 0))
        vx(o, part)
        for k in range(1, 6):
            t = math.pi * k / 6
            vx(tube("fan_rib", [(x + face * 0.045, 2.25, 4.5), (x + face * 0.045, 2.25 + 0.72 * math.sin(t), 4.5 + 0.95 * math.cos(t))], 0.012, "walnut", 6), part)


def roof():
    zc, hw = (R0 + R1) / 2, (R1 - R0) / 2
    at = lambda t, r=0.0: (SPRING + (RISE + r) * math.sin(t), zc + (hw + r) * math.cos(t))
    parts = (("roof_front", 0, math.pi / 2), ("roof_back", math.pi / 2, math.pi))
    xs = [0.06] + [v for i in range(5) for v in ((EDGES[i] + EDGES[i + 1]) / 2, EDGES[i + 1])]
    xs[-1] = W - 0.06
    for part, a, b in parts:
        n = 10
        for i, x in enumerate(xs):
            big = i % 2 == 0
            for r, w in (((0.0, 0.05), (-0.24, 0.035)) if big else ((0.0, 0.03),)):
                pts = [(x, *at(a + (b - a) * k / n, r)) for k in range(n + 1)]
                vx(tube("rib", pts, w, "iron", 6), part)
            if big:  # the lattice between the two
                m = 9
                for k in range(m):
                    t0, t1, tm = (a + (b - a) * (k + j) / m for j in (0, 1, 0.5))
                    vx(tube("lattice", [(x, *at(t0, -0.24)), (x, *at(tm, 0)), (x, *at(t1, -0.24))], 0.012, "iron", 4), part)
        for k in range(0, 6):
            t = a + (b - a) * k / 5
            if part == "roof_back" and k == 0:
                continue
            y, z = at(t)
            vx(box("purlin", (0, W), (y - 0.022, y + 0.022), (z - 0.018, z + 0.018), "iron", 0, 1), part)
        for i in range(36):  # glazing bars, thin
            x = W * (i + 0.5) / 36
            pts = [(x, *at(a + (b - a) * k / 6, 0.02)) for k in range(7)]
            vx(tube("bar", pts, 0.009, "iron", 3), part)
        # The night itself lies just outside the glass.
        m = lambda u, v: (W * u, *at(a + (b - a) * v, 0.05))
        o = surface("sky", m, 14, 10, "sky", (1, 1))
        for l in o.data.uv_layers[0].data:
            u, v = l.uv
            t = a + (b - a) * v
            l.uv = (0.04 + u * 0.9, 0.5 + 0.46 * -math.cos(t) * -1 * -1)
        glow(o, part)


# ---------------------------------------------------------------- furniture


def plinth(b):
    x, z = (b["x0"], b["x1"]), (b["z0"], b["z1"])
    top = b["y1"]
    e = 0.02
    lm(box("plinth_body", (x[0] + e, x[1] - e), (0.09, top - 0.06), (z[0] + e, z[1] - e), "marble", 0.006, 1.4, 2, 1, skip=("+y", "-y")), "room", 1.2)
    vx(box("plinth_foot", x, (0, 0.1), z, "marble", 0.012, 1.4))
    lm(box("plinth_top", x, (top - 0.065, top), z, "marble", 0.01, 1.4, 0), "room", 1.5)
    cx = (x[0] + x[1]) / 2
    if x[1] - x[0] > 0.3 and z[0] > 0.5:
        vx(box("label", (cx - 0.06, cx + 0.06), (top * 0.55, top * 0.55 + 0.05), (z[1] - e, z[1] - e + 0.006), "brass", 0.002))


def case(b, i):
    x, z = (b["x0"], b["x1"]), (b["z0"], b["z1"])
    top, high = b["y1"], HALL["glass"]["to"]
    w = lambda o: vx(o)
    lm(box("case_body", (x[0] + 0.02, x[1] - 0.02), (0.1, top - 0.05), (z[0], z[1] - 0.02), "walnut", 0.004, 1, 2, 1, skip=("-y", "-z")), "room", 1)
    w(box("case_foot", x, (0, 0.11), z, "walnut", 0.012, 1, 0))
    w(box("case_top", (x[0] - 0.02, x[1] + 0.02), (top - 0.055, top - 0.012), (z[0], z[1] + 0.02), "walnut", 0.012, 1, 0))
    n = 3
    for k in range(n):
        a = x[0] + 0.06 + (x[1] - x[0] - 0.12) * k / n
        c = x[0] + 0.06 + (x[1] - x[0] - 0.12) * (k + 1) / n
        w(frame("case_panel", "z", z[1] - 0.02, (a + 0.03, c - 0.03), (0.17, top - 0.11), [(0, 0), (0.01, 0.016), (0.025, 0.014), (0.036, 0.003), (0.04, 0)], "walnut", 1))
        w(lathe("knob", [(0.0, 0), (0.011, 0.002), (0.013, 0.01), (0.0, 0.02)], "brass", ((a + c) / 2, top - 0.16, z[1] - 0.01), 8))
    lm(box("case_floor", (x[0] + 0.02, x[1] - 0.02), (top - 0.012, top), (z[0], z[1] - 0.02), "felt", 0, 0.5, 0, 1, skip=("-y",)), "room", 1.2)
    lm(panel("case_back", "z", z[0] + 0.004, (x[0] + 0.02, x[1] - 0.02), (top, high - 0.04), "felt", 1, tile=0.5, step=0.5), "room", 1.0)
    # Slim brass edges round the glass, and a wooden lid.
    for px in (x[0] + 0.012, x[1] - 0.012):
        w(box("edge", (px - 0.011, px + 0.011), (top, high), (z[1] - 0.03, z[1] - 0.008), "brass", 0.003))
        w(box("edge", (px - 0.011, px + 0.011), (top, high), (z[0], z[0] + 0.02), "brass", 0.003))
    w(box("edge", (x[0] + 0.02, x[1] - 0.02), (top - 0.004, top + 0.014), (z[1] - 0.03, z[1] - 0.01), "brass", 0.003))
    w(box("lid", (x[0] - 0.015, x[1] + 0.015), (high - 0.045, high + 0.02), (z[0], z[1] + 0.012), "walnut", 0.012, 1, 0))
    cx = b["x0"] / 2 + b["x1"] / 2
    zs = 0.36
    y = top
    # Shown behind glass, where nobody can be: small things, never the sort outside.
    if i == 0:
        for k, dx in enumerate((-0.5, -0.17, 0.17, 0.5)):
            vx(prop("brass_goblets", cx + dx, y, zs, 20 * k, 1.25, only="01", recentre=True))
    elif i == 1:
        vx(prop("book_encyclopedia_set_01", cx, y, zs - 0.06, 0, 1.25, recentre=True, keep=0.12))
    elif i == 2:
        skeleton(cx, y, zs)
    elif i == 3:
        vx(prop("brass_pot_01", cx - 0.4, y, zs, 0, 1.0, recentre=True, keep=0.6))
        vx(prop("brass_pot_01", cx + 0.05, y, zs - 0.04, 60, 1.25, recentre=True, keep=0.6))
        vx(prop("brass_pot_01", cx + 0.48, y, zs, 130, 0.8, recentre=True))
    else:
        for k, dx in enumerate((-0.45, 0.0, 0.45)):
            vx(prop("brass_vase_02", cx + dx, y, zs, 40 * k, 0.9 + 0.2 * (k == 1), recentre=True, keep=0.3))
    # Its lamp: a brass arm over the lid, and a shade like a bell.
    ly, lz = HALL["arm"]["y"] - 0.03, HALL["arm"]["z"]
    w(lathe("lamp_foot", [(0.06, 0), (0.06, 0.012), (0.02, 0.03), (0.012, 0.05)], "brass", (cx, high + 0.02, 0.25), 16))
    w(tube("lamp_arm", [(cx, high + 0.05, 0.25), (cx, high + 0.34, 0.25), (cx, high + 0.45, 0.32), (cx, high + 0.47, 0.46), (cx, ly + 0.13, lz)], 0.01, "brass", 8))
    shade(cx, ly, lz)


def shade(x, y, z, part="room"):
    """A brass bell with a bulb in it; the light is a little under the bulb."""
    vx(lathe("lamp_shade", [(0.14, -0.02), (0.135, 0.02), (0.11, 0.07), (0.06, 0.11), (0.025, 0.14), (0.02, 0.17), (0.0, 0.175)], "brass", (x, y, z), 20), part)
    vx(lathe("lamp_in", [(0.135, -0.018), (0.13, 0.02), (0.105, 0.066), (0.055, 0.1), (0.0, 0.11)], "marble", (x, y, z), 20), part)
    glow(lathe("bulb", [(0, 0.0), (0.03, 0.01), (0.036, 0.035), (0.02, 0.07), (0, 0.08)], "bulb", (x, y + 0.01, z), 10), part)


def skeleton(x, y, z):
    """A very small long-necked one, on two brass rods."""
    bone = "marble"
    spine = lambda t: (x - 0.62 + 1.24 * t, y + 0.33 + 0.17 * math.sin(math.pi * t) + 0.24 * max(0, t - 0.62) ** 1.2 * 2.2 - 0.3 * max(0, 0.25 - t), z + 0.03 * math.sin(7 * t))
    n = 46
    for i in range(n):
        t = i / (n - 1)
        r = 0.010 + 0.014 * math.sin(math.pi * min(1, t * 1.15)) ** 1.5
        p = spine(t)
        vx(lathe("vert", [(0, -r), (r * 0.9, -r * 0.5), (r * 0.7, 0), (r * 0.9, r * 0.5), (0, r)], bone, p, 6))
        if 0.38 < t < 0.64:
            for s in (-1, 1):
                h = 0.17 * math.sin(math.pi * (t - 0.36) / 0.3)
                vx(tube("rib_s", [p, (p[0] + 0.01, p[1] - h * 0.3, p[2] + s * 0.06), (p[0] + 0.02, p[1] - h * 0.8, p[2] + s * 0.05), (p[0] + 0.03, p[1] - h, p[2] + s * 0.01)], 0.0042, bone, 4))
    for t, h in ((0.36, 0), (0.64, 0)):
        p = spine(t)
        for s in (-1, 1):
            vx(tube("leg_s", [(p[0], p[1], p[2] + s * 0.04), (p[0] + 0.03 * s, y + 0.17, p[2] + s * 0.07), (p[0], y + 0.03, p[2] + s * 0.06), (p[0] + 0.05, y + 0.008, p[2] + s * 0.06)], lambda u: 0.013 - 0.006 * math.sin(math.pi * u), bone, 6))
    p = spine(1)
    vx(lathe("skull_s", [(0, -0.02), (0.02, -0.01), (0.024, 0.01), (0, 0.03)], bone, (p[0] + 0.01, p[1], p[2]), 8))


def stand():
    b = SOLID["stand"]
    x, z, y = (b["x0"], b["x1"]), (b["z0"], b["z1"]), b["y1"]
    # Boards, one by one, in a frame with a step to it.
    n = 9
    for k in range(n):
        a = z[0] + 0.1 + (z[1] - z[0] - 0.2) * k / n
        c = z[0] + 0.1 + (z[1] - z[0] - 0.2) * (k + 1) / n
        lm(box("board", (x[0] + 0.1, x[1] - 0.1), (y - 0.03, y), (a + 0.001, c - 0.001), "walnut", 0.002, 1, 0, 1, skip=("-y",)), "room", 1.3)
    path = [(x[0], 0, z[0]), (x[1], 0, z[0]), (x[1], 0, z[1]), (x[0], 0, z[1])]
    vx(sweep("stand_edge", [(0, 0), (0, 0.06), (-0.012, 0.075), (-0.012, y - 0.07), (0.0, y - 0.055), (0.0, y - 0.01), (-0.01, y), (-0.1, y), (-0.1, y - 0.02)], path, "walnut", closed=True, tile=1, side=1))
    vx(box("plaque", (6.72, 7.28), (0.09, 0.19), (z[1] - 0.012, z[1] + 0.004), "brass", 0.003))
    # Four brass sockets where his feet were bolted.
    for dx, dz in ((-0.1, -0.35), (-0.1, 0.35)):
        vx(lathe("socket", [(0.09, 0), (0.09, 0.012), (0.05, 0.016), (0.045, 0.05), (0.03, 0.05), (0.03, 0.0)], "brass", (7 + dx, y, 4.5 + dz), 16))


def cushion():
    c = HALL["cushion"]
    lm(lathe("dais", [(0.0, 0), (0.44, 0), (0.44, 0.03), (0.42, 0.04), (0.0, 0.04)], "marble", (c["x"], 0, c["z"]), 32, 1.4), "room", 1.3)
    r = c["r"]
    o = surface("cushion", lambda u, v: pillow(u, v, c["x"], c["z"], r), 24, 24, "velvet", (2, 2), face=(0, 1, 0))
    vx(o)
    edge = [pillow(u, v, c["x"], c["z"], r * 1.01) for u, v in [(t / 12, 0) for t in range(12)] + [(1, t / 12) for t in range(12)] + [(1 - t / 12, 1) for t in range(12)] + [(0, 1 - t / 12) for t in range(12)]]
    vx(tube("piping", edge, 0.011, "brass", 6, closed=True))


def pillow(u, v, cx, cz, r):
    a, b = u * 2 - 1, v * 2 - 1
    k = 1 - 0.1 * (a * a) * (b * b) * 2
    puff = ((1 - a**4) * (1 - b**4)) ** 0.5
    dip = math.exp(-(a * a + b * b) * 3) * 0.03
    return (cx + a * r * k * (1 - 0.06 * (1 - b * b)), 0.05 + 0.075 * puff - dip + 0.012, cz + b * r * k * (1 - 0.06 * (1 - a * a)))


def pictures():
    """On the walls under the galleries, and up in them."""
    def hang(asset, x, y, z, face, part, s, **k):
        vx(prop(asset, x, y, z, 0 if face > 0 else 180, s, keep=0.03 if asset.endswith("02") else 0.5, **k), part)

    for i, x in enumerate((2.68, 5.52, 8.48, 11.32)):
        hang(("fancy_picture_frame_01", "fancy_picture_frame_02")[i % 2], x, 1.95, 0.02, 1, "back", 1.15)
    for i, x in enumerate((1.3, 4.05, 9.95, 12.7)):
        hang(("fancy_picture_frame_02", "fancy_picture_frame_01")[i % 2], x, 2.0, D - 0.02, -1, "front", 1.6)
    for i, x in enumerate((1.3, 4.05, 7.0, 9.95, 12.7)):
        hang(("fancy_picture_frame_01", "fancy_picture_frame_02")[i % 2], x, 4.95, 0.02, 1, "back", 1.3)


def globes():
    """Lamps with milk glass: on the pillars, and hung in the near aisle."""
    for x, y, z in HALL["globes"]:
        part = "front"
        vx(tube("chain", [(x, y + 0.1, z), (x, GAL - 0.1, z)], 0.008, "brass", 6), part)
        vx(lathe("rose", [(0.07, 0), (0.05, -0.03), (0.0, -0.035)], "brass", (x, GAL - 0.1, z), 16), part)
        vx(lathe("collar", [(0.045, 0.17), (0.05, 0.185), (0.0, 0.2)], "brass", (x, y - 0.1, z), 16), part)
        r = 0.095
        glow(lathe("globe", [(r * math.sin(math.pi * k / 10), -r * math.cos(math.pi * k / 10)) for k in range(11)], "globe", (x, y, z), 20), part)
    for e in HALL["ends"]:
        (x, y, z), wall = e["at"], e["wall"]
        part = "west" if wall == 0 else "east"
        vx(tube("lamp_arm", [(wall, 3.3, z), (wall + (x - wall) * 0.3, 3.5, z), (wall + (x - wall) * 0.8, 3.5, z), (x, 3.38, z), (x, y + 0.1, z)], 0.016, "brass", 8), part)
        shade(x, y - 0.03, z, part)


def cut_faces():
    """What you see where the house has been cut: thick dark slabs."""
    t, e = 0.2, 0.004

    def slab(part, x, y, z):
        o = glow(box("cut", x, y, z, "cut", 0), part)

    slab("room", (-t, W + t), (-0.3, -e), (-t, D + t * 0.2))
    slab("back", (-t, W + t), (0, TOP), (-t, -e))
    slab("back", (-t, W + t), (TOP, TOP + 0.05), (-t, R0 + 0.1))
    for p, X in (("west", (-t, -e)), ("east", (W + e, W + t))):
        slab(p, X, (0, TOP), (0, D + t * 0.2))
        # The gable, in steps too small to see.
        n = 24
        zc, hw = (R0 + R1) / 2, (R1 - R0) / 2
        for k in range(n):
            a, b = R0 + (R1 - R0) * k / n, R0 + (R1 - R0) * (k + 1) / n
            s = max(abs(a - zc), abs(b - zc)) / hw
            slab(p, X, (TOP, SPRING + (RISE + 0.05) * math.sqrt(max(0, 1 - s * s))), (a, b))
    for x in PX:
        slab("outside", (x - 0.262, x + 0.262), (STUMP - 0.001, STUMP + 0.004), (NEAR_Z - 0.262, NEAR_Z + 0.262))


# -------------------------------------------------------------------- light


def lights():
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.12, 0.2, 0.42, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = SKY
    for i, l in enumerate(HALL["lamps"]):
        sun = l.get("sun")
        cone = l.get("cone")
        d = bpy.data.lights.new("lamp", "SUN" if sun else "POINT")
        d.energy = l["watts"]
        d.color = l["color"]
        if sun:
            d.angle = math.radians(1.1)
        else:
            d.shadow_soft_size = 0.035
        o = bpy.data.objects.new("moon" if sun else f"lamp{i}", d)
        o["group"] = "room"
        bpy.context.scene.collection.objects.link(o)
        if sun:
            m = HALL["moon"]
            o.rotation_euler = (-B(*m)).to_track_quat("-Z", "Y").to_euler()
        else:
            o.location = B(*l["at"])
    # Up in the galleries, where nobody goes: in the bake alone ("sky" keeps
    # them in the air's own light too).
    def extra(x, y, z, e, c=(1, 0.62, 0.32), size=0.25):
        d = bpy.data.lights.new("sky", "POINT")
        d.energy, d.color, d.shadow_soft_size = e, c, size
        o = bpy.data.objects.new("sky", d)
        o.location = B(x, y, z)
        o["group"] = "room"
        bpy.context.scene.collection.objects.link(o)

    for x in (1.3, 4.05, 7.0, 9.95, 12.7):
        extra(x, 5.3, 0.9, 22)
        extra(x, 5.3, D - 0.9, 16)
    for c in CX:  # inside the cases
        extra(c, 1.84, 0.5, 2.6, (1, 0.8, 0.55), 0.05)
    for name, v in EMIT.items():
        MATS[name].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v


CAMERAS = {
    "outside": ((7, 9.47, 19.9), (7, 1.7, 4.2), 30),
    "start": ((0.7, 1.5, 4.9), (9, 1.3, 3.9), 62),
    "stand": ((11.6, 1.3, 7.9), (5.6, 1.5, 2.6), 62),
    "case": ((7.6, 1.5, 3.0), (6.4, 1.3, 0.3), 55),
}


def mark_parts():
    for o in LM + VTX + GLOW:
        a = o.data.attributes.new("part", "INT", "FACE")
        a.data.foreach_set("value", [PARTS.index(o["part"])] * len(o.data.polygons))


def build():
    materials()
    lm(panel("floor", "y", 0, (0, W), (0, D), "floor", 1, tile=2.4, step=1.0), "room", 1.6)
    side(FAR, 1, "room", 0, "back")
    side(NEAR_Z, -1, "front", D, "front")
    ends()
    roof()
    for b in HALL["solids"]:
        if b["look"] == "plinth":
            plinth(b)
        elif b["look"] == "case":
            case(b, int(b["id"].split("-")[1]))
    stand()
    cushion()
    pictures()
    globes()
    cut_faces()
    lights()
    for o in VTX:
        finer(o, 0.45 if o["part"] in ("roof_front", "roof_back") else 0.28)
    for o in GLOW:
        o.visible_shadow = o.name.split(".")[0] not in SHEER and not o.name.startswith("cut")
    for o in LM + VTX + GLOW:
        bake_transform(o)
    mark_parts()
