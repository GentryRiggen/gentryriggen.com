"""Clay: shapes as distances, pushed together softly and cut out of each other.

Bones and stone have no straight edges, so they aren't made of boxes: every
shape here is a function that says how far a point is from it (less than 0 is
inside), and `cast` turns one into a mesh. Coordinates are the game's (x right,
y up, z to the front), in metres.
"""

import math
import os
import sys

import bpy
import numpy as np
import openvdb

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../real"))
from kit import B  # noqa: E402


def smin(a, b, k):
    """The nearer of the two, and soft where they meet."""
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def union(*fs, k=0.01):
    def f(x, y, z):
        d = fs[0](x, y, z)
        for g in fs[1:]:
            d = smin(d, g(x, y, z), k)
        return d

    return f


def cut(a, *bs, k=0.006):
    def f(x, y, z):
        d = a(x, y, z)
        for b in bs:
            d = -smin(-d, b(x, y, z), k)
        return d

    return f


def both(a, b, k=0.004):
    return lambda x, y, z: -smin(-a(x, y, z), -b(x, y, z), k)


def turned(f, rx=0, ry=0, rz=0, at=(0, 0, 0)):
    """That shape turned about its own middle (degrees), then put at `at`."""
    a, b, c = (math.radians(v) for v in (rx, ry, rz))
    X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    M = (Y @ X @ Z).T

    def g(x, y, z):
        x, y, z = x - at[0], y - at[1], z - at[2]
        return f(*(M[i, 0] * x + M[i, 1] * y + M[i, 2] * z for i in range(3)))

    return g


def mirror(f):
    return lambda x, y, z: f(np.abs(x), y, z)


def ell(c, r):
    def f(x, y, z):
        p = [(v - q) for v, q in zip((x, y, z), c)]
        k0 = np.sqrt(sum((v / s) ** 2 for v, s in zip(p, r)))
        k1 = np.sqrt(sum((v / s**2) ** 2 for v, s in zip(p, r)))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)

    return f


def box(c, h, r=0.005):
    def f(x, y, z):
        q = [np.abs(v - a) - b + r for v, a, b in zip((x, y, z), c, h)]
        out = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q))
        return out + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

    return f


def rod(a, b, ra, rb=None, flat=None):
    """A bone between two points, thicker at one end. `flat`: (way, much) squashes it."""
    rb = ra if rb is None else rb
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    L2 = float(d @ d) or 1e-9
    way = None
    if flat:
        way = np.array(flat[0], float)
        way /= np.linalg.norm(way)

    def f(x, y, z):
        px, py, pz = x - a[0], y - a[1], z - a[2]
        t = np.clip((px * d[0] + py * d[1] + pz * d[2]) / L2, 0, 1)
        qx, qy, qz = px - d[0] * t, py - d[1] * t, pz - d[2] * t
        if way is None:
            return np.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t)
        s = qx * way[0] + qy * way[1] + qz * way[2]
        k = flat[1]
        w2 = qx * qx + qy * qy + qz * qz - s * s
        r = ra + (rb - ra) * t
        return (np.sqrt(np.maximum(w2, 0) + (s / k) ** 2) - r) * min(1, k * 1.3)

    return f


def chain(pts, rs, k=0.01, flat=None):
    return union(*[rod(p, q, r, s, flat) for p, q, r, s in zip(pts, pts[1:], rs, rs[1:])], k=k)


def curve(pts, n=10):
    """A smooth way through points."""
    P = np.array(pts, float)
    P = np.vstack([P[0] * 2 - P[1], P, P[-1] * 2 - P[-2]])
    out = []
    m = len(P) - 3
    for i in range(n + 1):
        t = i / n * m
        j = min(m - 1, int(t))
        t -= j
        a, b, c, d = P[j : j + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [tuple(p) for p in out]


def along(zs, vs):
    """A smooth number along a length."""
    zs, vs = np.array(zs, float), np.array(vs, float)
    m = np.gradient(vs, zs)

    def f(z):
        q = np.clip(z, zs[0], zs[-1])
        i = np.clip(np.searchsorted(zs, q) - 1, 0, len(zs) - 2)
        h = zs[i + 1] - zs[i]
        t = (q - zs[i]) / h
        t2, t3 = t * t, t * t * t
        return (2 * t3 - 3 * t2 + 1) * vs[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * vs[i + 1] + (t3 - t2) * h * m[i + 1]

    return f


_R = np.random.default_rng(5).random((32, 32, 32)).astype(np.float32)


def noise(x, y, z, scale):
    """Soft and the same every time, about -1 to 1."""
    p = [v * scale + 40.0 for v in (x, y, z)]
    i = [np.floor(v).astype(int) for v in p]
    f = [v - q for v, q in zip(p, i)]
    f = [v * v * (3 - 2 * v) for v in f]
    out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (f[0] if a else 1 - f[0]) * (f[1] if b else 1 - f[1]) * (f[2] if c else 1 - f[2])
                out = out + w * _R[(i[0] + a) % 32, (i[1] + b) % 32, (i[2] + c) % 32]
    return out * 2 - 1


def rough(f, *sizes):
    """Uneven, as anything that lay in the ground is: (waves a metre, how deep), ..."""

    def g(x, y, z):
        d = f(x, y, z)
        near = np.abs(d) < 0.05
        if near.any():
            n = 0
            for s, much in sizes:
                n = n + noise(x[near], y[near], z[near], s) * much
            d = d.copy()
            d[near] += n
        return d

    return g


def cast(name, f, lo, hi, h, mat):
    """That shape as a mesh, as fine as h."""
    n = [int(math.ceil((b - a) / h)) + 1 for a, b in zip(lo, hi)]
    out = np.empty(n, np.float32)
    ys, zs = lo[1] + np.arange(n[1]) * h, lo[2] + np.arange(n[2]) * h
    step = max(1, int(3e6 / (n[1] * n[2])))
    for i in range(0, n[0], step):
        xs = lo[0] + np.arange(i, min(n[0], i + step)) * h
        x, y, z = np.meshgrid(xs, ys, zs, indexing="ij")
        out[i : i + step] = f(x, y, z)
    # Nothing may run into the side of the box: it would be left open.
    edge = min(out[0].min(), out[-1].min(), out[:, 0].min(), out[:, -1].min(), out[:, :, 0].min(), out[:, :, -1].min())
    if edge < 0:
        print("CLAY", name, "runs out of its box by", float(edge))
    g = openvdb.FloatGrid(h * 3)
    g.copyFromArray(np.clip(out, -h * 3, h * 3))
    v, tri, quad = g.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    v = v * h + np.array(lo)
    me = bpy.data.meshes.new(name)
    faces = [tuple(int(i) for i in q) for q in quad] + [tuple(int(i) for i in q) for q in tri]
    me.from_pydata([B(*p) for p in v], [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    # Which way out is, by asking the shape.
    p = me.polygons[0]
    c = p.center + p.normal * h
    q = np.array([[c.x], [c.z], [-c.y]])
    if f(q[0], q[1], q[2])[0] < 0:
        me.flip_normals()
    return o
