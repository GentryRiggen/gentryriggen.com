"""Bones, who is a T. rex and a puppy: every bone of him, sculpted.

   blender -b -P bones.py -- make [bone ...]     casts them finely and bakes them down
   blender -b -P bones.py -- sheet               all on one sheet, and bones.json
   blender -b -P bones.py -- look [camera]       him, put together, as a check

Each bone is made with the joint it hangs from at 0. bones.json is how he is put
together (components/tattletale/inside/places/museum/bones moves him). His head
and feet are far too big for him and his eyes are large: that is what makes him
a puppy. He is modelled from drawings of the real animal: which holes there are
in a skull, and which bone hangs from which, is right.
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "../real"))
sys.dont_write_bytecode = True
# His own working folder in the room's, or his sheet would lie over the things'.
ROOM = os.environ["ROOM_WORK"]
os.environ["ROOM_WORK"] = os.path.join(ROOM, "bones")
for d in ("tex", "out", "kinds", "prev"):
    os.makedirs(os.path.join(ROOM, "bones", d), exist_ok=True)
if not os.path.exists(os.path.join(ROOM, "bones/tex/atlas.json")):
    open(os.path.join(ROOM, "bones/tex/atlas.json"), "w").write("{}")

import bpy

if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)

import numpy as np
from mathutils import Matrix, Vector

import kinds as K
from clay import *
from kit import B, WORK

OLD = ((9, 0.004), (31, 0.0016), (90, 0.0007))


@K.stuff
def bone(n, pale=(0.60, 0.455, 0.28), deep=(0.20, 0.118, 0.055)):
    """Old bone: honey where it has been dusted, brown in every dip."""
    a = n.noise(7, 5, 0.6, 0.6)
    b = n.noise((60, 60, 22), 5, 0.65, 0.4)
    c = n.ramp(a, (0.30, tuple(v * 0.72 for v in pale)), (0.55, pale), (0.78, tuple(min(1, v * 1.22) for v in pale)))
    c = n.mix(n.ramp(b, (0.36, 0.55), (0.52, 0.0)), c, deep)
    ao = n.add("ShaderNodeAmbientOcclusion", samples=12)
    ao.inputs["Distance"].default_value = 0.075
    c = n.mix(n.ramp(ao.outputs[1], (0.25, 1.0), (0.82, 0.0)), c, deep)
    c = n.mix(n.math("MULTIPLY", n.worn(), 0.5), c, (0.80, 0.69, 0.50))
    # Hairlines, as in anything this old.
    v = n.add("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE")
    n.t.links.new(n.scaled((13, 13, 7)), v.inputs["Vector"])
    crack = n.ramp(v.outputs[0], (0.0, 1.0), (0.018, 0.0))
    crack = n.math("MULTIPLY", crack, n.ramp(n.noise(5, 2), (0.5, 0.0), (0.62, 1.0)))
    c = n.mix(n.math("MULTIPLY", crack, 0.75), c, (0.07, 0.04, 0.02))
    r = n.math("ADD", 0.44, n.math("MULTIPLY", b, 0.28))
    h = n.math("SUBTRACT", n.math("ADD", n.math("MULTIPLY", b, 0.7), n.math("MULTIPLY", n.noise(210, 3), 0.25)), crack)
    return n.done(c, r, 0, h, 0.0022)


@K.stuff
def tooth(n):
    y = n.noise((40, 40, 12), 4)
    c = n.ramp(y, (0.3, (0.55, 0.40, 0.22)), (0.7, (0.82, 0.70, 0.48)))
    return n.done(c, 0.24, 0, y, 0.0006)


# ------------------------------------------------------------------- the skull


def loft_z(zs, top, bot, wide_top, wide_bot, power=2.6):
    """A long shape by its outlines: seen from the side, and from above."""
    T, D, U, W = (along(zs, v) for v in (top, bot, wide_top, wide_bot))

    def f(x, y, z):
        t, d = T(z), D(z)
        m, hy = (t + d) / 2, np.maximum((t - d) / 2, 0.004)
        k = np.clip((y - d) / (t - d), 0, 1)
        k = k * k * (3 - 2 * k)
        hx = np.maximum(W(z) + (U(z) - W(z)) * k, 0.004)
        q = ((np.abs(x) / hx) ** power + (np.abs(y - m) / hy) ** power) ** (1 / power)
        s = (q - 1) * np.minimum(hx, hy)
        e = np.maximum(zs[0] - z, z - zs[-1])
        return np.maximum(s, e)

    return f


Z = [-0.02, 0.06, 0.16, 0.28, 0.40, 0.52, 0.66, 0.80, 0.90, 0.955, 0.985]


def hull(grow=0.0):
    return loft_z(
        Z,
        [v + grow for v in (0.095, 0.155, 0.178, 0.185, 0.162, 0.140, 0.124, 0.110, 0.085, 0.045, 0.0)],
        [v - grow for v in (-0.02, -0.085, -0.115, -0.120, -0.108, -0.098, -0.094, -0.098, -0.095, -0.078, -0.04)],
        [v + grow for v in (0.05, 0.10, 0.125, 0.125, 0.090, 0.066, 0.058, 0.056, 0.050, 0.036, 0.01)],
        [v + grow for v in (0.09, 0.170, 0.205, 0.198, 0.168, 0.138, 0.116, 0.104, 0.086, 0.055, 0.015)],
    )


def port(z, y, hz, hy, tip=0, power=2.3):
    """A hole from side to side: as far off as it is, seen from the side."""
    c, s = math.cos(math.radians(tip)), math.sin(math.radians(tip))

    def f(_x, yy, zz):
        a, b = zz - z, yy - y
        u, v = a * c + b * s, -a * s + b * c
        q = ((np.abs(u) / hz) ** power + (np.abs(v) / hy) ** power) ** (1 / power)
        return (q - 1) * min(hz, hy)

    return f


PORTS = [
    port(0.335, 0.052, 0.062, 0.070, -8),  # his eye: round and large
    port(0.505, 0.020, 0.074, 0.056, -16, 2.0),  # in front of it
    port(0.632, 0.008, 0.026, 0.022, -10),
    port(0.872, 0.018, 0.046, 0.027, -32),  # his nose
    port(0.175, 0.015, 0.036, 0.074, 12),  # behind it, where the jaw's muscle went
]


def skull_bone():
    shell = cut(hull(), hull(-0.019), k=0.004)
    only_out = lambda x, y, z: 0.028 - np.abs(x)
    holes = [both(p, only_out, 0.002) for p in PORTS]
    # Two more in the top of his head.
    holes.append(mirror(ell((0.066, 0.17, 0.135), (0.036, 0.06, 0.05))))
    # Open behind and below, for his neck and his jaw.
    holes.append(ell((0, -0.13, 0.17), (0.115, 0.085, 0.17)))
    holes.append(ell((0, -0.125, 0.56), (0.075, 0.05, 0.27)))
    f = cut(shell, *holes, k=0.008)
    # Every hole has a thicker rim.
    rims = []
    for p, r in zip(PORTS, (0.013, 0.010, 0.006, 0.009, 0.010)):
        on = hull(0.001)
        rims.append(lambda x, y, z, p=p, r=r, on=on: np.sqrt(on(x, y, z) ** 2 + (p(x, y, z) - r * 0.4) ** 2) - r)
    parts = [
        f,
        *rims,
        # The brow: a soft knob over each eye, not a frown.
        mirror(ell((0.104, 0.158, 0.325), (0.038, 0.026, 0.062))),
        mirror(rod((0.110, 0.162, 0.27), (0.078, 0.150, 0.44), 0.023, 0.016)),
        # Cheekbone, and the corner the jaw hangs from.
        mirror(chain([(0.168, -0.085, 0.42), (0.205, -0.088, 0.30), (0.205, -0.085, 0.16), (0.182, -0.098, 0.075)], [0.016, 0.022, 0.024, 0.032], 0.02)),
        mirror(rod((0.182, -0.09, 0.07), (0.135, 0.10, 0.05), 0.024, 0.022)),
        # Across the back of his head, a crest.
        mirror(chain([(0.0, 0.158, 0.035), (0.085, 0.140, 0.02), (0.145, 0.075, 0.035)], [0.022, 0.021, 0.018], 0.02)),
        ell((0, 0.03, 0.02), (0.07, 0.055, 0.034)),
        ell((0, 0.0, -0.012), (0.033, 0.030, 0.034)),
        # The gum line, for his teeth to stand in.
        mirror(chain([(0.157, -0.103, 0.40), (0.126, -0.096, 0.56), (0.106, -0.096, 0.74), (0.080, -0.094, 0.88), (0.030, -0.078, 0.955)], [0.017, 0.019, 0.019, 0.018, 0.016], 0.02)),
    ]
    # Bumps down his nose.
    for i, (z, x, r) in enumerate(((0.46, 0.0, 0.022), (0.53, 0.014, 0.019), (0.60, -0.012, 0.020), (0.67, 0.010, 0.018), (0.74, -0.006, 0.019), (0.81, 0.006, 0.015))):
        y = float(along(Z, (0.095, 0.155, 0.178, 0.185, 0.162, 0.140, 0.124, 0.110, 0.085, 0.045, 0.0))(np.array([z]))[0])
        parts.append(ell((x, y - 0.004, z), (r * 1.5, r * 0.75, r * 1.7)))
    return rough(union(*parts, k=0.016), (11, 0.0035), (34, 0.0018), (95, 0.0008))


def teeth(way, rows):
    """Each a little different, and blunt: nobody is bitten here."""
    r = np.random.default_rng(3)
    fs = []
    for x, y, z, long, fat in rows:
        lean = r.uniform(-0.006, 0.006)
        a = (x, y - way * 0.012, z)
        m = (x * 0.99, y + way * long * 0.55, z - 0.004 + lean * 0.5)
        b = (x * 0.965, y + way * long, z - 0.016 + lean)
        fs += [rod(a, m, fat, fat * 0.84), rod(m, b, fat * 0.84, fat * 0.3)]
    return mirror(union(*fs, k=0.004))


def upper_teeth():
    X = along([0.40, 0.56, 0.74, 0.88, 0.955], [0.157, 0.126, 0.106, 0.080, 0.032])
    Y = along([0.40, 0.56, 0.74, 0.88, 0.955], [-0.112, -0.106, -0.106, -0.103, -0.088])
    rows = []
    for z, long in zip((0.40, 0.452, 0.506, 0.56, 0.616, 0.672, 0.728, 0.784, 0.838, 0.886, 0.926), (0.026, 0.036, 0.046, 0.052, 0.056, 0.058, 0.054, 0.046, 0.040, 0.036, 0.032)):
        q = np.array([z])
        rows.append((float(X(q)[0]), float(Y(q)[0]), z, long, 0.0098 + long * 0.075))
    rows.append((0.014, -0.082, 0.957, 0.028, 0.0105))
    return teeth(-1, rows)


# The jaw hangs from (0, -0.09, 0.07) of the skull.
JAW = (0, -0.095, 0.07)


def jaw_bone():
    mid = along([-0.06, 0.05, 0.20, 0.40, 0.60, 0.78, 0.86], [0.176, 0.176, 0.160, 0.122, 0.092, 0.058, 0.028])
    top = along([-0.06, 0.02, 0.12, 0.24, 0.40, 0.60, 0.78, 0.87], [0.006, 0.020, 0.052, 0.022, -0.012, -0.022, -0.020, -0.030])
    bot = along([-0.06, 0.02, 0.12, 0.24, 0.40, 0.60, 0.78, 0.87], [-0.035, -0.066, -0.098, -0.108, -0.100, -0.094, -0.090, -0.072])

    def ramus(x, y, z):
        t, d = top(z), bot(z)
        hy, hx = np.maximum((t - d) / 2, 0.004), 0.021
        q = ((np.abs(x - mid(z)) / hx) ** 2.3 + (np.abs(y - (t + d) / 2) / hy) ** 2.6) ** (1 / 2.4)
        return np.maximum((q - 1) * hx, np.maximum(-0.065 - z, z - 0.872))

    f = cut(mirror(ramus), port(0.215, -0.045, 0.034, 0.018, 10), k=0.008)
    chin = ell((0, -0.054, 0.845), (0.052, 0.032, 0.040))
    lip = mirror(chain([(0.120, -0.018, 0.41), (0.092, -0.026, 0.60), (0.060, -0.026, 0.77), (0.024, -0.034, 0.85)], [0.014, 0.016, 0.016, 0.015], 0.02))
    knob = mirror(ell((0.176, 0.0, -0.01), (0.026, 0.022, 0.034)))
    return rough(union(f, chin, lip, knob, k=0.018), (11, 0.003), (34, 0.0016), (95, 0.0008))


def lower_teeth():
    X = along([0.40, 0.60, 0.77, 0.85], [0.121, 0.091, 0.060, 0.026])
    Y = along([0.40, 0.60, 0.77, 0.85], [-0.006, -0.012, -0.012, -0.020])
    rows = []
    for z, long in zip((0.405, 0.462, 0.520, 0.576, 0.632, 0.688, 0.742, 0.792, 0.834), (0.020, 0.028, 0.034, 0.038, 0.038, 0.036, 0.034, 0.032, 0.028)):
        q = np.array([z])
        rows.append((float(X(q)[0]), float(Y(q)[0]), z, long, 0.0094 + long * 0.07))
    return teeth(1, rows)


# ------------------------------------------------------------- along his back


def spool(r, l, waist=0.72, y=0.0):
    """The round middle of a vertebra, hollow at the sides."""

    def f(x, y_, z):
        t = np.clip(np.abs(z) / l, 0, 1)
        q = np.sqrt(x * x + ((y_ - y) * 1.05) ** 2)
        return np.maximum(q - r * (waist + (1 - waist) * t**2.2), np.abs(z) - l) * 0.9

    return f


def neck():
    f = union(
        spool(0.046, 0.046),
        ell((0, 0.052, -0.002), (0.040, 0.030, 0.040)),
        rod((0, 0.065, -0.004), (0, 0.118, -0.020), 0.020, 0.017, ((1, 0, 0), 0.62)),
        mirror(rod((0.03, 0.048, 0.004), (0.078, 0.068, 0.046), 0.016, 0.014)),
        mirror(rod((0.03, 0.050, -0.006), (0.076, 0.080, -0.046), 0.016, 0.015)),
        mirror(rod((0.035, -0.014, 0.010), (0.078, -0.036, -0.004), 0.015, 0.012)),
        mirror(rod((0.078, -0.036, 0.000), (0.084, -0.062, -0.092), 0.011, 0.004)),
        k=0.018,
    )
    return rough(cut(f, rod((0, 0.046, -0.2), (0, 0.046, 0.2), 0.014)), *OLD)


def back():
    f = union(
        spool(0.053, 0.054),
        ell((0, 0.060, 0.0), (0.038, 0.032, 0.042)),
        rod((0, 0.07, 0.0), (0, 0.205, -0.030), 0.036, 0.034, ((1, 0, 0), 0.34)),
        ell((0, 0.214, -0.032), (0.019, 0.018, 0.038)),
        mirror(rod((0.02, 0.070, 0.0), (0.118, 0.096, -0.010), 0.022, 0.016, ((0, 1, 0), 0.7))),
        mirror(rod((0.016, 0.076, 0.02), (0.028, 0.088, 0.062), 0.016, 0.013)),
        mirror(rod((0.016, 0.082, -0.02), (0.028, 0.094, -0.060), 0.016, 0.013)),
        k=0.018,
    )
    return rough(cut(f, rod((0, 0.056, -0.2), (0, 0.056, 0.2), 0.014)), *OLD)


def rib():
    """One: the other side is the same one, the other way about."""
    c = curve([(0.072, 0.080, 0.0), (0.150, 0.070, -0.012), (0.232, -0.020, -0.030), (0.268, -0.170, -0.050), (0.258, -0.330, -0.060), (0.210, -0.470, -0.052), (0.150, -0.545, -0.036)], 16)
    rs = [0.015, 0.018, 0.018, 0.018, 0.0175, 0.017, 0.0165, 0.016, 0.0155, 0.015, 0.0145, 0.0145, 0.014, 0.0145, 0.016, 0.018, 0.019]
    f = union(chain(c, rs, 0.012, ((1, 0.15, 0.1), 0.66)), rod((0.135, 0.072, -0.008), (0.056, 0.006, 0.004), 0.015, 0.013), k=0.016)
    return rough(f, (14, 0.0028), (60, 0.0012))


def tail():
    f = union(
        spool(0.046, 0.056),
        ell((0, 0.048, 0.0), (0.030, 0.026, 0.040)),
        rod((0, 0.055, -0.004), (0, 0.128, -0.040), 0.026, 0.022, ((1, 0, 0), 0.45)),
        mirror(rod((0.02, 0.018, 0.0), (0.100, 0.014, -0.022), 0.020, 0.013, ((0, 1, 0), 0.7))),
        mirror(rod((0.012, 0.062, 0.02), (0.020, 0.072, 0.064), 0.013, 0.010)),
        # And one that hangs below.
        rod((0, -0.040, -0.044), (0, -0.140, -0.078), 0.021, 0.023, ((1, 0, 0), 0.5)),
        k=0.018,
    )
    return rough(f, *OLD)


def tip():
    f = union(spool(0.040, 0.058, 0.62), ell((0, 0.028, 0.0), (0.018, 0.022, 0.036)), mirror(rod((0, 0.026, 0.03), (0.012, 0.034, 0.08), 0.010, 0.007)), k=0.016)
    return rough(f, *OLD)


# --------------------------------------------------------------------- limbs


def hips():
    """The great fan of bone over his legs. His hip joints are at y 0."""
    top = curve([(0.088, 0.110, -0.340), (0.090, 0.205, -0.235), (0.094, 0.255, -0.06), (0.100, 0.255, 0.12), (0.108, 0.190, 0.250), (0.112, 0.085, 0.300)], 14)
    fan = []
    for p in top:
        fan.append(rod((0.092, 0.035, p[2] * 0.22), p, 0.044, 0.030, ((1, 0, 0), 0.42)))
    f = union(
        *fan,
        chain(top, [0.021] * 15, 0.02),
        # Round the joint, a thick ring.
        rod((0.085, 0.0, 0.0), (0.135, 0.0, 0.0), 0.070, 0.062),
        k=0.03,
    )
    f = cut(f, rod((0.105, -0.006, 0.0), (0.30, -0.006, 0.0), 0.046, 0.05), k=0.01)
    down = union(
        # To the front and down, with a boot on the end; and to the back.
        chain(curve([(0.094, -0.03, 0.045), (0.070, -0.20, 0.115), (0.026, -0.40, 0.170), (0.014, -0.505, 0.185)], 8), [0.036, 0.031, 0.027, 0.025, 0.024, 0.024, 0.025, 0.028, 0.032], 0.02),
        rod((0.008, -0.520, 0.235), (0.008, -0.500, 0.075), 0.040, 0.026, ((1, 0, 0), 0.7)),
        chain(curve([(0.092, -0.03, -0.045), (0.060, -0.17, -0.150), (0.022, -0.33, -0.250), (0.014, -0.43, -0.300)], 8), [0.034, 0.029, 0.024, 0.022, 0.020, 0.019, 0.018, 0.018, 0.017], 0.02),
        k=0.03,
    )
    spine = union(*[spool(0.056, 0.056, 0.8, 0.095) if i == 0 else turned(spool(0.056, 0.056, 0.8), at=(0, 0.095, i * 0.108)) for i in (-2, -1, 0, 1, 2)], *[rod((0, 0.13, i * 0.108), (0, 0.262, i * 0.108 - 0.012), 0.034, 0.036, ((1, 0, 0), 0.36)) for i in (-2, -1, 0, 1, 2)], mirror(rod((0.02, 0.10, -0.12), (0.09, 0.11, -0.12), 0.03)), mirror(rod((0.02, 0.10, 0.10), (0.09, 0.11, 0.10), 0.03)), k=0.02)
    return rough(union(mirror(f), mirror(down), spine, k=0.024), *OLD)


def thigh():
    """0.60 long; its head goes into the hip at the inner side."""
    f = union(
        chain(curve([(0.020, 0.012, 0.0), (0.030, -0.12, 0.012), (0.018, -0.34, 0.030), (0.008, -0.545, 0.006)], 10), [0.064, 0.056, 0.050, 0.046, 0.045, 0.045, 0.046, 0.049, 0.053, 0.058, 0.060], 0.03),
        ell((-0.060, 0.004, 0.0), (0.050, 0.046, 0.046)),
        rod((-0.05, 0.004, 0.0), (0.03, 0.0, 0.0), 0.040, 0.05),
        ell((0.055, 0.020, 0.012), (0.034, 0.060, 0.052)),
        # A ridge where a tail muscle pulled.
        rod((-0.012, -0.21, -0.038), (-0.010, -0.30, -0.036), 0.020, 0.018),
        ell((0.046, -0.580, -0.012), (0.042, 0.052, 0.066)),
        ell((-0.036, -0.582, -0.014), (0.042, 0.050, 0.064)),
        k=0.035,
    )
    groove = rod((0.006, -0.66, 0.05), (0.006, -0.50, 0.075), 0.022, 0.014)
    return rough(cut(f, groove, rod((0.005, -0.66, -0.075), (0.005, -0.55, -0.085), 0.024), k=0.02), *OLD)


def shin():
    """0.62 long: the thick one in front, the thin one outside it."""
    f = union(
        chain(curve([(0.0, -0.020, 0.0), (0.0, -0.14, 0.012), (0.0, -0.36, 0.004), (0.0, -0.590, 0.0)], 10), [0.062, 0.056, 0.046, 0.040, 0.037, 0.036, 0.036, 0.037, 0.039, 0.043, 0.048], 0.03),
        ell((-0.008, -0.010, -0.014), (0.072, 0.036, 0.066)),
        rod((-0.006, -0.02, 0.050), (0.004, -0.16, 0.044), 0.034, 0.018, ((1, 0, 0), 0.6)),
        ell((0, -0.598, 0.0), (0.062, 0.034, 0.040)),
        chain(curve([(0.062, -0.015, -0.022), (0.062, -0.16, -0.010), (0.056, -0.40, 0.004), (0.050, -0.590, 0.006)], 8), [0.032, 0.026, 0.020, 0.017, 0.0155, 0.015, 0.016, 0.018, 0.022], 0.02),
        k=0.02,
    )
    return rough(f, *OLD)


def ankle():
    """0.36 long: three together, the middle one pinched at the top."""
    fs = [ell((0, 0.0, 0.0), (0.066, 0.040, 0.044))]
    for x0, x1, r, l in ((0.0, 0.0, 0.030, -0.350), (0.036, 0.064, 0.031, -0.330), (-0.036, -0.062, 0.030, -0.326)):
        fs.append(rod((x0, -0.02, 0.0), (x1 * 0.8, l * 0.7, 0.008), r * 0.96, r * 0.86))
        fs.append(rod((x1 * 0.8, l * 0.7, 0.008), (x1, l, 0.016), r * 0.86, r * 1.08))
        fs.append(ell((x1, l - 0.006, 0.018), (r * 1.06, r * 1.12, r * 1.3)))
    f = union(*fs, k=0.009)
    spur = union(chain([(-0.060, -0.20, -0.020), (-0.072, -0.262, -0.046)], [0.014, 0.016], 0.01), rod((-0.072, -0.266, -0.048), (-0.070, -0.318, -0.036), 0.015, 0.004), k=0.008)
    return rough(union(f, spur, k=0.006), *OLD)


def toes():
    """Three, from the ball of his foot; the ground is at y -0.045."""
    fs = []
    for a, n, long in ((0, 3, 0.300), (27, 3, 0.250), (-27, 3, 0.245)):
        s, c = math.sin(math.radians(a)), math.cos(math.radians(a))
        x0 = s * 0.10
        at = lambda d, y: (x0 + s * d, y, 0.012 + c * d)
        d = 0.0
        y = -0.002
        for i in range(n):
            l = long * (0.30 - i * 0.035)
            r = 0.033 - i * 0.0035
            y1 = y - 0.007
            fs += [rod(at(d, y), at(d + l, y1), r * 0.80, r * 0.74), ell(at(d, y), (r * 1.08, r * 1.06, r * 1.0)), ell(at(d + l * 0.9, y1), (r * 0.98, r * 0.98, r * 0.98))]
            d += l
            y = y1
        # A claw like the end of a banana: big, and round at the tip.
        q = curve([at(d - 0.004, y + 0.006), at(d + 0.046, y + 0.006), at(d + 0.088, y - 0.014), at(d + 0.108, y - 0.019)], 5)
        fs.append(chain(q, [0.029, 0.027, 0.023, 0.018, 0.013, 0.008], 0.006))
    return rough(union(*fs, k=0.007), (20, 0.0022), (60, 0.0011))


def blade():
    """His shoulder: a long blade along the ribs, and what the arm hangs from (at 0)."""
    c = curve([(0.0, 0.0, 0.0), (0.016, 0.10, -0.080), (0.006, 0.235, -0.215), (-0.040, 0.345, -0.345)], 9)
    f = union(
        chain(c, [0.044, 0.036, 0.031, 0.029, 0.029, 0.030, 0.032, 0.036, 0.040, 0.043], 0.02, ((1, 0.25, 0.1), 0.42)),
        ell((-0.020, -0.055, 0.045), (0.026, 0.078, 0.070)),
        ell((-0.056, -0.100, 0.060), (0.040, 0.030, 0.044)),
        ell((0.012, -0.004, 0.0), (0.030, 0.040, 0.040)),
        k=0.026,
    )
    return rough(cut(f, rod((-0.1, -0.05, 0.06), (0.1, -0.05, 0.06), 0.010)), *OLD)


def arm():
    f = union(
        chain(curve([(0, 0, 0), (0.004, -0.09, -0.006), (0.0, -0.205, 0.0)], 6), [0.030, 0.027, 0.022, 0.020, 0.020, 0.022, 0.027], 0.02),
        ell((0, 0.0, 0), (0.034, 0.026, 0.032)),
        rod((0.006, -0.03, 0.020), (0.004, -0.085, 0.022), 0.018, 0.011),
        mirror(ell((0.016, -0.212, 0.002), (0.018, 0.022, 0.022))),
        k=0.018,
    )
    return rough(f, (20, 0.0022), (70, 0.001))


def hand():
    """Lower arm and his two fingers, held as if he had just been told to wait."""
    fs = [
        rod((0.013, 0.0, 0.006), (0.012, -0.130, 0.012), 0.016, 0.014),
        rod((-0.013, 0.014, -0.014), (-0.012, -0.130, 0.000), 0.019, 0.013),
        ell((0, -0.142, 0.006), (0.030, 0.018, 0.020)),
    ]
    for s in (1, -1):
        p = [(0.012 * s, -0.150, 0.008), (0.020 * s, -0.205, 0.018), (0.024 * s, -0.245, 0.030)]
        fs += [chain(p, [0.0125, 0.0115, 0.011], 0.005), ell(p[1], (0.0145, 0.014, 0.014)), ell(p[2], (0.0135, 0.013, 0.013))]
        fs.append(chain(curve([p[2], (0.026 * s, -0.278, 0.034), (0.026 * s, -0.308, 0.022)], 4), [0.0125, 0.012, 0.0095, 0.007, 0.0035], 0.004))
    return rough(union(*fs, k=0.007), (20, 0.0016), (70, 0.0009))


def belly():
    """Thin ribs across his tummy, each a wide V. Hangs from the fifth of his back."""
    fs = []
    for i in range(8):
        z = 0.30 - i * 0.078
        y = -0.610 - 0.040 * math.sin(i / 7 * math.pi) + i * 0.006
        w = 0.190 - abs(i - 2.6) * 0.013
        c = curve([(0.0, y, z + 0.020), (w * 0.5, y + 0.010, z), (w, y + 0.072, z - 0.026)], 6)
        fs.append(chain(c, [0.0095, 0.009, 0.0085, 0.008, 0.007, 0.006, 0.004], 0.004))
    return rough(mirror(union(*fs, k=0.006)), (24, 0.0016), (80, 0.0008))


# ------------------------------------------------------------------ all of them

# shape, and teeth; its box; how fine; triangles; how many squares of the sheet
BONES = {
    "skull": ((skull_bone, upper_teeth), (-0.26, -0.20, -0.07), (0.26, 0.24, 1.01), 0.0042, 9000, 4),
    "jaw": ((jaw_bone, lower_teeth), (-0.24, -0.15, -0.09), (0.24, 0.09, 0.91), 0.0040, 4200, 2),
    "hips": ((hips,), (-0.19, -0.60, -0.40), (0.19, 0.33, 0.37), 0.0052, 3600, 2),
    "neck": ((neck,), (-0.13, -0.10, -0.13), (0.13, 0.16, 0.09), 0.0032, 620, 1),
    "back": ((back,), (-0.16, -0.08, -0.10), (0.16, 0.26, 0.10), 0.0034, 720, 1),
    "rib": ((rib,), (0.02, -0.60, -0.10), (0.32, 0.13, 0.05), 0.0034, 420, 1),
    "tail": ((tail,), (-0.14, -0.19, -0.13), (0.14, 0.18, 0.10), 0.0034, 560, 1),
    "tip": ((tip,), (-0.07, -0.07, -0.09), (0.07, 0.08, 0.12), 0.0026, 200, 1),
    "thigh": ((thigh,), (-0.15, -0.68, -0.12), (0.15, 0.12, 0.12), 0.0046, 1100, 1),
    "shin": ((shin,), (-0.12, -0.67, -0.12), (0.12, 0.06, 0.12), 0.0044, 1000, 1),
    "ankle": ((ankle,), (-0.13, -0.42, -0.09), (0.13, 0.07, 0.09), 0.0036, 1200, 1),
    "toes": ((toes,), (-0.26, -0.09, -0.07), (0.26, 0.07, 0.46), 0.0040, 2000, 1),
    "blade": ((blade,), (-0.15, -0.18, -0.44), (0.11, 0.44, 0.17), 0.0042, 800, 1),
    "arm": ((arm,), (-0.07, -0.27, -0.07), (0.07, 0.06, 0.07), 0.0030, 420, 1),
    "hand": ((hand,), (-0.07, -0.35, -0.06), (0.07, 0.06, 0.08), 0.0026, 900, 1),
    "belly": ((belly,), (-0.24, -0.71, -0.34), (0.24, -0.50, 0.37), 0.0034, 1700, 1),
}


def maker(name):
    fs, lo, hi, h, want, _ = BONES[name]

    def make():
        coarse = float(os.environ.get("COARSE", "1"))
        out = [cast(name, fs[0](), lo, hi, h * coarse, bone())]
        if len(fs) > 1:
            out.append(cast(name + "_teeth", fs[1](), lo, hi, h * 0.8 * coarse, tooth()))
        # It is baked standing on the ground: remember where its joint was.
        low = min(min(v.co.z for v in o.data.vertices) for o in out)
        json.dump(low, open(os.path.join(K.HERE, name + ".low.json"), "w"))
        return out, want

    return make




def load(name):
    """A bone as it was baked: its file holds one mesh, whatever that is called."""
    with bpy.data.libraries.load(os.path.join(K.HERE, name + ".blend")) as (src, dst):
        dst.meshes = list(src.meshes)[:1]
    me = dst.meshes[0]
    me.transform(Matrix.Translation((0, 0, json.load(open(os.path.join(K.HERE, name + ".low.json"))))))
    return me


K.load = load
# Nobody stands on him: no boxes of what he takes up.
K.measure = lambda me: []
# Small, as he is never very near: 2048 by 1280 in all.
K.CELL, K.COLS, K.ROWS = 256, 8, 5
K.MAKE = {n: (maker(n), b[5]) for n, b in BONES.items()}


# ------------------------------------------------------------- put together

SIDES = (1, -1)


def stand():
    """Every bone as (name, 4x4 in the game's coordinates), standing at ease."""
    T = lambda x, y, z: Matrix.Translation((x, y, z))
    R = lambda a, ax: Matrix.Rotation(math.radians(a), 4, ax)
    S = lambda s: Matrix.Diagonal((s[0], s[1], s[2], 1))
    out = []
    body = T(0, 1.52, 0) @ R(-4, "X")
    out.append(("hips", body))
    at = body @ T(0, 0.095, 0.216 + 0.056)
    N = 11
    for i in range(N):
        at = at @ R(-1.5 + 0.35 * i, "X") @ T(0, 0, 0.056)
        k = 1.0 - i * 0.012
        out.append(("back", at @ S((k, k * (0.92 if i > 7 else 1), k))))
        if i > 0:
            # Short at both ends, and deep in the middle.
            deep = (0, 0.66, 0.80, 0.90, 0.97, 1.0, 1.0, 0.97, 0.90, 0.76, 0.55)[i]
            wide = (0, 0.78, 0.90, 0.98, 1.02, 1.03, 1.0, 0.95, 0.86, 0.74, 0.60)[i]
            for s in SIDES:
                out.append(("rib", at @ R(7 - i * 0.6, "X") @ S((s * wide, deep, 1))))
        if i == 5:
            out.append(("belly", at))
        if i == 8:
            for s in SIDES:
                arm_ = at @ T(s * 0.215, -0.335, 0.130) @ R(6 * s, "Z")
                out.append(("blade", arm_ @ S((s, 1, 1))))
                arm_ = arm_ @ T(s * 0.02, -0.01, 0) @ R(28, "X") @ R(8 * s, "Z")
                out.append(("arm", arm_ @ S((s, 1, 1))))
                out.append(("hand", arm_ @ T(0, -0.215, 0) @ R(-82, "X") @ S((s, 1, 1))))
        at = at @ T(0, 0, 0.056)
    for i, a in enumerate((-20, -17, -13, -6, 4, 12, 16)):
        at = at @ R(a, "X") @ T(0, 0, 0.047)
        k = 1.06 - i * 0.022
        out.append(("neck", at @ S((k, k, k))))
        at = at @ T(0, 0, 0.047)
    head = at @ R(30, "X") @ T(0, 0, 0.03)
    out.append(("skull", head))
    out.append(("jaw", head @ T(*JAW) @ R(5, "X")))
    at = body @ T(0, 0.095, -0.216 - 0.056)
    for i in range(22):
        k = 1.0 - i * 0.034
        at = at @ R(5.0 - i * 0.75 if i < 12 else -5.5, "X") @ T(0, 0, -0.058 * k)
        out.append(("tail" if i < 13 else "tip", at @ S((k, k, k))))
        at = at @ T(0, 0, -0.058 * k)
    for s in SIDES:
        M = S((s, 1, 1))
        leg = body @ T(s * 0.155, 0, 0) @ R(-36 if s > 0 else -24, "X")
        out.append(("thigh", leg @ M))
        leg = leg @ T(s * 0.006, -0.60, 0) @ R(70 if s > 0 else 62, "X")
        out.append(("shin", leg @ M))
        leg = leg @ T(0, -0.62, 0) @ R(-46 if s > 0 else -58, "X")
        out.append(("ankle", leg @ M))
        ball = leg @ T(0, -0.352, 0.018)
        p = ball.translation
        out.append(("toes", T(p.x, p.y, p.z) @ R(s * 7, "Y") @ M))
    return out


def look(which="side", fine=True):
    G = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # game to Blender
    shape = {}
    for n in BONES:
        if os.path.exists(os.path.join(K.HERE, n + ".blend")):
            o = K.dressed(n)
            shape[n] = o.data
            bpy.data.objects.remove(o)
    low = 9
    for n, m in stand():
        if n not in shape:
            continue
        o = bpy.data.objects.new(n, shape[n])
        bpy.context.scene.collection.objects.link(o)
        o.matrix_world = G @ m @ G.inverted()
        if n == "toes":
            low = min(low, m.translation.y)
    print("ball of the foot at", low)
    s = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, low - 0.045))
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.075, 0.14, 1)
    for at, e, size, c in (((4, -5, 4), 900, 1.5, (1, 0.72, 0.45)), ((-5, 3, 6), 900, 3, (0.5, 0.68, 1))):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.size, l.color = e, size, c
        o = bpy.data.objects.new("l", l)
        o.location = at
        o.rotation_euler = (Vector((0, -0.5, 1)) - o.location).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
    cams = {
        "side": ((7.4, 1.7, 2.2), (0, 1.15, 0.55), 40),
        "face": ((2.0, 1.75, 5.0), (0, 1.75, 2.3), 34),
        "front": ((4.0, 1.2, 6.6), (0, 1.25, 0.9), 38),
        "back": ((-3.6, 2.6, -4.6), (0, 1.1, 0), 38),
        "foot": ((1.4, 0.7, 1.6), (0.15, 0.3, 0.1), 36),
    }
    K.cycles(40)
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = -0.9
    s.render.resolution_x, s.render.resolution_y = 1200, 800
    for name in which.split(","):
        at, to, fov = cams[name]
        c = bpy.data.cameras.new(name)
        c.angle = math.radians(fov)
        o = bpy.data.objects.new(name, c)
        o.location = B(*at)
        o.rotation_euler = (B(*to) - B(*at)).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
        s.camera = o
        s.render.filepath = os.path.join(WORK, "prev", f"bones-{name}.png")
        bpy.ops.render.render(write_still=True)
    K.say("looked")


