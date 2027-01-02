"""The room as the rules know it, felt out from the very meshes that are drawn.

   blender -b -P rules.py

Writes lib/tattletale/inside/rooms/real.ts: how high each place to stand really
is, and a box for everything that is in the way. Complains if a place to stand
isn't level, because then something would float on it, or sink in.

Another place: ROOM=<its folder beside this one>. It writes
lib/tattletale/inside/places/<ROOM>/room.ts, and its room.py says in RULES what is
Gran's own here: shell, planks (as SHELL and PLANKS below), boxes (the plain walls),
bounds, lights and, if they differ, tall (how high somebody looks from).
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOM = os.environ.get("ROOM", "real")
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", ROOM))
sys.dont_write_bytecode = True

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import room
from kit import B, WORK

room.things = lambda: None
room.build()
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
DOWN = Vector((0, 0, -1))

# What is nothing to bump into: the shell (given below as plain walls), and what
# is flat, tiny or out of reach.
SHELL = ("floor", "ceiling", "ceiling_h", "n1", "n2", "breast", "cheek1", "cheek2", "w", "e", "s", "hw", "he", "hn", "hs", "cornice", "cornice_h", "picture_rail", "rail", "skirting", "skirting_h", "dado", "dado_h", "bead", "field", "fieldc", "underwin", "jamb", "head", "casing", "casing_b", "casing_t", "casing_cap", "reveal", "apron", "wcase", "wcase_t", "stile", "bar", "cut", "pane", "night", "rug", "rugfringe", "letter", "fairy", "fairywire", "fringe", "embers", "log", "grate", "wire", "grip", "guard", "tile", "firebox", "arch", "spindle", "bccornice", "bctop", "friezeb", "reed", "rosette", "capital", "bed", "shade_rim", "finial_rod", "finial", "chain", "pull", "knob", "lantern_chandelier_01", "round_spectacles")
# Made of planks: each is its own box. Everything else is felt over.
PLANKS = ("side", "back", "shelf", "kick", "face", "faceh", "ht_top", "ht_front", "ht_side", "hb_top", "hb_rail", "mantel", "plinth", "pilaster", "block", "frieze", "hearth", "sill")


OWN = getattr(room, "RULES", None)
if OWN:
    SHELL, PLANKS = OWN["shell"], OWN["planks"]


def game(v):
    return (v[0], v[2], -v[1])


def tree(o):
    me = o.data
    return BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons])


def extent(o):
    c = np.array([game(v.co) for v in o.data.vertices])
    return c.min(0), c.max(0)


still = [o for o in room.LM + room.VTX + room.GLOW if not o.hide_render]
base = lambda o: o.name.split(".")[0]

# ----------------------------------------------------------- places to stand

solid_ground = [(o, tree(o)) for o in still if base(o) not in ("rug", "rugfringe", "letter", "night", "pane", "cut") and not base(o).startswith("fairy")]
levels = []
bad = []
for name, ground, xs, zs, guess, face in room.LEVELS:
    near = [(o, t) for o, t in solid_ground if (lambda lo, hi: lo[0] < xs[1] and hi[0] > xs[0] and lo[2] < zs[1] and hi[2] > zs[0] and lo[1] < guess + 0.05 and hi[1] > guess - 0.05)(*extent(o))]
    got = []
    n = 24
    for i in range(n):
        for j in range(n):
            x = xs[0] + (xs[1] - xs[0]) * (i + 0.5) / n
            z = zs[0] + (zs[1] - zs[0]) * (j + 0.5) / n
            got.append([(lambda h: np.nan if h[0] is None else h[0].z)(t.ray_cast(B(x, guess + 0.03, z), DOWN, 0.06)) for o, t in near])
    # What most of it is, is what things stand on; the rest is only in the way.
    a = np.array(got)
    # (It may be made of several slabs of one name.)
    most = base(near[np.isfinite(a).sum(0).argmax()][0])
    same = np.array([base(o) == most for o, _ in near])
    a = np.where(np.isfinite(a), a, -9)[:, same].max(1)
    a[a == -9] = np.nan
    gaps = int(np.isnan(a).sum())
    a = a[np.isfinite(a)]
    y = float(np.median(a)) if len(a) else guess
    off = np.abs(a - y)
    wrong = float((off > 0.004).mean()) if len(a) else 1
    print(f"LEVEL {name:10} y {y:.4f} from {a.min():.4f} to {a.max():.4f}, {wrong:.0%} uneven, {gaps / n / n:.0%} missing")
    if wrong > 0.03 or gaps > n * n * 0.03:
        bad.append(name)
    levels.append(dict(id=name, ground=ground, x=xs, z=zs, y=round(y, 4), face=face))

# ------------------------------------------------------------- in the way

boxes = []


def add(name, lo, hi, **more):
    lo, hi = list(lo), list(hi)
    # Right under somewhere to stand, it ends exactly there.
    for l in levels:
        if abs(hi[1] - l["y"]) < 0.035 and lo[0] < l["x"][1] and hi[0] > l["x"][0] and lo[2] < l["z"][1] and hi[2] > l["z"][0]:
            hi[1] = l["y"]
    if hi[1] - lo[1] > 0.004:
        boxes.append(dict(id=name, x=(lo[0], hi[0]), y=(lo[1], hi[1]), z=(lo[2], hi[2]), **more))


def feel(name, objs, g):
    """Boxes for any shape: what is solid over each square, joined where it is alike."""
    ts = [tree(o) for o in objs]
    e = [extent(o) for o in objs]
    lo = np.min([a for a, _ in e], 0)
    hi = np.max([b for _, b in e], 0)
    nx, nz = (max(1, math.ceil((hi[k] - lo[k]) / g - 1e-6)) for k in (0, 2))
    gx, gz = (hi[0] - lo[0]) / nx, (hi[2] - lo[2]) / nz
    cells = {}
    for i in range(nx):
        for j in range(nz):
            spans = []
            for fx, fz in ((0.5, 0.5), (0.15, 0.15), (0.85, 0.15), (0.15, 0.85), (0.85, 0.85)):
                x, z = lo[0] + (i + fx) * gx, lo[2] + (j + fz) * gz
                for t in ts:
                    y = hi[1] + 0.05
                    inside = None
                    last = None
                    for _ in range(60):
                        h = t.ray_cast(B(x, y, z), DOWN)
                        if h[0] is None:
                            break
                        q = h[0].z
                        if h[1].z > 0:
                            if inside is None:
                                inside = q
                        else:
                            spans.append((q, inside if inside is not None else q + 0.01))
                            inside = None
                        last = q
                        y = q - 0.0005
                    if inside is not None:
                        spans.append((min(last, inside - 0.012), inside))
            spans.sort()
            joined = []
            for a, b in spans:
                if joined and a < joined[-1][1] + 0.05:
                    joined[-1][1] = max(joined[-1][1], b)
                else:
                    joined.append([a, b])
            for s in joined:
                cells.setdefault((i, j), []).append(s)
    near = 0.05
    while True:
        # The biggest box that can be made of what is left.
        best = None
        for (i, j), spans in cells.items():
            for s in spans:
                def like(c):
                    return next((q for q in cells.get(c, ()) if abs(q[0] - s[0]) < near and abs(q[1] - s[1]) < near), None)
                w = 1
                while like((i + w, j)):
                    w += 1
                d = 1
                while all(like((i + k, j + d)) for k in range(w)):
                    d += 1
                size = w * d * (s[1] - s[0])
                if best is None or size > best[0]:
                    best = (size, i, j, w, d, [(c, like(c)) for c in ((i + a, j + b) for a in range(w) for b in range(d))])
        if not best:
            break
        _, i, j, w, d, used = best
        if max(w, d) > 1 or min(q[1] - q[0] for _, q in used) > 0.06 or g < 0.04:
            add(name, (lo[0] + i * gx, min(q[0] for _, q in used), lo[2] + j * gz), (lo[0] + (i + w) * gx, max(q[1] for _, q in used), lo[2] + (j + d) * gz))
        for c, q in used:
            cells[c].remove(q)
            if not cells[c]:
                del cells[c]


def grans():
    H = room.H
    T = 0.16
    # The shell, as far out as its mouldings: nothing may be pushed into a skirting.
    S, D = 0.022, 0.036
    for n, z0, z1, y0, y1 in (("back", 0, 2.0, 0, H), ("front", 3.1, 5, 0, H), ("over", 2.0, 3.1, 2.1, H)):
        boxes.append(dict(id=f"wall-{n}", x=(-T, 0), y=(y0, y1), z=(z0, z1), isWall=True))
    for n, x, z in (
        ("north", (0, 6), (0, S)), ("south", (0, 6), (5 - S, 5)), ("west-a", (0, S), (0, 1.89)), ("west-b", (0, S), (3.21, 5)), ("east", (6 - S, 6), (0, 5)),
        ("hall-west", (-3, -3 + S), (0, 5)),
    ):
        boxes.append(dict(id=f"skirting-{n}", x=x, y=(0, room.DADO + 0.026), z=z))
    for n, x, z in (("north", (0, 6), (0, D)), ("south", (0, 6), (5 - D, 5)), ("west-a", (0, D), (0, 1.89)), ("west-b", (0, D), (3.21, 5)), ("hall-west", (-3, -3 + D), (0, 5))):
        boxes.append(dict(id=f"rail-{n}", x=x, y=(room.DADO - 0.035, room.DADO + 0.026), z=z))
    for n, z in (("a", (1.89, 2.0)), ("b", (3.1, 3.21))):
        boxes.append(dict(id=f"frame-{n}", x=(-T - 0.036, 0.036), y=(0, 2.27), z=z))
    boxes.append(dict(id="chimney", x=(2.2, 4.0), y=(1.245, H), z=(0, 0.36)))
    boxes.append(dict(id="chimney", x=(2.2, 4.0), y=(0, 1.205), z=(0, 0.42)))


if OWN:
    boxes += OWN["boxes"]
else:
    grans()

lots = {}
for o in still:
    n = base(o)
    if n in SHELL or n.startswith(getattr(room, "HUNG", ("curtain",))) and n != "curtain":
        continue
    lo, hi = extent(o)
    if lo[1] > 2.0:
        continue
    if n in PLANKS:
        add(n, lo, hi)
    elif n == "book":
        # A run of books on a board is one block.
        k = min(room.ROWS_L if lo[0] < 3 else room.ROWS_R, key=lambda r: abs((room.SL if lo[0] < 3 else room.SR)[r[0]] - lo[1]) * 10 + (0 if r[1] - 0.05 < lo[0] < r[2] else 1))
        lots.setdefault(("books", k), []).append(o)
    else:
        # Near things of one kind are felt over together.
        mid = (lo + hi) / 2
        k = 0.05 if max(hi[0] - lo[0], hi[2] - lo[2]) < 0.1 else 1.2
        key = (n, round(mid[0] / k), round(mid[2] / k))
        lots.setdefault(key, []).append(o)
for key, objs in lots.items():
    if key[0] == "books":
        e = [extent(o) for o in objs]
        add("books", np.min([a for a, _ in e], 0), np.max([b for _, b in e], 0))
        continue
    lo, hi = np.min([extent(o)[0] for o in objs], 0), np.max([extent(o)[1] for o in objs], 0)
    size = max(hi[0] - lo[0], hi[2] - lo[2])
    if size < 0.1:
        add(key[0], lo, hi)
        continue
    feel(key[0], objs, max(0.045, min(0.13, size / 8)))
# One that is all inside another says nothing new.
inside = lambda a, b: all(a[k][0] >= b[k][0] - 0.004 and a[k][1] <= b[k][1] + 0.004 for k in "xyz")
boxes = [b for i, b in enumerate(boxes) if not any(inside(b, c) and (not inside(c, b) or j < i) for j, c in enumerate(boxes) if j != i)]
print("BOXES", len(boxes))

# -------------------------------------------------------------- written down

BOUNDS = OWN["bounds"] if OWN else ((-3, 6), (0, room.H), (0, 5))
LIGHTS = (
    OWN["lights"]
    if OWN
    else [
        (5.5, 1.43, 4.6, "#ffb56b", 4.9),
        (4.9, 0.93, 1, "#ffb56b", 0.7),
        (2.45, 1.97, 0.5, "#ffb56b", 0.9),
        (3.75, 1.97, 0.5, "#ffb56b", 0.9),
        (3.1, 0.3, 0.4, "#ff8a3c", 2.7),
        (-1.35, 2.15, 2.45, "#ffc98a", 3),
    ]
)
TALL = OWN.get("tall", 1.45) if OWN else 1.45

num = lambda v: repr(round(float(v), 3) + 0.0).rstrip("0").rstrip(".") if "." in repr(round(float(v), 3) + 0.0) else repr(v)
pair = lambda p: f"[{num(p[0])}, {num(p[1])}]"
seen = {}
rows = []
for b in boxes:
    n = b["id"].lower().replace("_", "-")
    seen[n] = seen.get(n, 0) + 1
    i = n if b.get("isWall") else f"{n}-{seen[n]}"
    rows.append(f'  ["{i}", {num(b["x"][0])}, {num(b["x"][1])}, {num(b["y"][0])}, {num(b["y"][1])}, {num(b["z"][0])}, {num(b["z"][1])}],')
walls = [r for r, b in zip(rows, boxes) if b.get("isWall")]
rest = [r for r, b in zip(rows, boxes) if not b.get("isWall")]
ground = [f'  {{ id: "{l["id"]}", ground: "{l["ground"]}", x0: {num(l["x"][0])}, x1: {num(l["x"][1])}, z0: {num(l["z"][0])}, z1: {num(l["z"][1])}, y: {num(l["y"])}' + (f', face: {num(l["face"])}' if l["face"] is not None else "") + " }," for l in levels]
things = [f'  ["{k}", "{on}", {num(x)}, {num(z)}, {num(t)}],' for k, on, x, z, t in room.THINGS]
stops = [f'    {{ id: "{i}", x: {num(x)}, z: {num(z)}, looks: [{", ".join(num(q) for q in l)}] }},' for i, x, z, l in room.STOPS]
spies = [f'    {{ id: "{i}", x: {num(x)}, y: {num(TALL)}, z: {num(z)} }},' for i, x, z in room.SPIES]
lights = [f'    {{ x: {num(x)}, y: {num(y)}, z: {num(z)}, color: "{c}", power: {num(p)} }},' for x, y, z, c, p in LIGHTS]
bodies = json.load(open(os.path.join(WORK, "out", "bodies.json")))
fat = [f'  {k}: [{", ".join("[" + ", ".join(num(v) for v in s) + "]" for s in b)}],' for k, b in bodies.items()]
out = f"""import type {{ Indoor }} from "../places/gran/kinds";
import type {{ Box, Pose, Room, Surface }} from "../types";

