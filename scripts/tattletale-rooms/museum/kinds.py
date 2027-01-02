"""The things in the museum that somebody can be: scans stood on feet of their
own, and the rest made here. ../real/kinds.py does the work (see its top).

   ROOM=museum blender -b -P kinds.py -- make [kind ...] | sheet | look | icons
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "../real"))
sys.dont_write_bytecode = True

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)

import importlib.util

# This file has the same name as that one.
spec = importlib.util.spec_from_file_location("real_kinds", os.path.join(HERE, "../real/kinds.py"))
K = importlib.util.module_from_spec(spec)
sys.modules["real_kinds"] = K
spec.loader.exec_module(K)

import numpy as np

import clay as C
from kit import *


@K.stuff
def greek(n, tall):
    """Burnt clay, with black bands, a key pattern and a row of leaves."""
    y = n.axis(2)
    a = n.noise(12, 5, 0.6)
    clay = n.ramp(a, (0.3, (0.36, 0.125, 0.045)), (0.7, (0.52, 0.205, 0.08)))
    black = (0.018, 0.014, 0.013)
    ang = n.math("ARCTAN2", n.axis(1), n.axis(0))
    u = n.math("FRACT", n.math("MULTIPLY", ang, 20 / (2 * math.pi)))

    def between(lo, hi):
        return n.math("MULTIPLY", n.math("GREATER_THAN", y, lo * tall), n.math("LESS_THAN", y, hi * tall))

    mask = between(0.0, 0.085)
    for lo, hi in ((0.15, 0.165), (0.40, 0.412), (0.50, 0.512), (0.655, 0.668), (0.86, 1.2)):
        mask = n.math("MAXIMUM", mask, between(lo, hi))
    # Rays at the foot, a key round the middle, leaves at the shoulder.
    v = n.math("DIVIDE", n.math("SUBTRACT", y, 0.165 * tall), 0.10 * tall)
    tri = n.math("MULTIPLY", n.math("ABSOLUTE", n.math("SUBTRACT", u, 0.5)), 2)
    ray = n.math("MULTIPLY", between(0.165, 0.265), n.math("LESS_THAN", n.math("ADD", tri, v), 1.0))
    mask = n.math("MAXIMUM", mask, ray)
    w = n.math("DIVIDE", n.math("SUBTRACT", y, 0.424 * tall), 0.064 * tall)
    bars = n.math("MAXIMUM", n.math("LESS_THAN", u, 0.16), n.math("MULTIPLY", n.math("LESS_THAN", u, 0.72), n.math("GREATER_THAN", w, 0.8)))
    bars = n.math("MAXIMUM", bars, n.math("MULTIPLY", n.math("MULTIPLY", n.math("GREATER_THAN", u, 0.56), n.math("LESS_THAN", u, 0.72)), n.math("GREATER_THAN", w, 0.3)))
    bars = n.math("MAXIMUM", bars, n.math("MULTIPLY", n.math("MULTIPLY", n.math("GREATER_THAN", u, 0.34), n.math("LESS_THAN", u, 0.72)), n.math("MULTIPLY", n.math("GREATER_THAN", w, 0.3), n.math("LESS_THAN", w, 0.48))))
    bars = n.math("MAXIMUM", bars, n.math("LESS_THAN", w, 0.14))
    mask = n.math("MAXIMUM", mask, n.math("MULTIPLY", between(0.424, 0.488), bars))
    q = n.math("DIVIDE", n.math("SUBTRACT", y, 0.60 * tall), 0.045 * tall)
    leaf = n.math("LESS_THAN", n.math("ADD", n.math("POWER", n.math("ABSOLUTE", q), 2), n.math("POWER", n.math("MULTIPLY", tri, 1.5), 2)), 1.0)
    mask = n.math("MAXIMUM", mask, leaf)
    rub = n.ramp(n.noise((40, 40, 40), 5, 0.7), (0.60, 1.0), (0.68, 0.35))
    c = n.mix(n.math("MULTIPLY", mask, rub), clay, black)
    c = n.mix(n.math("MULTIPLY", n.worn(), 0.5), c, (0.55, 0.28, 0.13))
    return n.done(c, n.ramp(a, (0.3, 0.3), (0.7, 0.5)), 0, n.noise((8, 8, 160), 3), 0.0007)


@K.stuff
def bronze(n):
    a = n.noise(13, 6, 0.65, 0.5)
    k = n.ramp(a, (0.44, 0.0), (0.66, 0.85))
    c = n.mix(k, (0.24, 0.125, 0.05), (0.045, 0.085, 0.066))
    c = n.mix(n.math("MULTIPLY", n.worn(), 0.8), c, (0.62, 0.38, 0.16))
    return n.done(c, n.math("ADD", 0.3, n.math("MULTIPLY", k, 0.35)), n.ramp(k, (0.0, 1.0), (1.0, 0.35)), n.noise(70, 4), 0.0006)


@K.stuff
def stone(n, dark=(0.17, 0.115, 0.065), light=(0.46, 0.35, 0.215)):
    """What a shell turns into in the ground."""
    a = n.noise(16, 6, 0.65, 0.6)
    c = n.ramp(a, (0.3, dark), (0.68, light))
    ao = n.add("ShaderNodeAmbientOcclusion", samples=12)
    ao.inputs["Distance"].default_value = 0.03
    c = n.mix(n.ramp(ao.outputs[1], (0.3, 0.9), (0.85, 0.0)), c, tuple(v * 0.35 for v in dark))
    c = n.mix(n.math("MULTIPLY", n.worn(), 0.55), c, (0.66, 0.55, 0.38))
    return n.done(c, 0.55, 0, n.math("ADD", n.noise(90, 5), a), 0.0018)


@K.stuff
def eggshell(n):
    a = n.noise(7, 4)
    c = n.ramp(a, (0.3, (0.52, 0.44, 0.31)), (0.7, (0.70, 0.63, 0.48)))
    big = n.ramp(n.noise((15, 15, 15), 4, 0.6, 0.4), (0.60, 0.0), (0.63, 1.0))
    small = n.ramp(n.noise((55, 55, 55), 3, 0.6), (0.64, 0.0), (0.67, 0.9))
    c = n.mix(n.math("MAXIMUM", big, small), c, (0.20, 0.13, 0.075))
    return n.done(c, 0.5, 0, n.noise(160, 3), 0.0007)


@K.stuff
def gold(n):
    a = n.noise(18, 5, 0.65)
    ao = n.add("ShaderNodeAmbientOcclusion", samples=12)
    ao.inputs["Distance"].default_value = 0.03
    k = n.math("MAXIMUM", n.ramp(ao.outputs[1], (0.35, 0.9), (0.9, 0.0)), n.ramp(a, (0.5, 0.0), (0.8, 0.5)))
    return n.done(n.mix(k, (0.88, 0.58, 0.19), (0.25, 0.12, 0.03)), n.math("ADD", 0.24, n.math("MULTIPLY", k, 0.3)), 1.0, n.noise(40, 4), 0.0008)


@K.stuff
def marbled(n, pale=(0.62, 0.58, 0.51)):
    w = n.noise((5, 5, 5), 6, 0.6, 2.2)
    vein = n.ramp(w, (0.47, 0.0), (0.5, 0.75), (0.53, 0.0))
    c = n.mix(vein, n.ramp(n.noise(4, 4), (0.3, tuple(v * 0.86 for v in pale)), (0.7, pale)), (0.24, 0.23, 0.22))
    return n.done(c, 0.24, 0, None)


WOOD = lambda: K.wood(*K.WALNUT, rough=0.3)
DARK = lambda: K.paint((0.012, 0.011, 0.011), 0.28)


def foot(wide, deep, tall, mat, y=0.0):
    """A low stand for something on show."""
    a = box("foot", (-wide / 2, wide / 2), (y, y + tall * 0.55), (-deep / 2, deep / 2), mat, 0.006)
    b = box("foot", (-wide / 2 + 0.014, wide / 2 - 0.014), (y + tall * 0.5, y + tall), (-deep / 2 + 0.014, deep / 2 - 0.014), mat, 0.006)
    return [a, b]


def amphora():
    t = 0.86
    m = greek(t)
    prof = [(0.0, 0), (0.088, 0), (0.092, 0.012), (0.085, 0.035), (0.06, 0.055), (0.062, 0.07), (0.1, 0.15), (0.155, 0.28), (0.183, 0.42), (0.18, 0.5), (0.15, 0.58), (0.09, 0.64), (0.068, 0.67), (0.064, 0.76), (0.075, 0.8), (0.108, 0.825), (0.112, 0.845), (0.104, 0.86), (0.085, 0.855), (0.06, 0.8), (0.05, 0.7), (0, 0.68)]
    P = K.bend([(r, y, 0) for r, y in prof[1:-3]], 90)
    o = [lathe("jar", [(0, 0)] + [(max(0.001, p[0]), p[1]) for p in P] + [(0.07, 0.82), (0.05, 0.7), (0, 0.69)], m, seg=72, smooth=180)]
    for s in (-1, 1):
        pts = K.bend([(s * 0.066, 0.775, 0), (s * 0.12, 0.80, 0), (s * 0.165, 0.755, 0), (s * 0.172, 0.66, 0), (s * 0.145, 0.57, 0)], 24)
        for dz in (-0.011, 0.011):
            o.append(tube("ear", [(x, y, dz) for x, y, _ in pts], 0.0135, DARK(), 12))
    return o, 2400


def urn():
    return [K.scan("antique_ceramic_vase_01", 1.5)], 1500


def statue():
    o = K.scan("gothic_statue", 0.44, 0)
    K.move(o, 0, 0.1, 0)
    return [o, *foot(0.36, 0.36, 0.1, marbled())], 3200


def bust():
    o = K.scan("marble_bust_01", 1.02, 0)
    K.move(o, 0, 0.06, 0)
    return [o, *foot(0.24, 0.24, 0.065, DARK())], 2600


def horse():
    o = K.scan("horse_statue_01", 3.0, 90)
    o.data.materials.clear()
    o.data.materials.append(bronze())
    for p in o.data.polygons:
        p.material_index = 0
    K.move(o, 0, 0.055, 0)
    return [o, *foot(0.3, 0.5, 0.06, marbled((0.05, 0.075, 0.06)))], 3200


def elephant():
    return [K.scan("carved_wooden_elephant", 4.6, 90, mul=(0.9, 0.72, 0.6))], 1900


def ammonite():
    """Four turns of a shell with ribs, stood on its edge in an iron cradle."""
    turns, size = 3.6, 0.205
    grow = math.log(7.5) / (turns * 2 * math.pi)
    end = turns * 2 * math.pi

    def fn(u, v):
        th = end * u
        far = size * math.exp(grow * (th - end)) * 0.735
        wide = far * 0.36
        k = v * 2 * math.pi
        rib = 1 + 0.085 * math.sin(th * 11) ** 3 * max(0.15, math.cos(k) * 0.5 + 0.5)
        keel = 1 + 0.06 * max(0, math.cos(k)) ** 12
        r = far + wide * math.cos(k) * rib * keel
        a = -th + end - 0.9
        return (r * math.cos(a), r * math.sin(a), wide * 0.82 * math.sin(k) * rib)

    o = surface("shell", fn, 420, 22, stone())
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    lo = min(v.co.z for v in o.data.vertices)
    K.move(o, 0, 0.055 - lo, 0)
    iron = DARK()
    out = [o, *foot(0.26, 0.17, 0.05, WOOD())]
    for s in (-1, 1):
        out.append(tube("cradle", [(s * 0.05, 0.045, 0.0), (s * 0.11, 0.07, 0.05), (s * 0.125, 0.125, 0.056)], 0.006, iron, 8))
        out.append(tube("cradle", [(s * 0.05, 0.045, 0.0), (s * 0.11, 0.07, -0.05), (s * 0.125, 0.125, -0.056)], 0.006, iron, 8))
    return out, 3600


def egg():
    o = K.ell((0, 0.235, 0), (0.15, 0.195, 0.15), eggshell(), seg=64, power=0.86)
    ring = lathe("cup", [(0.07, 0), (0.1, 0.0), (0.104, 0.012), (0.085, 0.022), (0.08, 0.05), (0.1, 0.085), (0.106, 0.092), (0.096, 0.1), (0.085, 0.09), (0.06, 0.05), (0.0, 0.045)], K.brass(), seg=40)
    return [o, ring], 1300


def shell():
    o = K.scan("lambis_shell", 3.5, 0)
    # On its edge, so that the pink of it is seen.
    K.move(o, 0, 0, 0, rx=62)
    K.middle(o)
    K.move(o, 0, 0.05, 0)
    return [o, *foot(0.28, 0.2, 0.055, WOOD())], 2800


def mask():
    """A golden sun that smiles, on a pin."""
    E = C.ell

    def face(x, y, z):
        d = E((0, 0, -0.03), (0.118, 0.13, 0.062))(x, y, z)
        d = C.smin(d, C.rod((0, 0.045, 0.02), (0, -0.018, 0.052), 0.012, 0.018)(x, y, z), 0.014)
        for s in (-1, 1):
            d = C.smin(d, C.rod((s * 0.022, 0.044, 0.03), (s * 0.078, 0.046, 0.008), 0.009, 0.006)(x, y, z), 0.01)
            d = C.smin(d, E((s * 0.062, -0.03, 0.008), (0.03, 0.026, 0.02))(x, y, z), 0.018)
            d = C.smin(d, E((s * 0.045, 0.018, 0.018), (0.024, 0.0135, 0.014))(x, y, z), 0.004)
            d = np.maximum(d, -E((s * 0.045, 0.018, 0.034), (0.0085, 0.0085, 0.02))(x, y, z))
        smile = C.chain(C.curve([(-0.05, -0.052, 0.022), (-0.025, -0.072, 0.033), (0, -0.077, 0.036), (0.025, -0.072, 0.033), (0.05, -0.052, 0.022)], 5), [0.0065] * 6)
        d = np.maximum(d, -smile(x, y, z))
        return np.maximum(d, -(z + 0.032))

    def rays(x, y, z):
        r, a = np.hypot(x, y), np.arctan2(y, x)
        n = 16
        k = np.round(a / (2 * np.pi / n))
        b = a - k * 2 * np.pi / n
        far = np.where(k % 2 == 0, 0.228, 0.196)
        along, across = r * np.cos(b), np.abs(r * np.sin(b))
        half = np.clip((far - along) / (far - 0.11), 0, 1) * 0.026
        d = np.maximum(across - half, along - far) * 0.85
        ridge = 0.012 + np.clip(half - across, 0, 1) * 0.5
        return np.maximum(np.maximum(d, np.abs(z + 0.018) - ridge), 0.1 - r)

    ring = lambda x, y, z: np.hypot(np.hypot(x, y) - 0.135, z + 0.012) - 0.012
    f = C.union(face, rays, ring, k=0.006)
    o = C.cast("sun", f, (-0.25, -0.25, -0.06), (0.25, 0.25, 0.09), 0.0021, gold())
    K.move(o, 0, 0.3, 0.02)
    post = lathe("pin", [(0.01, 0.03), (0.01, 0.2), (0, 0.2)], K.brass(), seg=12)
    K.move(post, 0, 0, -0.035)
    return [o, post, *foot(0.24, 0.16, 0.045, DARK())], 3400


def ship():
    o = K.scan("dutch_ship_medium", 0.0262, 0)
    K.move(o, 0, 0.055, 0)
    d = o.dimensions
    if d.x > d.y:
        K.move(o, ry=90)
    out = [o, *foot(0.16, 0.44, 0.045, WOOD())]
    for z in (-0.12, 0.12):
        out.append(lathe("peg", [(0.012, 0.04), (0.007, 0.06), (0.012, 0.085), (0, 0.085)], K.brass(), (0, 0, z), 12))
    return out, 5200


def post():
    b = K.brass(rough=0.2)
    prof = [(0, 0), (0.135, 0), (0.14, 0.008), (0.132, 0.02), (0.07, 0.034), (0.034, 0.05), (0.028, 0.07), (0.022, 0.085), (0.022, 0.78), (0.03, 0.79), (0.034, 0.8), (0.03, 0.81), (0.024, 0.82), (0.024, 0.835), (0.036, 0.845), (0.03, 0.855), (0.02, 0.862)]
    o = [lathe("post", prof + [(0, 0.862)], b, seg=36, smooth=40), K.ell((0, 0.9, 0), (0.043, 0.043, 0.043), b, seg=28)]
    red = K.cloth((0.26, 0.018, 0.024), rough=0.85)
    # A loop of its rope, hung up for when it's wanted.
    loop = K.bend([(0.028, 0.80, 0), (0.07, 0.76, 0.012), (0.085, 0.62, 0.016), (0.066, 0.5, 0.01), (0.035, 0.5, -0.008), (0.03, 0.63, -0.014), (0.05, 0.75, -0.01), (0.028, 0.79, -0.004)], 40)
    o.append(tube("rope", loop, 0.0155, red, 12))
    o.append(K.ell((0.03, 0.80, 0), (0.014, 0.019, 0.019), b, seg=16))
    return o, 2000


K.MAKE = {k: (f, 1) for k, f in dict(amphora=amphora, urn=urn, statue=statue, bust=bust, horse=horse, elephant=elephant, ammonite=ammonite, egg=egg, shell=shell, mask=mask, ship=ship, post=post).items()}
K.COLS, K.ROWS = 4, 3


def load(name):
    """As it was baked: its file holds one mesh, whatever the scan called it."""
    with bpy.data.libraries.load(os.path.join(K.HERE, name + ".blend")) as (src, dst):
        dst.meshes = list(src.meshes)[:1]
    return dst.meshes[0]


K.load = load

if __name__ == "__main__":
    K.run(sys.argv[sys.argv.index("--") + 1 :])
