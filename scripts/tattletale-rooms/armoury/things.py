"""The ten things to be in the armoury: each one mesh with one skin.

   ROOM_WORK=... blender -b -P things.py -- make [kind ...] | sheet | look | icons

As ../real/kinds.py, which does the work. Some begin as scans from Poly Haven
(sources.json, "kinds"); the rest are made here. The front is +z.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "real"))
sys.dont_write_bytecode = True

import bpy

if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)

import bmesh
from mathutils import Matrix, Vector

import kinds as K
from kinds import bend, brass, cloth, ell, loft, move, paint, scan, stuff, wood
from kit import B, apply, box, lathe, new_object, surface, tube

TAU = 2 * math.pi


@stuff
def steel(n, color=(0.34, 0.385, 0.45), rough=0.23, dent=0.002):
    """Beaten by hand and polished since: soft dents, fine scratches, and dark
    where no cloth gets in."""
    blotch = n.noise(9, 5, 0.6)
    fine = n.noise((160, 160, 30), 3, 0.6)
    k = n.ramp(blotch, (0.42, 0.0), (0.75, 0.8))
    c = n.mix(n.math("MULTIPLY", k, 0.55), color, (0.125, 0.13, 0.14))
    c = n.mix(n.math("MULTIPLY", n.worn(), 0.6), c, (0.62, 0.66, 0.72))
    g = n.add("ShaderNodeNewGeometry")
    deep = n.ramp(g.outputs["Pointiness"], (0.42, 1.0), (0.49, 0.0))
    c = n.mix(n.math("MULTIPLY", deep, 0.75), c, (0.06, 0.05, 0.042))
    r = n.math("ADD", rough, n.math("ADD", n.math("MULTIPLY", k, 0.2), n.math("MULTIPLY", fine, 0.09)))
    r = n.math("ADD", r, n.math("MULTIPLY", deep, 0.25))
    return n.done(c, r, 1.0, n.noise(13, 2, 0.4), dent)


@stuff
def dark(n):
    """Inside a helmet, where there is nobody."""
    return n.done((0.004, 0.004, 0.005), 0.95)


@stuff
def leather(n, color=(0.095, 0.042, 0.018)):
    a = n.noise(60, 4, 0.6)
    c = n.mix(n.ramp(a, (0.35, 0.4), (0.65, 0.0)), color, (0.02, 0.01, 0.006))
    return n.done(n.mix(n.math("MULTIPLY", n.worn(), 0.5), c, (0.3, 0.16, 0.08)), 0.55, 0, n.cells(190), 0.0007)


@stuff
def rope(n):
    return n.done(n.mix(n.ramp(n.noise(240, 3), (0.3, 0.0), (0.7, 1.0)), (0.33, 0.22, 0.11), (0.6, 0.45, 0.26)), 0.95, 0, n.wave(60, "DIAGONAL"), 0.0012)


@stuff
def hide(n):
    """A drum's skin."""
    a = n.noise(14, 5, 0.6)
    return n.done(n.ramp(a, (0.3, (0.52, 0.40, 0.24)), (0.7, (0.72, 0.60, 0.42))), 0.6, 0, n.noise(60, 4), 0.0006)


@stuff
def arms(n):
    """Quartered, red and cream with a gold cross, in paint that has seen use."""
    x = n.axis(0)
    z = n.axis(2)
    a = n.noise(30, 5, 0.65)
    wob = n.math("MULTIPLY", n.math("SUBTRACT", a, 0.5), 0.006)
    left = n.math("GREATER_THAN", n.math("ADD", x, wob), 0.0)
    top = n.math("GREATER_THAN", n.math("ADD", z, wob), 0.315)
    k = n.math("ABSOLUTE", n.math("SUBTRACT", left, top))
    c = n.mix(k, (0.36, 0.022, 0.016), (0.70, 0.58, 0.38))
    bar = n.math("MAXIMUM", n.math("LESS_THAN", n.math("ABSOLUTE", n.math("ADD", x, wob)), 0.019), n.math("LESS_THAN", n.math("ABSOLUTE", n.math("SUBTRACT", n.math("ADD", z, wob), 0.315)), 0.019))
    c = n.mix(bar, c, (0.60, 0.33, 0.055))
    chips = n.ramp(n.noise(46, 6, 0.7), (0.30, 1.0), (0.335, 0.0))
    c = n.mix(chips, c, (0.16, 0.085, 0.035))
    c = n.mix(n.ramp(n.noise(7, 4), (0.4, 0.35), (0.7, 0.0)), c, (0.05, 0.03, 0.02))
    return n.done(c, n.math("ADD", 0.42, n.math("MULTIPLY", chips, 0.3)), 0, n.math("SUBTRACT", a, chips), 0.0011)