def mended(name):
    """A ray that missed left a black dot: it takes after what is round it."""
    at = os.path.join(K.HERE, name + ".npz")
    d = dict(np.load(at, allow_pickle=False))
    c = d["color"].astype(np.float32)
    bad = c.max(2) < 0.004
    fine = {k: v.astype(np.float32) for k, v in d.items() if v.ndim == 3}
    for _ in range(40):
        if not bad.any():
            break
        ok = (~bad).astype(np.float32)
        ways = [(0, 1), (0, -1), (1, 1), (1, -1)]
        n = sum(np.roll(ok, s, a) for a, s in ways)
        fill = bad & (n > 0)
        for k, v in fine.items():
            m = sum(np.roll(v * ok[..., None], s, a) for a, s in ways)
            v[fill] = m[fill] / n[fill][:, None]
        bad = bad & ~fill
    for k, v in fine.items():
        d[k] = v.astype(d[k].dtype)
    np.savez(at, **d)


def sheet():
    for name in BONES:
        mended(name)
    K.sheet()


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    if args[0] == "make":
        K.cycles(16)
        K.PX = 2048 if args[1:] == ["skull"] else 1024
        for k in args[1:] or list(BONES):
            K.make(k)
    elif args[0] == "lows":
        for k in args[1:] or list(BONES):
            maker(k)()
    elif args[0] == "sheet":
        sheet()
    else:
        look(args[1] if len(args) > 1 else "side")