/**
 * Gran's real living room and hall, as the rules know them. Written by
 * scripts/tattletale-rooms/real/rules.py, which feels over the meshes that are
 * drawn, so what stands on a shelf here stands on it in the picture: change
 * room.py and run that again, never this. components/tattletale/rooms/real/
 * draws it.
 */

/** Name, then from and to in x, in y and in z. */
type Row = [string, number, number, number, number, number, number];

const WALLS: Row[] = [
{chr(10).join(walls)}
];

const SOLIDS: Row[] = [
{chr(10).join(rest)}
];

const shelves: Surface[] = [
{chr(10).join(ground)}
];

/** What lives here: on what, where, and how it is turned. */
const THINGS: [Indoor, string, number, number, number][] = [
{chr(10).join(things)}
];

const box = ([id, x0, x1, y0, y1, z0, z1]: Row): Box => ({{
  id, x0, x1, y0, y1, z0, z1,
}});
const poseOf = (on: string, x: number, z: number, turn: number): Pose => ({{
  x, z, y: shelves.find((s) => s.id === on)!.y, turn, on,
}});

export const REAL: Room = {{
  id: "real",
  bounds: {{ {", ".join(f"{a}0: {num(p[0])}, {a}1: {num(p[1])}" for a, p in zip("xyz", BOUNDS))} }},
  solids: [...WALLS.map((w) => ({{ ...box(w), isWall: true }})), ...SOLIDS.map(box)],
  shelves,
  things: THINGS.map(([kind, on, x, z, turn]) => ({{
    kind,
    pose: poseOf(on, x, z, turn),
  }})),
  lights: [
{chr(10).join(lights)}
  ],
  stops: [
{chr(10).join(stops)}
  ],
  spies: [
{chr(10).join(spies)}
  ],
  door: {{ x: {room.DOOR[0]}, z: {room.DOOR[1]}, turn: {num(room.DOOR[2])} }},
  start: {{ x: {room.START[0]}, y: 0, z: {room.START[1]}, turn: 0, on: "floor" }},
  model: "real",
}};