@stuff
def chequer(n):
    """Purple and gold squares, woven."""
    s = 0.108
    x = n.math("FLOOR", n.math("DIVIDE", n.math("ADD", n.axis(0), 2 * s), s))
    z = n.math("FLOOR", n.math("DIVIDE", n.axis(2), s))
    k = n.math("FLOORED_MODULO", n.math("ADD", x, z), 2.0)
    a = n.noise(26, 4)
    c = n.mix(k, (0.115, 0.02, 0.15), (0.66, 0.40, 0.085))
    c = n.mix(n.ramp(a, (0.3, 0.35), (0.7, 0.0)), c, (0.03, 0.012, 0.02))
    t = n.math("ADD", n.wave(150, "X"), n.wave(150, "Z"))
    return n.done(c, 0.93, 0, n.math("ADD", n.math("MULTIPLY", t, 0.3), a), 0.0005)


OAK = ((0.05, 0.024, 0.011), (0.155, 0.082, 0.038))


def solid(o, thick, out=0.0):
    """Gives a sheet some thickness."""
    m = o.modifiers.new("s", "SOLIDIFY")
    m.thickness, m.offset = thick, out
    apply(o)
    return o


def rivets(at, r, mat):
    return [ell(p, (r, r, r), mat, seg=12, name="rivet") for p in at]


# ---------------------------------------------------------------------- shapes


