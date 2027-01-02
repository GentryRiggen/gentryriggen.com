"""Sir Clank: an empty suit of armour, in stiff pieces.

   ROOM_WORK=... blender -b -P clank.py -- make | pack | look

Every piece is made round its own joint, at 0, and is never bent: the game turns
them (components/tattletale/inside/places/armoury/clank). What is on his left is
made; his right is its mirror. Writes WORK/out/clank.glb, one mesh a piece, and
WORK/tex/clank_*.png, one skin for all of them.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "real"))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True

import bpy

if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)

import bmesh
import numpy as np
from mathutils import Matrix, Vector

import kinds as K
import things as T
from kinds import bend, brass, ell, loft, move, stuff, wood
from kit import B, WORK, apply, box, lathe, surface, tube
from things import dark, leather, rivets, solid, steel

TAU = 2 * math.pi


@stuff
def mail(n):
    """Thousands of little rings."""
    v = n.add("ShaderNodeTexVoronoi")
    v.feature = "F1"
    n.t.links.new(n.scaled(150), v.inputs["Vector"])
    v.inputs["Scale"].default_value = 1
    d = v.outputs[0]
    c = n.ramp(d, (0.12, (0.015, 0.014, 0.014)), (0.34, (0.42, 0.42, 0.43)), (0.6, (0.2, 0.2, 0.205)), (0.8, (0.03, 0.028, 0.027)))
    return n.done(c, 0.42, 0.9, n.ramp(d, (0.1, 0.0), (0.35, 1.0), (0.75, 0.0)), 0.0035)


def ringed(y, rx, rz, cz=0.0, r=0.0045, mat=None, n=56, cx=0.0):
    return tube("trim", [(cx + rx * math.cos(a), y, cz + rz * math.sin(a)) for a in (TAU * i / n for i in range(n))], r, mat or brass(), 8, closed=True)


def helm():
    out = T.helm_parts()
    out.append(lathe("socket", [(0.0001, 0.0), (0.011, 0.0), (0.014, 0.01), (0.011, 0.03), (0.013, 0.05), (0.01, 0.052), (0.0001, 0.046)], brass(), (0, 0.322, -0.05), 24))
    return [move(o, 0, -0.01, 0, s=1.13) for o in out]


def chest():
    S, gold = steel(), brass()
    # Out in front like a pigeon, with a keel down the middle.
    keel = lambda a: 1 + 0.05 * max(0, math.sin(a)) ** 14
    rings = [(-0.012, 0, 0.0, 0.142, 0.112), (0.0, 0, 0.0, 0.134, 0.107), (0.04, 0, 0.012, 0.147, 0.132), (0.10, 0, 0.022, 0.168, 0.156), (0.17, 0, 0.022, 0.184, 0.166), (0.25, 0, 0.014, 0.192, 0.157), (0.32, 0, 0.002, 0.188, 0.138), (0.38, 0, -0.006, 0.168, 0.114), (0.425, 0, -0.008, 0.128, 0.094), (0.45, 0, -0.006, 0.098, 0.086)]
    out = [loft([(*r, keel) for r in rings], S, 96, "chest")]
    out.append(ringed(0.0, 0.138, 0.111, 0.0, 0.006, gold))
    # Flutes, fanning up from the waist.
    for s in (-1, 1):
        for k in range(1, 5):
            g = s * k * 0.21
            pts = []
            for i in range(15):
                t = i / 14
                y = 0.035 + 0.27 * t
                j = max(1, next(q for q in range(1, len(rings)) if rings[q][0] >= y))
                p, q = rings[j - 1], rings[j]
                w = (y - p[0]) / (q[0] - p[0])
                rx, rz, cz = (p[m] + (q[m] - p[m]) * w for m in (3, 4, 2))
                a = math.pi / 2 - g * (0.45 + 0.75 * t)
                pts.append((math.cos(a) * rx * 1.002, y, cz + math.sin(a) * rz * 1.002 * keel(a)))
            out.append(tube("flute", pts, lambda t: 0.0008 + 0.0036 * math.sin(math.pi * t) ** 0.6, S, 8))
    # The collar: three lames, and a gold edge.
    for y, r in ((0.428, 0.108), (0.45, 0.1), (0.472, 0.094)):
        o = loft([(y, 0, -0.006, r + 0.012, r + 0.004), (y + 0.006, 0, -0.006, r + 0.008, r), (y + 0.03, 0, -0.006, r - 0.004, r - 0.01)], S, 64, "lame", cap=False)
        out.append(solid(o, 0.003))
    out.append(ringed(0.504, 0.091, 0.085, -0.006, 0.005, gold))
    out.append(loft([(0.40, 0, -0.006, 0.08, 0.075), (0.47, 0, -0.006, 0.07, 0.068)], dark(), 32, "hole"))
    # A little gold sun on his breast. He is proud of it.
    at = (0.0, 0.265, 0.179)
    for i in range(12):
        a = TAU * i / 12
        L = 0.034 if i % 2 else 0.025
        out.append(tube("ray", [(0.085 + math.cos(a) * 0.012, 0.28 + math.sin(a) * 0.012, 0.153 - 0.25 * math.cos(a) * 0.012), (0.085 + math.cos(a) * L, 0.28 + math.sin(a) * L, 0.152 - 0.36 * math.cos(a) * L)], lambda t: 0.0042 * (1 - t) + 0.0006, gold, 7))
    out.append(ell((0.085, 0.28, 0.153), (0.016, 0.016, 0.008), gold, seg=24))
    # Straps at his sides.
    for s in (-1, 1):
        for y in (0.12, 0.24):
            r = 0.177 if y < 0.2 else 0.193
            out.append(tube("strap", [(s * r * math.cos(a), y, 0.018 + 0.16 * math.sin(a)) for a in (-0.42 + 0.84 * i / 8 for i in range(9))], 0.008, leather(), 8))
            out.append(box("buckle", tuple(sorted((s * (r + 0.004), s * (r + 0.012)))), (y - 0.012, y + 0.012), (0.01, 0.03), gold, 0.003))
    return out


def skirt():
    S, gold = steel(), brass()
    out = []
    # Hoops of steel that lap downwards, then mail to above his knees.
    for i in range(4):
        y = -0.008 - 0.046 * i
        r, q = 0.136 + 0.016 * i, 0.110 + 0.017 * i
        o = loft([(y, 0, 0.0, r, q), (y - 0.046, 0, 0.0, r + 0.018, q + 0.018), (y - 0.052, 0, 0.0, r + 0.021, q + 0.021)], S, 72, "fauld", cap=False)
        out.append(solid(o, 0.003))
    out.append(ringed(-0.198, 0.204, 0.181, 0, 0.0045, gold, 72))
    out += rivets([((0.155 + 0.016 * i) * math.cos(a), -0.03 - 0.046 * i, (0.129 + 0.017 * i) * math.sin(a)) for i in range(4) for a in (0.0, math.pi, 1.2, 1.94)], 0.0055, gold)
    hem = lambda a: -0.345 - 0.02 * abs(math.sin(a * 7))
    def m(u, v):
        a = TAU * u
        k = 1 + 0.05 * v * math.sin(a * 11)
        y = -0.16 + (hem(a) + 0.16) * v
        return (math.cos(a) * (0.178 + 0.03 * v) * k, y, math.sin(a) * (0.153 + 0.032 * v) * k)
    out.append(solid(surface("mail", m, 132, 16, mail(), face=None), 0.006))
    out.append(ell((0, -0.05, 0), (0.12, 0.05, 0.095), dark(), seg=32))
    # A belt with a pouch, for his spare rivets.
    out.append(box("pouch", (0.105, 0.165), (-0.16, -0.085), (0.10, 0.145), leather(), 0.012))
    out.append(ell((0.137, -0.118, 0.148), (0.008, 0.008, 0.005), gold, seg=14))
    return out


def pauldron():
    """Over his left shoulder, which is +x."""
    S, gold = steel(), brass()
    out = []
    def dome(u, v):
        a = TAU * u
        t = 0.06 + 1.52 * v
        x = 0.012 + 0.098 * math.sin(t) * math.cos(a)
        z = 0.108 * math.sin(t) * math.sin(a)
        y = -0.03 + 0.098 * math.cos(t)
        k = 1 + 0.05 * v * max(0, math.cos(a))
        return (x * k, y + 0.012 * math.cos(a) * 0 - 0.28 * max(0, x) * v * 0.3, z)
    o = surface("dome", dome, 64, 20, S, face=(0, 1, 0))
    out.append(solid(o, 0.0035))
    out.append(tube("trim", [dome(i / 64, 1.0) for i in range(64)], 0.005, gold, 8, closed=True))
    for i in range(3):
        y = -0.032 - 0.036 * i
        r = 0.088 - 0.008 * i
        def lame(u, v, y=y, r=r):
            a = math.radians(-118 + 236 * u)
            k = 1 + 0.07 * (1 - v)
            return (0.014 + math.cos(a) * r * k, y - 0.046 * v, math.sin(a) * r * 1.06 * k)
        out.append(solid(surface("lame", lame, 40, 5, S, face=(1, 0, 0)), 0.003))
    out.append(ell((0.02, 0.068, 0), (0.014, 0.008, 0.014), gold, seg=20))
    # A little wall to turn a blow from his neck.
    out.append(solid(surface("haute", lambda u, v: (-0.036 + 0.012 * v, 0.045 + 0.05 * v * math.sin(math.pi * u), -0.07 + 0.14 * u), 20, 6, S, face=(1, 0, 0)), 0.0035))
    return out


def arm():
    S = steel()
    return [
        loft([(0.03, 0, 0, 0.03, 0.03), (0.0, 0, 0, 0.05, 0.05), (-0.13, 0, 0, 0.046, 0.046), (-0.255, 0, 0, 0.04, 0.04), (-0.275, 0, 0, 0.02, 0.02)], mail(), 40, "sleeve"),
        loft([(-0.09, 0, 0, 0.058, 0.058), (-0.095, 0, 0, 0.054, 0.054), (-0.15, 0, 0, 0.056, 0.058), (-0.205, 0, 0, 0.051, 0.052), (-0.212, 0, 0, 0.055, 0.056)], S, 48, "upper"),
        ringed(-0.211, 0.054, 0.055, 0, 0.0035),
    ]


def fore():
    """From his elbow, which bends so that his hand comes forwards."""
    S, gold = steel(), brass()
    out = [ell((0, 0, -0.006), (0.055, 0.054, 0.06), S, seg=44)]
    out.append(tube("spike", [(0, 0, -0.06), (0, 0.004, -0.09)], lambda t: 0.012 * (1 - t) + 0.001, S, 12))
    wing = lambda u, v: (0.05 + 0.02 * math.sin(math.pi * v), (v - 0.5) * 0.11 * (0.45 + 0.55 * math.sin(math.pi * u)), 0.03 - 0.11 * u)
    out.append(solid(surface("wing", wing, 16, 10, S, face=(1, 0, 0)), 0.004))
    out.append(ell((0.073, 0, -0.022), (0.006, 0.013, 0.013), gold, seg=18))
    ridge = lambda a: 1 + 0.06 * max(0, math.cos(a)) ** 10
    out.append(loft([(-0.035, 0, 0, 0.051, 0.051, ridge), (-0.042, 0, 0, 0.047, 0.047, ridge), (-0.11, 0, 0, 0.05, 0.05, ridge), (-0.19, 0, 0, 0.041, 0.041, ridge), (-0.235, 0, 0, 0.036, 0.036, ridge)], S, 48, "vambrace"))
    out.append(ringed(-0.04, 0.05, 0.05, 0, 0.0036))
    return out


def cuff(S, gold):
    o = loft([(0.085, 0, 0, 0.064, 0.064), (0.08, 0, 0, 0.061, 0.061), (0.03, 0, 0, 0.046, 0.046), (0.0, 0, 0, 0.039, 0.037)], S, 48, "cuff", cap=False)
    return [solid(o, 0.0035), ringed(0.084, 0.063, 0.063, 0, 0.0045, gold)]


def knuckles(S, out, curl, first=0):
    """Four fingers of little plates; curl: how far each joint is bent."""
    for f in range(first, 4):
        x = 0.0
        z = 0.033 - 0.021 * f
        at = Vector((0.018, -0.078, z))
        a = 0.0
        for j, L in enumerate((0.04, 0.032, 0.026)):
            a += math.radians(curl[j])
            d = Vector((-math.sin(a), -math.cos(a), 0))
            to = at + d * L
            out.append(tube("finger", [tuple(at - d * 0.004), tuple(to)], lambda t, j=j: 0.0128 - 0.0011 * j - 0.0012 * t, S, 12))
            out.append(ell(tuple(at), (0.0138 - 0.001 * j,) * 3, S, seg=14))
            at = to
        out.append(ell(tuple(at), (0.0105,) * 3, S, seg=14))


def fist():
    """His left hand, shut round whatever is along z. Its back is to +x."""
    S, gold = steel(), brass()
    out = cuff(S, gold)
    out.append(ell((0.004, -0.045, 0), (0.026, 0.05, 0.045), S, seg=36))
    for i in range(3):
        y = -0.012 - 0.022 * i
        out.append(solid(surface("back", lambda u, v, y=y: (0.004 + 0.031 * math.sin(math.pi * (0.1 + 0.8 * u)) * (1 + 0.06 * (1 - v)), y - 0.029 * v, 0.047 * math.cos(math.pi * (0.1 + 0.8 * u)) * (1 + 0.05 * (1 - v))), 20, 4, S, face=(1, 0, 0)), 0.003))
    knuckles(S, out, (78, 88, 70))
    at = [(0.002, -0.03, 0.045), (-0.018, -0.058, 0.055), (-0.034, -0.085, 0.04), (-0.03, -0.1, 0.02)]
    out.append(tube("thumb", bend(at, 8), lambda t: 0.0135 - 0.002 * t, S, 12))
    return out


def point():
    """The same hand with one finger out, for tapping."""
    S, gold = steel(), brass()
    out = cuff(S, gold)
    out.append(ell((0.004, -0.045, 0), (0.026, 0.05, 0.045), S, seg=36))
    for i in range(3):
        y = -0.012 - 0.022 * i
        out.append(solid(surface("back", lambda u, v, y=y: (0.004 + 0.031 * math.sin(math.pi * (0.1 + 0.8 * u)) * (1 + 0.06 * (1 - v)), y - 0.029 * v, 0.047 * math.cos(math.pi * (0.1 + 0.8 * u)) * (1 + 0.05 * (1 - v))), 20, 4, S, face=(1, 0, 0)), 0.003))
    knuckles(S, out, (78, 88, 70), 1)
    at = Vector((0.014, -0.078, 0.033))
    for j, L in enumerate((0.042, 0.034, 0.028)):
        to = at + Vector((0, -L, 0))
        out.append(tube("finger", [tuple(at + Vector((0, 0.004, 0))), tuple(to)], lambda t, j=j: 0.0128 - 0.001 * j - 0.0015 * t, S, 14))
        out.append(ell(tuple(at), (0.014 - 0.001 * j,) * 3, S, seg=14))
        at = to
    out.append(ell(tuple(at), (0.0098, 0.012, 0.0098), S, seg=14))
    at = [(0.002, -0.03, 0.045), (-0.018, -0.058, 0.05), (-0.034, -0.082, 0.03), (-0.03, -0.095, 0.01)]
    out.append(tube("thumb", bend(at, 8), lambda t: 0.0135 - 0.002 * t, S, 12))
    return out


def thigh():
    S, gold = steel(), brass()
    return [
        loft([(0.03, 0, 0, 0.05, 0.05), (0.0, 0, 0, 0.074, 0.074), (-0.2, 0, 0, 0.066, 0.068), (-0.38, 0, 0, 0.05, 0.052), (-0.41, 0, 0, 0.03, 0.03)], mail(), 44, "breeches"),
        loft([(-0.135, 0, 0.004, 0.086, 0.09), (-0.142, 0, 0.004, 0.081, 0.085), (-0.24, 0, 0.004, 0.075, 0.08), (-0.35, 0, 0.002, 0.061, 0.065), (-0.37, 0, 0.002, 0.063, 0.067)], S, 56, "cuisse"),
        ringed(-0.14, 0.085, 0.089, 0.004, 0.0045, gold),
    ]


def shin():
    S, gold = steel(), brass()
    keel = lambda a: 1 + 0.11 * max(0, math.sin(a)) ** 9
    out = [ell((0, 0, 0.006), (0.066, 0.062, 0.07), S, seg=44)]
    wing = lambda u, v: (0.06 + 0.018 * math.sin(math.pi * v), (v - 0.5) * 0.115 * (0.5 + 0.5 * math.sin(math.pi * u)), 0.045 - 0.11 * u)
    out.append(solid(surface("wing", wing, 16, 10, S, face=(1, 0, 0)), 0.004))
    out.append(ell((0.081, 0, -0.01), (0.006, 0.013, 0.013), gold, seg=18))
    for y, r in ((-0.05, 0.068), (-0.075, 0.066)):
        o = loft([(y, 0, 0, r - 0.004, r), (y - 0.028, 0, 0, r + 0.002, r + 0.006)], S, 56, "lame", cap=False)
        out.append(solid(o, 0.003))
    out.append(loft([(-0.085, 0, -0.004, 0.055, 0.058, keel), (-0.16, 0, -0.01, 0.063, 0.069, keel), (-0.25, 0, -0.01, 0.055, 0.06, keel), (-0.34, 0, -0.006, 0.043, 0.048, keel), (-0.385, 0, -0.006, 0.045, 0.05, keel), (-0.395, 0, -0.006, 0.051, 0.056, keel)], S, 60, "greave"))
    out.append(ringed(-0.392, 0.05, 0.056, -0.005, 0.0042, gold))
    return out


FOOT = 0.085  # how high his ankle is


def foot():
    S = steel()
    out = []
    n = 7
    for i in range(n):
        a = i / n
        z0 = -0.03 + 0.2 * a
        r = 0.058 * (1 - 0.3 * a**1.6)
        h = 0.088 * (1 - a) ** 0.8 + 0.034
        def f(u, v, z0=z0, r=r, h=h):
            t = math.pi * (u * 1.10 - 0.05)
            k = 1 + 0.05 * (1 - v)
            return (math.cos(t) * r * k, max(0.004, math.sin(t) * h * k) - FOOT, z0 + 0.044 * v + 0.012 * math.sin(t) * v)
        out.append(solid(surface("sabaton", f, 24, 4, S, face=(0, 1, 0)), 0.003))
    out.append(ell((0, 0.024 - FOOT, 0.19), (0.036, 0.024, 0.062), S, seg=32, rot=(-5, 0, 0)))
    out.append(box("sole", (-0.052, 0.052), (-FOOT, 0.009 - FOOT), (-0.08, 0.19), leather(), 0.003))
    out.append(ell((0, -0.03, -0.035), (0.05, 0.055, 0.046), S, seg=32))
    # A spur, though he has no horse.
    out.append(tube("spur", [(0, -0.03, -0.075), (0, -0.026, -0.11)], 0.004, brass(), 8))
    for i in range(6):
        a = TAU * i / 6
        out.append(tube("spur", [(0, -0.026, -0.113), (0, -0.026 + 0.019 * math.sin(a), -0.113 + 0.019 * math.cos(a))], lambda t: 0.0032 * (1 - t) + 0.0006, brass(), 6))
    return out


def sword():
    """Broad and quite blunt. He measures with it. Held at 0, its blade to +z."""
    S, gold = steel((0.6, 0.605, 0.62), 0.14, 0.0005), brass()
    def blade(u, v):
        z = 0.115 + 0.86 * v
        w = 0.029 * (1 - 0.18 * v) * (1 if v < 0.93 else math.sqrt(max(0, 1 - ((v - 0.93) / 0.07) ** 2)))
        x = (u * 2 - 1) * w
        k = abs(u * 2 - 1)
        h = 0.0042 * (1 - k**2.2) - (0.0017 * (1 - min(1, k / 0.3) ** 2) if v < 0.72 else 0)
        return (x, h + 0.0008, z)
    out = []
    for s in (1, -1):
        out.append(surface("blade", lambda u, v, s=s: (blade(u, v)[0], s * blade(u, v)[1], blade(u, v)[2]), 20, 60, S, face=(0, s, 0)))
    # Marks along it, as on a ruler.
    for i in range(1, 17):
        z = 0.13 + 0.05 * i
        L = 0.02 if i % 5 == 0 else 0.011
        w = 0.029 * (1 - 0.18 * (z - 0.115) / 0.86)
        for s in (1, -1):
            out.append(box("mark", (w - L - 0.002, w - 0.003), (s * 0.0022 - 0.0016, s * 0.0022 + 0.0016), (z - 0.0013, z + 0.0013), dark(), 0))
    guard = bend([(-0.105, 0, 0.125), (-0.06, 0, 0.108), (0, 0, 0.105), (0.06, 0, 0.108), (0.105, 0, 0.125)], 18)
    out.append(tube("guard", guard, lambda t: 0.0085 + 0.003 * abs(t * 2 - 1), gold, 12))
    for s in (-1, 1):
        out.append(ell((s * 0.107, 0, 0.126), (0.014, 0.012, 0.014), gold, seg=20))
    out.append(ell((0, 0, 0.106), (0.018, 0.014, 0.016), gold, seg=20))
    out.append(tube("grip", [(0, 0, 0.1), (0, 0, -0.055)], lambda t: 0.0125 + 0.002 * math.sin(math.pi * t), leather((0.16, 0.02, 0.016)), 14))
    for i in range(8):
        z = 0.085 - 0.018 * i
        out.append(tube("wire", [(0.0145 * math.cos(a), 0.0145 * math.sin(a), z + 0.005 * a / TAU) for a in (TAU * k / 18 for k in range(18))], 0.0014, gold, 5, closed=True))
    out.append(ell((0, 0, -0.074), (0.022, 0.014, 0.022), gold, seg=28))
    out.append(ell((0, 0, -0.074), (0.01, 0.0155, 0.01), leather((0.3, 0.02, 0.02)), seg=20))
    return out


PIECES = dict(helm=helm, chest=chest, skirt=skirt, pauldron=pauldron, arm=arm, fore=fore, fist=fist, point=point, thigh=thigh, shin=shin, foot=foot, sword=sword)
# So many triangles each.
SHARE = dict(helm=1900, chest=1300, skirt=1100, pauldron=560, arm=260, fore=460, fist=760, point=800, thigh=300, shin=460, foot=560, sword=420)
GAP = 1.6  # while they are baked they lie so far apart
spot = lambda i: ((i % 4) * GAP, (i // 4) * GAP)


def clank():
    out, low = [], []
    for i, (name, f) in enumerate(PIECES.items()):
        x, y = spot(i)
        parts = [move(o, x, y + 0.6, 0) for o in f()]
        for o in parts:
            o.modifiers.new("t", "TRIANGULATE")
            apply(o)
        # Each has as many triangles as it is worth, whatever the others need.
        bm = bmesh.new()
        for o in parts:
            bm.from_mesh(o.data)
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
        n = len(bm.faces)
        bm.to_mesh(me)
        bm.free()
        q = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(q)
        for a in list(me.uv_layers):
            me.uv_layers.remove(me.uv_layers[0])
        md = q.modifiers.new("d", "DECIMATE")
        md.ratio = min(1, SHARE[name] / n)
        apply(q)
        K.say(name, n, "->", len(q.data.polygons))
        low.append(q)
        out += parts
    return out, 10**9, low


def pack():
    """Takes them apart again, each back round its own joint."""
    me = K.load("clank")
    bm0 = bmesh.new()
    bm0.from_mesh(me)
    lo = min(v.co.z for v in bm0.verts)
    # It was stood on the ground to be baked.
    base = json_low()
    objs = []
    m = bpy.data.materials.new("x clank")
    for i, name in enumerate(PIECES):
        x, y = spot(i)
        bm = bm0.copy()
        dead = [f for f in bm.faces if not (abs(f.calc_center_median().x - x) < GAP / 2 and abs(f.calc_center_median().z - base - (y + 0.6)) < GAP / 2)]
        bmesh.ops.delete(bm, geom=dead, context="FACES")
        bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((-x, 0, -(y + 0.6) - base)))
        d = bpy.data.meshes.new(name)
        bm.to_mesh(d)
        bm.free()
        d.materials.clear()
        d.materials.append(m)
        o = bpy.data.objects.new(name, d)
        bpy.context.scene.collection.objects.link(o)
        objs.append(o)
        c = np.array([v.co for v in d.vertices])
        K.say(name, len(d.polygons), c.min(0).round(3), c.max(0).round(3))
    d = np.load(os.path.join(K.HERE, "clank.npz"), allow_pickle=False)
    K.save(K.srgb(d["color"].astype(np.float32)), "clank_color")
    n = d["normal"].astype(np.float32) * 2 - 1
    n /= np.maximum(1e-4, np.linalg.norm(n, axis=2, keepdims=True))
    K.save(n * 0.5 + 0.5, "clank_normal")
    K.save(d["arm"].astype(np.float32), "clank_orm")
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(K.OUT, "clank.glb"), use_selection=True, export_format="GLB", export_normals=True, export_tangents=False, export_texcoords=True, export_vertex_color="NONE", export_yup=True, export_animations=False)


def json_low():
    return float(open(os.path.join(K.HERE, "clank.low")).read())


def look():
    """Put together, to see whether he looks like somebody."""
    import json

    bpy.ops.import_scene.gltf(filepath=os.path.join(K.OUT, "clank.glb"))
    src = {o.name: o for o in bpy.data.objects if o.type == "MESH"}
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    def im(n, data):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(WORK, "tex", n))
        t.image.colorspace_settings.name = "Non-Color" if data else "sRGB"
        return t.outputs[0]
    nt.links.new(im("clank_color.png", False), b.inputs["Base Color"])
    sp = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(im("clank_orm.png", True), sp.inputs[0])
    nt.links.new(sp.outputs[1], b.inputs["Roughness"])
    nt.links.new(sp.outputs[2], b.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(im("clank_normal.png", True), nm.inputs[1])
    nt.links.new(nm.outputs[0], b.inputs["Normal"])
    hip, knee = FOOT + 0.42 + 0.41, FOOT + 0.41
    waist = hip + 0.045
    at = [("helm", 0, waist + 0.49, 0, 0), ("chest", 0, waist, 0, 0), ("skirt", 0, waist, 0, 0)]
    for s in (1, -1):
        at += [("pauldron", s * 0.2, waist + 0.355, 0, 0), ("arm", s * 0.225, waist + 0.34, 0, 0), ("fore", s * 0.225, waist + 0.07, 0, 0), ("fist" if s > 0 else "point", s * 0.225, waist - 0.17, 0, 0), ("thigh", s * 0.09, hip, 0, 0), ("shin", s * 0.09, knee, 0, 0), ("foot", s * 0.09, FOOT, 0, 0)]
    at.append(("sword", 0.225 - 0.01, waist - 0.17 - 0.09, 0.0, 0))
    for turn, dx in ((-28, 0), (40, 1.25), (180, 2.5)):
        root = bpy.data.objects.new("root", None)
        root.location = (dx, 0, 0)
        root.rotation_euler = (0, 0, math.radians(turn))
        bpy.context.scene.collection.objects.link(root)
        seen = set()
        for n, x, y, z, _ in at:
            o = src[n].copy()
            o.data.materials.clear()
            o.data.materials.append(m)
            o.parent = root
            o.rotation_mode = "XYZ"
            o.rotation_euler = (0, 0, 0)
            o.location = B(x, y, z)
            if x < 0:
                o.scale.x = -o.scale.x
            bpy.context.scene.collection.objects.link(o)
    for o in src.values():
        o.hide_render = True
    s = bpy.context.scene
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.10, 0.12, 0.2, 1)
    bpy.ops.mesh.primitive_plane_add(size=14)
    for p, e, c, size in (((-2.5, -3.5, 3), 260, (1, 0.6, 0.3), 0.7), ((4.5, 1, 3), 200, (0.4, 0.6, 1), 1.2), ((1, -6, 2), 120, (1, 0.9, 0.8), 3)):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.color, l.size = e, c, size
        o = bpy.data.objects.new("l", l)
        o.location = p
        o.rotation_euler = (Vector((1, 0, 1)) - o.location).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
    c = bpy.data.cameras.new("c")
    c.lens = 70
    o = bpy.data.objects.new("c", c)
    o.location = (1.25, -8, 1.5)
    o.rotation_euler = (Vector((1.25, 0, 0.98)) - o.location).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = 1400, 800
    K.cycles(64)
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.exposure = 0.6
    s.render.filepath = os.path.join(WORK, "prev", "clank.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    what = sys.argv[sys.argv.index("--") + 1]
    if what == "make":
        K.PX = 2048
        K.MAKE = {"clank": (clank, 1)}
        K.cycles(16)
        # Where its foot was, so that every joint can be put back at 0.
        keep = K.join
        def joined(objs):
            o = keep(objs)
            if not os.path.exists(mark) and len(objs) > 60:
                open(mark, "w").write(str(-min(v.co.z for v in o.data.vertices)))
            return o
        os.makedirs(K.HERE, exist_ok=True)
        mark = os.path.join(K.HERE, "clank.low")
        if os.path.exists(mark):
            os.remove(mark)
        K.join = joined
        K.make("clank")
    elif what == "pack":
        pack()
    else:
        look()