/**
 * How much room each of the real models takes up, felt from it by kinds.py: a few
 * boxes, one on top of the other. Bottom, top, then from and to in x and in z.
 */
export const REAL_BODIES: Readonly<Record<Indoor, readonly number[][]>> = {{
{chr(10).join(fat)}
}};
"""
file = "lib/tattletale/inside/rooms/real.ts"
if OWN:
    file = f"lib/tattletale/inside/places/{ROOM}/room.ts"
    out = "".join(l for l in out.splitlines(True) if not l.startswith("import type { Indoor }"))
    for a, b in (
        ('"../types"', '"../../types"'),
        ("Gran's real living room and hall, as the rules know them.", "The room as the rules know it."),
        ("scripts/tattletale-rooms/real/rules.py", f"scripts/tattletale-rooms/real/rules.py (ROOM={ROOM})"),
        (" components/tattletale/rooms/real/\n * draws it.", ""),
        ("[Indoor, ", "[string, "),
        ("Record<Indoor,", "Record<string,"),
        ("REAL_BODIES", f"{ROOM.upper()}_BODIES"),
        ("const REAL:", f"const {ROOM.upper()}:"),
        ('"real"', f'"{ROOM}"'),
    ):
        assert a in out, a
        out = out.replace(a, b)
open(os.path.join(ROOT, file), "w").write(out)
if bad:
    sys.exit(f"NOT LEVEL: {bad}")