def helm_parts(s=1.0, trim=None):
    """A closed helm with a beak of a visor. Its foot is at 0, it looks to +z."""
    S = steel()
    gold = trim or brass()
    out = []
    TAU_ = lambda a: math.sin(a)  # +1 at the front
    front = lambda a: max(0, math.sin(a))
    # The skull: a tall egg with a ridge over it from front to back.
    ridge = lambda a, k: 1 + k * (abs(math.sin(a)) ** 18)
    rings = []
    for y, r, z in ((0.0, 0.098, -0.004), (0.02, 0.094, -0.004), (0.06, 0.098, -0.006), (0.11, 0.112, -0.008), (0.16, 0.121, -0.01), (0.21, 0.121, -0.011), (0.25, 0.112, -0.012), (0.285, 0.094, -0.013), (0.312, 0.067, -0.013), (0.33, 0.034, -0.012), (0.338, 0.006, -0.012)):
        rings.append((y, 0, z, r * 0.93, r * 1.1, lambda a, y=y: ridge(a, 0.05 if y > 0.12 else 0.0)))
    out.append(loft(rings, S, 96, "skull"))
    # The neck: two lames that flare over the shoulders, and a gold edge.
    for y0, r0, r1 in ((0.0, 0.118, 0.1), (0.03, 0.108, 0.097)):
        out.append(loft([(y0, 0, -0.002, r0, r0 * 1.08), (y0 + 0.006, 0, -0.002, r0 * 0.985, r0 * 1.065), (y0 + 0.034, 0, -0.003, r1, r1 * 1.08)], S, 72, "lame", cap=False))
        solid(out[-1], 0.003)
    ring = [(0.119 * math.cos(a), 0.003, 0.129 * math.sin(a) - 0.002) for a in (TAU * i / 72 for i in range(72))]
    out.append(tube("trim", ring, 0.0045, gold, 8, closed=True))

    # The visor: a mask that comes to a beak, hinged at the temples.
    def mask(u, v):
        a = math.radians(-98 + 196 * u)
        y = 0.075 + 0.158 * v
        r = 0.1235 + 0.004 * math.sin(math.pi * v)
        beak = 0.062 * math.exp(-((v - 0.40) / 0.30) ** 2) * max(0, math.cos(a)) ** 5
        brow = 0.012 * math.exp(-((v - 0.80) / 0.09) ** 2) * max(0, math.cos(a)) ** 0.7
        flare = 1 + 0.02 * (1 - v) ** 3
        R = (r + beak + brow) * flare
        drop = -0.018 * (1 - abs(math.cos(a))) * (1 - v) * 0
        return (math.sin(a) * R * 0.955, y + drop, math.cos(a) * R * 1.085 - 0.01)

    out.append(solid(surface("visor", mask, 120, 46, S, face=(0, 0, 1)), 0.0035))
    # The edge it was turned over on, top and bottom.
    for v in (0.0, 1.0):
        out.append(tube("edge", [mask(i / 60, v) for i in range(61)], 0.0042, S, 8))
    # What he sees through: one long slit, left and right of the beak.
    D_ = dark()
    def slot(u0, u1, v, h, name):
        o = surface(name, lambda u, w: tuple(c * k for c, k in zip(mask(u0 + (u1 - u0) * u, v + h * (w - 0.5) * (1 - abs(u * 2 - 1) ** 6)), (1, 1, 1))), 18, 3, D_, face=(0, 0, 1))
        for p in o.data.vertices:
            p.co += p.normal * 0.0022
        return o
    for u0, u1 in ((0.285, 0.478), (0.522, 0.715)):
        out.append(slot(u0, u1, 0.72, 0.075, "slit"))
        rim = [mask(u0 - 0.008 + (u1 - u0 + 0.016) * i / 16, 0.765) for i in range(17)]
        out.append(tube("rim", rim, 0.0036, S, 8))
        rim = [mask(u0 - 0.008 + (u1 - u0 + 0.016) * i / 16, 0.672) for i in range(17)]
        out.append(tube("rim", rim, 0.0036, S, 8))
    # Breaths: little holes in the beak, in rows.
    for s_ in (-1, 1):
        for i in range(4):
            for j in range(3):
                u, v = 0.5 + s_ * (0.045 + 0.033 * i), 0.24 + 0.095 * j + 0.018 * i
                o = surface("hole", lambda p, q, u=u, v=v: mask(u + 0.0075 * math.cos(TAU * p) * q, v + 0.022 * math.sin(TAU * p) * q), 12, 2, D_, face=(0, 0, 1))
                for p in o.data.vertices:
                    p.co += p.normal * 0.0024
                out.append(o)
        out.append(ell((s_ * 0.1185, 0.19, -0.012), (0.01, 0.02, 0.02), gold, seg=24))
        out.append(ell((s_ * 0.128, 0.19, -0.012), (0.006, 0.008, 0.008), gold, seg=16))
    # The comb on top, and a gold band along the brow.
    comb = [(0, 0.20 + 0.148 * math.sin(t) + 0.004, -0.012 - 0.137 * math.cos(t)) for t in (0.25 + 2.35 * i / 30 for i in range(31))]
    out.append(tube("comb", comb, lambda t: 0.0035 + 0.0055 * math.sin(math.pi * t), S, 8))
    return out


def helmet():
    return helm_parts(), 1900


def shield():
    """A heater, a little bent round whoever held it, on a foot so that it stands."""
    wide, tall = 0.40, 0.50
    def edge(v):
        """Half as wide as it is, v from its foot to its top."""
        return (wide / 2) * (1 if v > 0.55 else math.sin(math.pi / 2 * (v / 0.55) ** 0.72))
    def face(u, v):
        x = (u * 2 - 1) * edge(max(0.002, v))
        y = 0.03 + tall * v
        z = 0.085 - 1.15 * x * x - 0.10 * (v - 0.55) ** 2 + 0.02 * v
        return (x, y, z)
    out = [solid(surface("face", face, 48, 60, arms(), face=(0, 0, 1)), 0.012, -1)]
    n = 30
    rim = [face(0, i / n) for i in range(n + 1)] + [face(i / 14, 1) for i in range(1, 14)] + [face(1, 1 - i / n) for i in range(n + 1)]
    S = steel()
    out.append(tube("rim", [(x, y, z - 0.005) for x, y, z in rim], 0.0095, S, 10, closed=True))
    out.append(ell((0, 0.315, 0.098), (0.034, 0.034, 0.022), S, seg=32))
    nails = [face(0.07, v) for v in (0.42, 0.6, 0.78, 0.93)] + [face(0.93, v) for v in (0.42, 0.6, 0.78, 0.93)] + [face(u, 0.955) for u in (0.3, 0.5, 0.7)]
    out += rivets([(x, y, z + 0.001) for x, y, z in nails], 0.0062, S)
    # Its stand, behind: two oak legs and a foot with a lip.
    W = wood(*OAK)
    out.append(box("foot", (-0.13, 0.13), (0, 0.03), (-0.1, 0.105), W, 0.006))
    out.append(box("lip", (-0.13, 0.13), (0.03, 0.05), (0.088, 0.105), W, 0.004))
    for s in (-1, 1):
        out.append(move(box("leg", (-0.012, 0.012), (0, 0.4), (-0.012, 0.012), W, 0.004), s * 0.09, 0.02, -0.085, rx=-17))
    out.append(box("rail", (-0.1, 0.1), (0.32, 0.345), (0.01, 0.03), W, 0.004))
    return out, 2200


def plates(x, turn, S, gold):
    """One leg of armour, from the toes to over the knee."""
    out = []
    # The foot: bands that overlap towards a pointed toe.
    n = 6
    for i in range(n):
        a = i / n
        z0 = -0.025 + 0.165 * a
        r = 0.05 * (1 - 0.35 * a**1.6)
        h = 0.088 * (1 - a) ** 0.8 + 0.036
        def f(u, v, z0=z0, r=r, h=h):
            t = math.pi * (u * 1.10 - 0.05)
            k = 1 + 0.05 * (1 - v)
            return (math.cos(t) * r * k, max(0.004, math.sin(t) * h * k), z0 + 0.042 * v + 0.012 * math.sin(t) * v)
        out.append(solid(surface("sabaton", f, 24, 4, S, face=(0, 1, 0)), 0.003))
    out.append(ell((0, 0.022, 0.15), (0.031, 0.022, 0.05), S, seg=32, rot=(-4, 0, 0)))
    out.append(box("sole", (-0.045, 0.045), (0.0, 0.008), (-0.07, 0.15), leather(), 0.003))
    out.append(ell((0, 0.045, -0.035), (0.044, 0.05, 0.042), S, seg=32))
    # The shin, with a keel down its front, and the knee.
    keel = lambda a: 1 + 0.13 * max(0, math.sin(a)) ** 9
    out.append(loft([(0.065, 0, -0.02, 0.046, 0.05, keel), (0.075, 0, -0.02, 0.041, 0.046, keel), (0.11, 0, -0.018, 0.038, 0.043, keel), (0.18, 0, -0.02, 0.047, 0.053, keel), (0.25, 0, -0.021, 0.054, 0.06, keel), (0.31, 0, -0.016, 0.052, 0.057, keel), (0.345, 0, -0.012, 0.055, 0.058, keel)], S, 64, "greave"))
    for y in (0.078, 0.335):
        ring = [(0.05 * math.cos(a) * (0.94 if y < 0.2 else 1.17), y, 0.055 * math.sin(a) * (0.94 if y < 0.2 else 1.22) - 0.014) for a in (TAU * i / 48 for i in range(48))]
        out.append(tube("trim", ring, 0.0042, gold, 8, closed=True))
    out.append(ell((0, 0.385, 0.004), (0.062, 0.058, 0.066), S, seg=40))
    out.append(loft([(0.35, 0, -0.008, 0.066, 0.07), (0.363, 0, -0.006, 0.061, 0.066)], S, 56, "lame", cap=False))
    out.append(loft([(0.408, 0, -0.008, 0.061, 0.066), (0.424, 0, -0.01, 0.067, 0.071)], S, 56, "lame", cap=False))
    for q in out[-2:]:
        solid(q, 0.003)
    out.append(loft([(0.40, 0, -0.01, 0.055, 0.06), (0.45, 0, -0.012, 0.061, 0.066), (0.50, 0, -0.012, 0.068, 0.073), (0.512, 0, -0.012, 0.074, 0.079), (0.512, 0, -0.012, 0.066, 0.071), (0.44, 0, -0.012, 0.05, 0.055)], S, 56, "cuisse"))
    sx = 1 if x > 0 else -1
    # A round guard at the side of the knee, close to it: nothing to see in behind.
    out.append(ell((sx * 0.056, 0.385, -0.018), (0.019, 0.05, 0.047), S, seg=32))
    out.append(ell((sx * 0.0745, 0.385, -0.018), (0.005, 0.011, 0.011), gold, seg=16))
    return [move(o, x, 0, 0, ry=turn) for o in out]


def greaves():
    """A pair of armour legs with nobody in them."""
    S, gold = steel(), brass()
    hole = []
    for x in (-0.082, 0.082):
        hole.append(loft([(0.44, x, -0.012, 0.05, 0.055), (0.445, x, -0.012, 0.052, 0.057)], dark(), 40, "hole"))
    return plates(-0.082, -5, S, gold) + plates(0.082, 5, S, gold) + hole, 2300


def goblet():
    return [scan("brass_goblets", 1.35, 0, ["goblet_02"])], 1700


def drum():
    """A field drum: a painted shell, two hoops, and rope from one to the other."""
    R, T = 0.175, 0.36
    red = paint((0.30, 0.022, 0.016), 0.38)
    cream = paint((0.66, 0.54, 0.34), 0.42)
    out = [loft([(0.02, 0, 0, R, R), (T - 0.02, 0, 0, R, R)], red, 72, "shell")]
    pts = []
    n = 10
    # A row of cream diamonds round its middle.
    for i in range(n):
        a = TAU * (i + 0.5) / n
        def dia(u, v, a=a):
            p, q = u * 2 - 1, v * 2 - 1
            g, h = (p + q) / 2, (q - p) / 2
            b = a + g * 0.29
            return (math.cos(b) * (R + 0.0012), T / 2 + h * 0.085, math.sin(b) * (R + 0.0012))
        out.append(surface("dia", dia, 6, 6, cream, face=(math.cos(a), 0, math.sin(a))))
    W = wood(*OAK)
    for y in (0.022, T - 0.022):
        out.append(loft([(y - 0.022, 0, 0, R + 0.004, R + 0.004), (y - 0.02, 0, 0, R + 0.013, R + 0.013), (y + 0.02, 0, 0, R + 0.013, R + 0.013), (y + 0.022, 0, 0, R + 0.004, R + 0.004)], W, 72, "hoop"))
    out.append(loft([(T - 0.004, 0, 0, R + 0.002, R + 0.002), (T + 0.003, 0, 0, R - 0.004, R - 0.004), (T + 0.0035, 0, 0, 0.001, 0.001)], hide(), 72, "skin"))
    for i in range(n * 2):
        a, b = TAU * i / (n * 2), TAU * (i + 1) / (n * 2)
        ya, yb = (0.045, T - 0.045) if i % 2 == 0 else (T - 0.045, 0.045)
        m = 7
        out.append(tube("rope", [(math.cos(a + (b - a) * k / m) * (R + 0.008), ya + (yb - ya) * k / m, math.sin(a + (b - a) * k / m) * (R + 0.008)) for k in range(m + 1)], 0.0042, rope(), 7))
    L = leather()
    for i in range(n):
        a = TAU * (i * 2 + 1) / (n * 2)
        out.append(ell((math.cos(a) * (R + 0.011), T - 0.085, math.sin(a) * (R + 0.011)), (0.011, 0.02, 0.011), L, seg=14))
    # A pair of sticks across the top.
    for s in (-1, 1):
        o = tube("stick", [(-0.15, 0, 0), (0.12, 0, 0), (0.15, 0, 0)], lambda t: 0.0065 - 0.0025 * t, W, 10)
        move(o, 0, T + 0.0105 + (0.006 if s > 0 else 0), 0.02 * s, ry=22 * s + 30)
        k = ell((0.15, 0, 0), (0.012, 0.0085, 0.0085), W, seg=16)
        move(k, 0, T + 0.0105 + (0.006 if s > 0 else 0), 0.02 * s, ry=22 * s + 30)
        out += [o, k]
    return out, 1700


def barrel():
    """A scan, on a turned shell of our own: its staves are boards that don't
    touch, and thinning those out tears them to triangles with night between."""
    o = scan("wine_barrel_01", 0.84)
    o.data.transform(Matrix.Translation((0, -0.0055, 0)))  # the bung had pushed it off the middle
    side = [
        (0.2525, 0.0), (0.2540, 0.0125), (0.2572, 0.0140), (0.2640, 0.0505), (0.2628, 0.0520), (0.2695, 0.0885),
        (0.2727, 0.0900), (0.2770, 0.1125), (0.2755, 0.1140), (0.2829, 0.1510), (0.2905, 0.1880), (0.2953, 0.2135),
        (0.2990, 0.2150), (0.3042, 0.2510), (0.3022, 0.2525), (0.3070, 0.2900), (0.3100, 0.3200), (0.3117, 0.3660),
        (0.3100, 0.4120), (0.3070, 0.4410), (0.3017, 0.4835), (0.3040, 0.4855), (0.2990, 0.5135), (0.2952, 0.5200),
        (0.2905, 0.5430), (0.2828, 0.5810), (0.2755, 0.6175), (0.2772, 0.6195), (0.2728, 0.6405), (0.2702, 0.6425),
        (0.2624, 0.6820), (0.2636, 0.6840), (0.2572, 0.7180), (0.2546, 0.7195), (0.2530, 0.7300), (0.2510, 0.7318),
        (0.2385, 0.7318), (0.2355, 0.7270), (0.2310, 0.7030), (0.0001, 0.7030),
    ]
    W = wood(*OAK)
    bung = lambda r: move(lathe("bung", [(r, 0.3), (r, 0.3222), (r - 0.0015, 0.3236), (0.0001, 0.3236)], W, seg=12), 0.0019, 0.366, 0, rx=90)
    # Whatever is seen between two boards is more of the barrel.
    back = lathe("back", [(r - 0.006, y) for r, y in side[:35]] + [(0.236, 0.700), (0.0001, 0.700)], wood((0.012, 0.006, 0.003), (0.03, 0.015, 0.008)), seg=72)
    return [o, back], 9999, [lathe("shell", side, W, seg=40), bung(0.0232)]


def banner():
    """A swallow-tailed flag of purple and gold squares, on a stand."""
    W, gold = wood(*OAK), brass()
    T = 1.52
    out = [tube("pole", [(0, 0.05, 0), (0, T, 0)], 0.013, W, 14)]
    for r in (0, 90):
        out.append(move(box("foot", (-0.16, 0.16), (0.0, 0.036), (-0.024, 0.024), W, 0.008), ry=r + 45))
    out.append(lathe("boss", [(0.045, 0.036), (0.04, 0.05), (0.024, 0.066), (0.018, 0.1), (0.013, 0.11)], W, seg=24))
    out.append(lathe("finial", [(0.0001, T - 0.012), (0.018, T - 0.008), (0.02, T), (0.011, T + 0.01), (0.021, T + 0.026), (0.023, T + 0.04), (0.012, T + 0.062), (0.0001, T + 0.086)], gold, seg=24))
    y = T - 0.065
    out.append(tube("bar", [(-0.185, y, 0.018), (0.185, y, 0.018)], 0.0085, W, 12))
    for s in (-1, 1):
        out.append(ell((s * 0.192, y, 0.018), (0.015, 0.015, 0.015), gold, seg=20))
        out.append(tube("cord", [(s * 0.17, y + 0.006, 0.018), (0, T - 0.01, 0.01)], 0.003, rope(), 6))
    w, h = 0.324, 0.864
    def flag(u, v):
        x = (u - 0.5) * w
        fork = 0.17 * max(0, 1 - abs(u * 2 - 1)) * max(0, (v - 0.55) / 0.45)
        yy = y - 0.006 - h * v + fork
        fold = 0.014 * math.sin(u * 7.5 + 0.7) * (0.25 + v) + 0.006 * math.sin(u * 17) * v
        return (x, yy, 0.03 + fold + 0.02 * v * v)
    out.append(solid(surface("flag", flag, 44, 70, chequer(), face=(0, 0, 1)), 0.0045))
    hem = [flag(0, i / 20) for i in range(21)] + [flag(i / 24, 1) for i in range(1, 24)] + [flag(1, 1 - i / 20) for i in range(21)]
    out.append(tube("fringe", hem, 0.0052, cloth((0.62, 0.38, 0.09)), 7))
    return out, 1500


def lute():
    """Upright in a little stand, its face to the room."""
    pale = wood((0.28, 0.15, 0.06), (0.52, 0.31, 0.13), 2, 0.3)
    rib = wood((0.10, 0.032, 0.012), (0.27, 0.10, 0.035), 2, 0.22)
    black = wood((0.008, 0.006, 0.005), (0.022, 0.016, 0.012), 2, 0.25)
    out = []
    def half(y):
        """Half as wide as a pear, y from its foot."""
        t = max(0, min(1, y / 0.37))
        return 0.128 * math.sin(math.pi * t**0.72) ** 0.72 * (1 - 0.18 * t) + 0.018 * t
    y0 = 0.05
    n = 30
    face = lambda u, v: ((u * 2 - 1) * half(0.372 * v), y0 + 0.372 * v, 0.0)
    out.append(surface("front", lambda u, v: (*face(u, v)[:2], 0.002), 24, 40, pale, face=(0, 0, 1)))
    ribs = 9
    def back(u, v):
        a = math.pi * u
        k = 1 - 0.035 * (1 - abs(math.sin(a * ribs)) ** 0.5)
        r = half(0.372 * v)
        return (-math.cos(a) * r, y0 + 0.372 * v, -math.sin(a) * r * 0.92 * k)
    out.append(surface("back", back, 72, 36, rib, face=(0, 0, -1)))
    out.append(tube("edge", [face(0, i / n) for i in range(n + 1)], 0.0035, black, 8))
    out.append(tube("edge", [face(1, i / n) for i in range(n + 1)], 0.0035, black, 8))
    # The rose, and the bridge.
    out.append(surface("rose", lambda u, v: (math.cos(TAU * u) * 0.036 * v, y0 + 0.215 + math.sin(TAU * u) * 0.036 * v, 0.0028), 36, 3, dark(), face=(0, 0, 1)))
    for i in range(6):
        a = math.pi * i / 6
        out.append(tube("rose", [(math.cos(a) * 0.035, y0 + 0.215 + math.sin(a) * 0.035, 0.0045), (-math.cos(a) * 0.035, y0 + 0.215 - math.sin(a) * 0.035, 0.0045)], 0.0022, pale, 6))
    for r in (0.018, 0.037):
        out.append(tube("rose", [(math.cos(a) * r, y0 + 0.215 + math.sin(a) * r, 0.0045) for a in (TAU * i / 30 for i in range(30))], 0.0026, pale if r < 0.03 else black, 6, closed=True))
    out.append(box("bridge", (-0.05, 0.05), (y0 + 0.066, y0 + 0.08), (0.002, 0.012), black, 0.003))
    out.append(box("neck", (-0.021, 0.021), (y0 + 0.3, 0.70), (-0.02, 0.007), black, 0.005))
    head = box("head", (-0.02, 0.02), (0, 0.155), (-0.011, 0.011), rib, 0.004)
    out.append(move(head, 0, 0.692, -0.006, rx=-58))
    for i in range(5):
        for s in (-1, 1):
            o = tube("peg", [(s * 0.018, 0.02 + 0.027 * i, 0), (s * 0.045, 0.02 + 0.027 * i, 0)], 0.0048, black, 6)
            out.append(move(o, 0, 0.692, -0.006, rx=-58))
            o = ell((s * 0.05, 0.02 + 0.027 * i, 0), (0.010, 0.0052, 0.0085), black, seg=8)
            out.append(move(o, 0, 0.692, -0.006, rx=-58))
    for i in range(6):
        x = (i - 2.5) * 0.0062
        out.append(tube("string", [(x * 1.7, y0 + 0.074, 0.013), (x, 0.695, 0.0105)], 0.0011, cloth((0.75, 0.66, 0.48)), 5))
    # Its stand.
    W = wood(*OAK)
    out.append(box("foot", (-0.105, 0.105), (0, 0.022), (-0.125, 0.05), W, 0.006))
    for s in (-1, 1):
        out.append(tube("arm", bend([(s * 0.075, 0.015, 0.0), (s * 0.085, 0.06, 0.01), (s * 0.108, 0.1, 0.022), (s * 0.113, 0.13, 0.035)], 10), 0.008, W, 9))
    out.append(box("post", (-0.014, 0.014), (0.015, 0.42), (-0.128, -0.106), W, 0.004))
    return out, 3400


def lantern():
    return [scan("wooden_lantern_01", 1.0)], 2600


def jug():
    """A pewter jug with a lid, as they had for cider."""
    P = steel((0.37, 0.365, 0.35), 0.33, 0.0022)
    prof = [(0.0001, 0.0), (0.062, 0.0), (0.066, 0.006), (0.06, 0.014), (0.064, 0.022), (0.082, 0.055), (0.089, 0.09), (0.083, 0.125), (0.064, 0.16), (0.05, 0.185), (0.048, 0.2), (0.056, 0.222), (0.06, 0.23), (0.058, 0.234)]
    # The lip it pours from is its neck, pulled out to the front.
    lip = lambda a, t: 1 + 0.62 * max(0, math.sin(a)) ** 22 * max(0, (t - 0.68) / 0.32) ** 1.3
    out = [lathe("body", prof + [(0.0001, 0.233)], P, seg=96, ripple=lambda a, t: lip(a, t * 14 / 13))]
    for y, r in ((0.09, 0.0905), (0.166, 0.0625), (0.014, 0.064)):
        out.append(tube("band", [(r * math.cos(a), y, r * math.sin(a)) for a in (TAU * i / 56 for i in range(56))], 0.0034, P, 8, closed=True))
    out.append(lathe("lid", [(0.061, 0.232), (0.061, 0.238), (0.05, 0.25), (0.026, 0.262), (0.01, 0.266), (0.009, 0.272), (0.014, 0.281), (0.009, 0.291), (0.0001, 0.294)], P, seg=56))
    hand = bend([(0, 0.226, -0.05), (0, 0.236, -0.088), (0, 0.205, -0.126), (0, 0.145, -0.136), (0, 0.085, -0.112), (0, 0.06, -0.082)], 22)
    out.append(tube("hand", hand, lambda t: 0.0095 - 0.003 * t, P, 12))
    out.append(ell((0, 0.25, -0.07), (0.008, 0.016, 0.006), P, seg=16, rot=(-18, 0, 0)))
    return out, 2800


MAKE = {
    "helmet": (helmet, 2), "shield": (shield, 2), "greaves": (greaves, 2), "goblet": (goblet, 1), "drum": (drum, 1),
    "barrel": (barrel, 2), "banner": (banner, 1), "lute": (lute, 1), "lantern": (lantern, 1), "jug": (jug, 1),
}


def use(kinds):
    # As many across as down: on a sheet that isn't square the bumps lean wrong.
    kinds.MAKE, kinds.COLS, kinds.ROWS = MAKE, 5, 5
    kinds.UNDER = {"shield"}


if __name__ == "__main__":
    use(K)
    K.run(sys.argv[sys.argv.index("--") + 1 :])
