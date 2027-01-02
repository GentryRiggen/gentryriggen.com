"""Gran, sculpted in code: every shape a distance field, every cloth drawn.

  blender -b -P gran.py -- look [front|side|face|back ...] [width] [samples]
  blender -b -P gran.py -- room [width] [samples]     her in the living room
  blender -b -P gran.py -- game                       what the game draws

Game coordinates: metres, y up, +z is the way she faces, her left is +x. She
is made standing with her arms hanging, and posed afterwards by the same bones
the game uses (`BONES`, `reach`).
"""

import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True

import bpy
import numpy as np
import openvdb as vdb

WORK = os.environ["ROOM_WORK"]
OUT = os.path.join(WORK, "gran")
os.makedirs(OUT, exist_ok=True)
T0 = time.time()


def say(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


# ------------------------------------------------------------ distance fields


def V(*a):
    return np.array(a, dtype=np.float32)


def egg(p, c, r):
    """An ellipsoid, near enough a true distance close to its skin."""
    q = p - V(*c)
    r = V(*r)
    a = np.linalg.norm(q / r, axis=-1)
    b = np.linalg.norm(q / (r * r), axis=-1)
    return a * (a - 1) / np.maximum(b, 1e-6)


def ball(p, c, r):
    return np.linalg.norm(p - V(*c), axis=-1) - r


def limb(p, a, b, ra, rb=None):
    """A capsule whose ends may differ."""
    rb = ra if rb is None else rb
    a, b = V(*a), V(*b)
    d = b - a
    t = np.clip(((p - a) @ d) / float(d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def chain(p, pts, rs, k=0.0):
    d = None
    for i in range(len(pts) - 1):
        e = limb(p, pts[i], pts[i + 1], rs[i], rs[i + 1])
        d = e if d is None else (join(d, e, k) if k else np.minimum(d, e))
    return d


def join(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def cut(a, b, k):
    """a without b."""
    return -join(-a, b, k)


def both(a, b, k):
    return -join(-a, -b, k)


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mir(p):
    """Both sides at once."""
    return np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)


_rng = np.random.default_rng(7)
_grid = _rng.random((32, 32, 32)).astype(np.float32) * 2 - 1


def noise(p, f):
    """Smooth, repeating every 32/f metres."""
    q = np.asarray(p, dtype=np.float32) * f
    i = np.floor(q).astype(np.int32)
    t = q - i
    t = t * t * (3 - 2 * t)
    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (
                    (t[..., 0] if dx else 1 - t[..., 0])
                    * (t[..., 1] if dy else 1 - t[..., 1])
                    * (t[..., 2] if dz else 1 - t[..., 2])
                )
                r = r + w * _grid[(i[..., 0] + dx) % 32, (i[..., 1] + dy) % 32, (i[..., 2] + dz) % 32]
    return r


# ------------------------------------------------------------------- meshes


def mesh(f, lo, hi, h):
    """Quads on the skin of a field: points and faces."""
    lo, hi = np.array(lo, dtype=np.float64), np.array(hi, dtype=np.float64)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    x = np.arange(n[0]) * h + lo[0]
    y = np.arange(n[1]) * h + lo[1]
    z = np.arange(n[2]) * h + lo[2]
    out = np.empty(n, dtype=np.float32)
    yy, zz = np.meshgrid(y, z, indexing="ij")
    for i in range(0, n[0], 24):
        xs = x[i : i + 24]
        p = np.empty((len(xs), n[1], n[2], 3), dtype=np.float32)
        p[..., 0] = xs[:, None, None]
        p[..., 1] = yy
        p[..., 2] = zz
        out[i : i + 24] = f(p)
    band = 4 * h
    g = vdb.FloatGrid(band)
    g.copyFromArray(np.clip(out, -band, band))
    pts, quads = g.convertToQuads(0.0)
    return pts.astype(np.float64) * h + lo, quads.astype(np.int64)[:, ::-1]


def srgb(h):
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


PARTS = []


def outwards(p, f):
    """Turns a closed shape's faces to look out: its volume says which way."""
    p = np.asarray(p) - np.mean(p, 0)
    a, b, c, d = (p[f[:, i]] for i in range(4))
    v = np.einsum("ij,ij->i", a, np.cross(b, c)).sum() + np.einsum("ij,ij->i", a, np.cross(c, d)).sum()
    return f if v > 0 else f[:, ::-1]


def part(name, pts, faces, mat, bone, col=None, uv=None, weights=None):
    """pts in her own metres. bone: a name, or `weights` {name: array}."""
    faces = np.asarray(faces)
    if name in ("collar", "lidL"):  # open ones: up, and away from her eye
        c = V(0, 1.1, 0) if name == "collar" else EYE + HEAD
        a, b, d = (np.asarray(pts)[faces[:, i]] for i in (0, 1, 2))
        if np.einsum("ij,ij->i", np.cross(b - a, d - a), a - c).sum() < 0:
            faces = faces[:, ::-1]
    elif name != "lens":
        faces = outwards(pts, faces)
    PARTS.append(
        dict(name=name, pts=np.asarray(pts), faces=faces, mat=mat, col=col, uv=uv,
             weights=weights or {bone: np.ones(len(pts))})
    )
    return PARTS[-1]


def ringuv(pts, c, r, size, h0=0.0):
    """Cloth wound round an upright axis: u by the angle, its seam behind."""
    a = np.arctan2(pts[:, 0] - c[0], pts[:, 2] - c[1])
    return np.stack([a * r / size, (pts[:, 1] - h0) / size], -1)


def tube(path, rs, n=10, caps=True):
    path = np.asarray(path, dtype=float)
    rs = np.broadcast_to(np.asarray(rs, dtype=float), (len(path),))
    t = np.gradient(path, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
    up = V(0.13, 0.27, 0.95)
    pts, faces = [], []
    u = np.cross(t[0], up)
    for i in range(len(path)):
        u = u - t[i] * (u @ t[i])
        u /= np.linalg.norm(u) + 1e-12
        w = np.cross(t[i], u)
        for j in range(n):
            a = j / n * 2 * math.pi
            pts.append(path[i] + rs[i] * (math.cos(a) * u + math.sin(a) * w))
    for i in range(len(path) - 1):
        for j in range(n):
            k = (j + 1) % n
            faces.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    if caps:
        pts += [path[0], path[-1]]
        e = len(pts)
        for j in range(n):
            k = (j + 1) % n
            faces.append((e - 2, e - 2, k, j))
            m = (len(path) - 1) * n
            faces.append((e - 1, e - 1, m + j, m + k))
    return np.array(pts), np.array(faces)


def curve(pts, n):
    """A smooth line through the points (Catmull-Rom)."""
    p = np.asarray(pts, dtype=float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    m = len(p) - 3
    for t in np.linspace(0, m, n):
        i = min(int(t), m - 1)
        s = t - i
        a, b, c, d = p[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s**2 + (3 * b - a - 3 * c + d) * s**3))
    return np.array(out)


def ringtube(c, r, w, n=40, m=10, tilt=(0, 0), squash=1.0):
    """A hoop in the xy plane, turned by tilt (about x, about y)."""
    a = np.arange(n) / n * 2 * math.pi
    b = np.arange(m) / m * 2 * math.pi
    A, Bb = np.meshgrid(a, b, indexing="ij")
    x = (r + w * np.cos(Bb)) * np.cos(A)
    y = (r + w * np.cos(Bb)) * np.sin(A) * squash
    z = w * np.sin(Bb)
    p = np.stack([x, y, z], -1).reshape(-1, 3) @ rot(*tilt).T + np.array(c)
    f = [
        (i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m, i * m + (j + 1) % m)
        for i in range(n)
        for j in range(m)
    ]
    return p, np.array(f)


def rot(ax=0.0, ay=0.0, az=0.0):
    cx, sx, cy, sy, cz, sz = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z


def merge(*ms):
    P, F, n = [], [], 0
    for p, f in ms:
        P.append(p)
        F.append(np.asarray(f) + n)
        n += len(p)
    return np.vstack(P), np.vstack(F)


# ------------------------------------------------------------- her measures

HEAD = V(0, 1.408, 0.034)  # between her ears, where the head's own sums start
NECK = V(0, 1.285, 0.005)  # the head turns about this
HIPS = V(0, 0.90, 0)
WAIST = V(0, 0.98, 0)
SHOULDER = V(0.158, 1.195, -0.012)
UPPER, LOWER = 0.235, 0.215
EYE = V(0.0365, 0.004, 0.0745)  # from HEAD
EYE_R = 0.0215


# --------------------------------------------------------------------- head


def face(q, fine=True):
    """Skin of the head, from HEAD."""
    p = mir(q)
    d = egg(p, (0, 0.045, -0.012), (0.091, 0.098, 0.104))
    d = join(d, egg(p, (0, -0.03, 0.02), (0.074, 0.08, 0.075)), 0.03)
    d = join(d, egg(p, (0.046, -0.033, 0.062), (0.036, 0.032, 0.033)), 0.03)  # cheeks
    d = join(d, egg(p, (0.044, -0.072, 0.034), (0.029, 0.027, 0.032)), 0.03)  # jowls
    d = join(d, egg(p, (0, -0.064, 0.076), (0.033, 0.026, 0.023)), 0.024)  # round her mouth
    d = join(d, ball(p, (0, -0.0985, 0.071), 0.0185), 0.026)  # chin
    d = join(d, egg(p, (0, -0.111, 0.026), (0.043, 0.02, 0.038)), 0.028)  # and the other one
    d = join(d, limb(p, (0.012, 0.037, 0.086), (0.057, 0.034, 0.066), 0.0125, 0.01), 0.02)  # brow
    d = cut(d, egg(p, (0.037, 0.004, 0.102), (0.0255, 0.0195, 0.021)), 0.014)  # sockets
    # Lids: a shell over each eye, open in the middle.
    e = p - EYE
    lid = np.linalg.norm(e, axis=-1) - (EYE_R + 0.003)
    ex = e[..., 0] + 0.001
    top = 0.0084 - 22 * ex**2
    low = -0.0098 + 20 * ex**2
    gap = np.maximum(np.maximum(e[..., 1] - top, low - e[..., 1]), -e[..., 2])
    lid = cut(lid, gap * 0.8, 0.003)
    d = join(d, lid, 0.006)
    d = np.maximum(d, -(np.linalg.norm(e, axis=-1) - (EYE_R + 0.0002)))
    # A soft bag under each eye.
    bag = chain(p, [(0.018, -0.017, 0.0935), (0.037, -0.0235, 0.093), (0.056, -0.016, 0.079)], [0.003, 0.0052, 0.003])
    d = join(d, bag, 0.012)
    # A nose to be proud of.
    nose = limb(p, (0, 0.022, 0.089), (0, -0.02, 0.117), 0.0095, 0.0135)
    nose = join(nose, egg(p, (0, -0.0275, 0.1235), (0.0195, 0.0178, 0.0185)), 0.012)
    nose = join(nose, egg(p, (0.0165, -0.0325, 0.108), (0.0095, 0.0085, 0.0115)), 0.009)
    nose = cut(nose, egg(p, (0.0085, -0.0455, 0.1155), (0.0042, 0.0045, 0.0065)), 0.003)
    d = join(d, nose, 0.014)
    # Ears.
    ear = egg(p, (0.096, 0.0, -0.012), (0.0125, 0.034, 0.02))
    ear = cut(ear, egg(p, (0.108, 0.001, -0.007), (0.0085, 0.022, 0.0115)), 0.006)
    ear = join(ear, egg(p, (0.094, -0.033, -0.004), (0.008, 0.011, 0.009)), 0.008)
    d = join(d, ear, 0.01)
    # Neck.
    d = join(d, limb(p, (0, -0.08, -0.024), (0, -0.2, -0.04), 0.045, 0.052), 0.03)
    # Lines a long life of laughing leaves.
    smile = chain(p, [(0.0205, -0.034, 0.1), (0.035, -0.046, 0.094), (0.044, -0.064, 0.083), (0.0435, -0.079, 0.072)], [0.0026, 0.0028, 0.002, 0.0008])
    d = cut(d, smile, 0.012)
    # The mouth: a soft line, up at the ends.
    mx, my, mz = p[..., 0], p[..., 1], p[..., 2]
    line = -0.0655 + 6.5 * mx**2
    up = chain(p, [(0, -0.0605, 0.0995), (0.012, -0.0597, 0.0965), (0.0285, -0.0572, 0.0875)], [0.0044, 0.0046, 0.0018])
    low = chain(p, [(0, -0.0715, 0.0975), (0.012, -0.0708, 0.0945), (0.0275, -0.0622, 0.087)], [0.0054, 0.0052, 0.0018])
    d = join(d, join(up, low, 0.001), 0.006)
    slit = np.maximum(np.maximum(np.abs(my - line) - 0.0009, mx - 0.0325), 0.08 - mz)
    d = cut(d, slit, 0.0035)
    d = cut(d, ball(p, (0.0335, -0.0572, 0.0905), 0.0022), 0.009)  # dimples at the corners
    if fine:
        brow = sstep(0.045, 0.06, my) * sstep(0.105, 0.085, my) * sstep(0.03, 0.05, mz) * sstep(0.06, 0.04, mx)
        d = d + brow * 0.0007 * np.cos((my + 0.0025 * np.cos(mx * 70)) * 2 * math.pi / 0.0125)
        # Crow's feet, out from the corner of the eye.
        cx, cy = mx - 0.055, my - 0.003
        a = np.arctan2(cy, np.maximum(cx, 1e-5))
        r = np.hypot(cx, cy)
        crow = sstep(0.006, 0.012, r) * sstep(0.03, 0.017, r) * (cx > 0) * sstep(0.95, 0.7, np.abs(a)) * sstep(0.0, 0.03, mz)
        d = d + crow * 0.0008 * np.cos(a * 11)
        d = d + 0.0006 * noise(q, 140) + 0.0009 * noise(q, 48)
    return d


def skincolor(q):
    p = mir(q)
    base = srgb("#e3b196")
    c = np.tile(base, (len(p), 1))

    def tint(w, h):
        nonlocal c
        w = np.clip(w, 0, 1)[:, None]
        c = c * (1 - w) + srgb(h) * w

    near = lambda at, r: np.exp(-(np.linalg.norm((p - V(*at)) / V(*r), axis=-1) ** 2))
    n = noise(q, 60)
    tint(0.25 + 0.2 * n, "#d99a7e")
    tint(near((0.05, -0.034, 0.075), (0.026, 0.022, 0.05)) * (0.72 + 0.25 * noise(q, 90)), "#d9614f")
    tint(near((0, -0.03, 0.14), (0.018, 0.016, 0.02)) * 0.62, "#d8695a")
    tint(near((0.1, 0, -0.01), (0.014, 0.035, 0.03)) * 0.55, "#d6705c")
    tint(near((0, -0.11, 0.09), (0.02, 0.014, 0.03)) * 0.25, "#dc7f6b")
    tint(near((0.037, -0.014, 0.09), (0.02, 0.01, 0.03)) * 0.3, "#b9796f")
    lip = np.minimum(
        chain(p, [(0, -0.0608, 0.0995), (0.012, -0.0600, 0.0965), (0.028, -0.0572, 0.0875)], [0.0042, 0.0044, 0.0016]),
        chain(p, [(0, -0.0712, 0.0975), (0.012, -0.0706, 0.0945), (0.027, -0.0622, 0.087)], [0.0052, 0.005, 0.0016]),
    )
    tint(sstep(0.0022, 0.0002, lip) * 0.8, "#b9544f")
    spot = sstep(0.52, 0.7, noise(q + 3.1, 130)) * sstep(0.0, 0.06, p[:, 1] + 0.03)
    tint(spot * 0.3, "#b07a58")
    return c


BUN = V(0, 0.168, -0.052)
AXIS = V(0, 0.93, -0.37)  # the hair is drawn up towards the bun, along this


def hairway(q):
    """Where a strand lies: round the bun's axis, and how far from it."""
    k = AXIS / np.linalg.norm(AXIS)
    w = q - V(0, 0.045, -0.02)
    h = w @ k
    x = w[..., 0]
    f = w @ np.cross(V(1, 0, 0), k)
    return np.arctan2(x, f), h


def hair(q):
    p = mir(q)
    d = egg(p, (0, 0.049, -0.02), (0.1005, 0.1045, 0.108))
    a, h = hairway(q)
    az = a + 0.05 * noise(q, 24)
    lock = 0.0034 * np.abs(np.sin(az * 15 + 1.2 * np.sin(h * 30))) ** 0.7
    lock = lock + 0.0012 * np.sin(az * 61 + h * 25) + 0.0005 * np.sin(az * 173 + 40 * h)
    # The hairline: high in the middle, down past the temples, behind the ears.
    mx, my, mz = p[..., 0], p[..., 1], p[..., 2]
    front = 0.094 - 0.2 * np.maximum(mx - 0.015, 0) - 11 * np.maximum(mx - 0.04, 0) ** 2
    line = (front - my) - np.maximum(0.052 - mz, 0) * 1.5
    line = (line - 0.0016 * np.sin(az * 31) - 0.0016 * np.sin(az * 74 + 1)) * 0.75
    full = sstep(0.0, -0.034, line)
    d = d + 0.0062 * (1 - full) - lock * (0.35 + 0.65 * full) - 0.004 * full * np.exp(-(((line + 0.045) / 0.03) ** 2))
    d = both(d, line, 0.003)
    ear = egg(p, (0.1, 0.0, -0.008), (0.03, 0.036, 0.021))
    d = cut(d, ear, 0.01)
    d = np.maximum(d, -0.085 - my)
    # Loose at the temples.
    puff = egg(p, (0.082, 0.045, 0.028), (0.0175, 0.03, 0.026)) - 0.0025 * np.sin(az * 40 + my * 120)
    d = join(d, puff, 0.012)
    # The bun: a rope of hair wound three times round.
    b = q - BUN
    k = AXIS / np.linalg.norm(AXIS)
    hh = b @ k
    fx = b[..., 0]
    fz = b @ np.cross(V(1, 0, 0), k)
    ang = np.arctan2(fz, fx)
    rr = np.hypot(fx, fz)
    t = ang / (2 * math.pi)
    bun = ball(q, BUN + k * 0.006, 0.037)
    for i in range(4):
        s = i + t
        R = 0.046 - 0.0095 * s
        H = -0.014 + 0.0125 * s
        rad = 0.0165 - 0.0012 * s
        dd = np.hypot(rr - R, hh - H) - rad
        twist = np.arctan2(hh - H, rr - R)
        dd = dd - 0.0015 * np.abs(np.sin(twist * 3.5 + ang * 3.0)) - 0.0006 * np.sin(twist * 14 + ang * 11)
        bun = join(bun, dd * 0.9, 0.003)
    return np.minimum(d, bun)


def haircolor(q):
    a, h = hairway(q)
    s = 0.5 + 0.5 * np.sin(a * 97 + 3 * noise(q, 30)) * np.sin(a * 41 + 1.3)
    s = 0.6 * s + 0.4 * (0.5 + 0.5 * noise(np.stack([a * 2.0, h * 2, a * 0], -1), 30))
    lo, hi = srgb("#a9a29b"), srgb("#efe9df")
    return lo + (hi - lo) * np.clip(s, 0, 1)[:, None]


def brush(path, n, r0, L, spread, seed, lift=0.0015):
    """Short hairs along a line: eyebrows."""
    g = np.random.default_rng(seed)
    ms = []
    p = curve(path, 60)
    for _ in range(n):
        t = g.random()
        i = int(t * 58)
        at = p[i] + g.normal(0, spread, 3) * V(0.6, 1, 0.5)
        way = p[i + 1] - p[i]
        way = way / np.linalg.norm(way)
        way = way + V(0, g.normal(0.25, 0.25), g.normal(0.12, 0.12))
        l = L * g.uniform(0.6, 1.15)
        mid = at + way * l * 0.5 + V(0, 0, lift)
        ms.append(tube(np.array([at, mid, at + way * l - V(0, 0.001, 0)]), [r0, r0 * 0.9, r0 * 0.2], 4, False))
    return merge(*ms)


def make_head():
    P, F = mesh(face, (-0.125, -0.19, -0.13), (0.125, 0.155, 0.155), 0.0016)
    part("face", P + HEAD, F, "skin", "head", col=skincolor(P))
    say("face", len(F))
    P, F = mesh(hair, (-0.13, -0.1, -0.15), (0.13, 0.25, 0.12), 0.0016)
    part("hair", P + HEAD, F, "hair", "head", col=haircolor(P))
    say("hair", len(F))

    for s, side in ((1, "L"), (-1, "R")):
        c = V(s * EYE[0], EYE[1], EYE[2])
        # An eye: white, a blue-grey iris, a wet shine.
        n, m = 40, 48
        th = np.linspace(0, math.pi, n)
        ph = np.arange(m) / m * 2 * math.pi
        T, Ph = np.meshgrid(th, ph, indexing="ij")
        d = np.stack([np.sin(T) * np.cos(Ph), np.sin(T) * np.sin(Ph), np.cos(T)], -1).reshape(-1, 3)
        pts = d * EYE_R
        a = np.arccos(np.clip(d[:, 2], -1, 1)) * EYE_R
        pts[:, 2] += 0.0012 * np.exp(-((a / 0.007) ** 2))
        spoke = 0.5 + 0.5 * np.sin(np.arctan2(d[:, 1], d[:, 0]) * 24)
        iris = srgb("#5f86a0") * (0.7 + 0.5 * spoke[:, None])
        col = np.tile(srgb("#efe6da"), (len(pts), 1))
        k = sstep(0.0102, 0.0095, a)[:, None]
        col = col * (1 - k) + iris * k
        k = (sstep(0.0102, 0.0092, a) * sstep(0.0078, 0.0092, a))[:, None] * 0.75
        col = col * (1 - k) + srgb("#2c3d4c") * k
        k = sstep(0.0058, 0.0052, a)[:, None]
        col = col * (1 - k) + srgb("#0b0909") * k
        f = [(i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n - 1) for j in range(m)]
        part("eye" + side, pts + c + HEAD, np.array(f), "eye", "eye" + side, col=col)
        # Her brow, white and busy.
        path = [(s * 0.0155, 0.0325, 0.1005), (s * 0.031, 0.0405, 0.0975), (s * 0.046, 0.041, 0.0875), (s * 0.06, 0.0345, 0.073)]
        bp, bf = brush(path, 210, 0.00062, 0.0125, 0.0019, 3 + s)
        part("brow" + side, bp + HEAD, bf, "hair", "brow" + side, col=np.tile(srgb("#e9e2d6"), (len(bp), 1)))
    # Round brass spectacles, a little way down her nose.
    gl = []
    for s in (-1, 1):
        gl.append(ringtube((s * 0.0402, -0.002, 0.1165), 0.0315, 0.0016, 56, 8, (-0.1, s * 0.16)))
        arm = curve([(s * 0.0712, 0.004, 0.1115), (s * 0.088, 0.006, 0.07), (s * 0.101, 0.009, 0.02), (s * 0.1055, 0.006, -0.012), (s * 0.103, -0.012, -0.03)], 24)
        gl.append(tube(arm, 0.0012, 7))
    gl.append(tube(curve([(-0.0100, 0.004, 0.1215), (0, 0.0085, 0.1232), (0.0100, 0.004, 0.1215)], 12), 0.0014, 7))
    p, f = merge(*gl)
    part("specs", p + HEAD, f, "brass", "head")
    for s in (-1, 1):
        n, m = 7, 40
        pts, fs = [], []
        R = rot(-0.1, s * 0.16)
        for i in range(n):
            for j in range(m):
                a = j / m * 2 * math.pi
                r = 0.0312 * i / (n - 1)
                pts.append(R @ V(r * math.cos(a), r * math.sin(a), 0.002 * (1 - (i / (n - 1)) ** 2)) + V(s * 0.0402, -0.002, 0.1165))
        for i in range(n - 1):
            for j in range(m):
                fs.append((i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m))
        part("lens", np.array(pts) + HEAD, np.array(fs), "glass", "head")
    # Two knitting needles through the bun, and a pearl in each ear.
    for s, c in ((1, "red"), (-1, "teal")):
        a = V(-s * 0.082, 0.135, -0.03)
        b = V(s * 0.088, 0.225, -0.075)
        d = (b - a) / np.linalg.norm(b - a)
        p, f = tube(np.array([a - d * 0.012, a, b]), [0.0003, 0.0021, 0.0021], 10)
        q, g = mesh(lambda x: ball(x, b + d * 0.004, 0.0062), b - 0.015, b + 0.015, 0.002)
        part("needle", *merge((p + HEAD, f), (q + HEAD, g)), c, "head")
        e = V(s * 0.0985, -0.047, -0.001)
        q, g = mesh(lambda x: ball(x, e, 0.0058), e - 0.01, e + 0.01, 0.0012)
        part("pearl", q + HEAD, g, "pearl", "head")
    # Wisps that got away: at her temples, her neck and out of the bun.
    g = np.random.default_rng(5)
    ms = []
    for i in range(90):
        s = 1 if i % 2 else -1
        if i < 46:
            at = V(s * g.uniform(0.079, 0.088), g.uniform(0.01, 0.05), g.uniform(0.03, 0.055))
            way = V(s * g.uniform(0.05, 0.3), -1, g.uniform(-0.25, 0.2))
            side = V(s * g.uniform(-0.3, 0.5), 0, g.uniform(-0.8, 0.5))
            L = g.uniform(0.02, 0.05)
        else:
            a = g.uniform(0, 2 * math.pi)
            o = V(math.cos(a), g.uniform(-0.1, 0.7), math.sin(a))
            at = BUN + o * V(0.045, 0.03, 0.045)
            side = np.cross(o, V(0, 1, 0)) * s
            way = side * 0.8 + o * g.uniform(0.25, 0.6)
            side = -o * 0.9 + V(0, g.uniform(-0.4, 0.5), 0)
            L = g.uniform(0.02, 0.042)
        way = way / np.linalg.norm(way)
        ms.append(tube(curve([at, at + way * L * 0.5 + side * L * 0.1, at + way * L * 0.85 + side * L * 0.5], 7), np.linspace(0.00042, 0.0001, 7), 4, False))
    p, f = merge(*ms)
    part("wisps", p + HEAD, f, "hair", "head", col=np.tile(srgb("#eae4da"), (len(p), 1)))


# --------------------------------------------------------------------- body


def torso(p):
    m = mir(p)
    d = egg(m, (0, 0.955, 0.012), (0.158, 0.145, 0.132))
    d = join(d, egg(m, (0, 1.115, -0.008), (0.138, 0.125, 0.112)), 0.06)
    d = join(d, egg(m, (0.058, 1.075, 0.066), (0.072, 0.066, 0.06)), 0.05)
    d = join(d, limb(m, (0.02, 1.215, -0.02), (0.135, 1.192, -0.014), 0.058, 0.05), 0.05)
    d = join(d, egg(m, (0, 1.17, -0.052), (0.115, 0.095, 0.07)), 0.05)  # a bit of a stoop
    return d


def cardigan(p):
    d = torso(p)
    m = mir(p)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    # Loose over the hips.
    a = np.arctan2(x, z)
    r = np.hypot(x / 1.12, z)
    low = 0.96 - y
    d = join(d, np.maximum(r - (0.158 + 0.062 * np.clip(low / 0.13, 0, 1)), np.abs(y - 0.89) - 0.09), 0.04)
    wave = 0.0035 * np.sin(a * 7 + 1.5 * np.sin(a * 2)) * sstep(1.0, 0.84, y)
    sag = 0.0045 * np.sin((y + 0.05 * np.abs(x) * 4 + 0.02 * noise(p, 6)) * 72) * np.exp(-(((y - 0.965) / 0.05) ** 2))
    d = d - wave - sag - 0.005 * noise(p, 9)
    # The ribbed band at the bottom pulls it in.
    band = sstep(0.872, 0.862, y)
    d = d + band * (0.006 - 0.0022 * np.abs(np.sin(a * 62)))
    d = np.maximum(d, 0.815 - y)
    # Buttoned down the front, on a band of its own, to a V at the neck.
    v = np.abs(x - 0.004) - np.maximum(0, (y - 1.115)) * 0.62
    edge = np.abs(x - 0.004) - 0.0165 - np.maximum(0, (y - 1.115)) * 0.62
    isfront = sstep(0.0, 0.03, z)
    d = d - isfront * sstep(0.003, -0.001, edge) * 0.0045
    neck = np.maximum(v + 0.0, 1.11 - y)
    d = np.where(z > 0, cut(d, np.maximum(neck, -z), 0.004), d)
    d = cut(d, limb(p, (0, 1.2, 0.0), (0, 1.36, 0.006), 0.062, 0.085), 0.008)
    return d


def blouse(p):
    d = torso(p) + 0.006
    d = join(d, limb(p, (0, 1.2, -0.012), (0, 1.258, -0.004), 0.072, 0.06), 0.03)
    d = np.maximum(d, 1.05 - p[..., 1])
    return np.maximum(d, p[..., 1] - 1.262)


def pleat(a):
    """0 to 1 to 0: soft, deep folds."""
    return 0.5 + 0.5 * np.sin(a * 11 + 0.9 * np.sin(a * 3 + 1) + 0.5 * np.sin(a * 11))


def skirtr(p):
    y = p[..., 1]
    t = np.clip((0.97 - y) / 0.65, 0, 1)
    a = np.arctan2(p[..., 0], p[..., 2])
    r = 0.138 + 0.052 * sstep(0, 0.3, t) + 0.062 * t
    return r + (pleat(a) - 0.5) * 0.034 * t**1.1 + 0.006 * np.sin(a * 4 + y * 9) * t


def skirt(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    r = np.hypot(x / 1.08, z)
    d = (r - skirtr(p)) * 0.9
    shell = np.maximum(d, -(d + 0.006))
    hem = 0.325 + 0.004 * np.sin(np.arctan2(x, z) * 5)
    roll = np.hypot(d + 0.004, y - hem - 0.004) - 0.0055
    return join(np.maximum(np.maximum(shell, y - 0.96), hem - y), roll, 0.004)


def apron(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    a = np.arctan2(x, z)
    r = np.hypot(x / 1.08, z)
    t = np.clip((0.97 - y) / 0.65, 0, 1)
    flat = 0.138 + 0.052 * sstep(0, 0.3, t) + 0.066 * t + 0.019 * t
    flat = flat + 0.005 * np.sin(a * 9 + 2) * t + 0.0025 * np.sin(a * 23 + 5 * t) * t
    d = np.abs(r - flat - 0.002) - 0.0018
    w = 0.118 + 0.05 * t + 0.003 * np.abs(np.sin(y * 95))
    low = 0.445 + 0.12 * np.maximum(np.abs(x) - 0.1, 0) + 0.006 * np.abs(np.sin(x * 78))
    e = np.maximum(np.maximum(np.abs(x) - w, low - y), np.maximum(y - 0.965, -z))
    d = both(d, e, 0.003)
    # A hem, turned over.
    hem = np.maximum(np.abs(r - flat - 0.0025) - 0.0026, np.maximum(np.abs(e + 0.010) - 0.0008, e))
    d = np.minimum(d, hem)
    # A pocket, with something in it.
    px, py = x - 0.052, y - 0.72
    pk = np.maximum(np.abs(px) - 0.043 + 0.12 * np.maximum(-py - 0.02, 0), np.abs(py) - 0.045)
    bulge = 0.004 * np.exp(-((px / 0.03) ** 2) - ((py / 0.03) ** 2))
    d = np.minimum(d, both(np.abs(r - flat - 0.0045 - bulge) - 0.002, pk, 0.003))
    return d


def sleeve(q):
    """Hanging from the shoulder at 0, down -y. The elbow is at -UPPER."""
    y = q[..., 1]
    L = UPPER + LOWER
    d = chain(q, [(0, 0.0, 0), (0, -0.1, 0), (0, -UPPER, -0.002), (0, -L + 0.045, 0)], [0.058, 0.056, 0.049, 0.045], 0.02)
    a = np.arctan2(q[..., 0], q[..., 2])
    # Cloth bunches at the elbow and above the cuff.
    s = np.exp(-(((y + UPPER) / 0.05) ** 2)) + 0.9 * np.exp(-(((y + L - 0.075) / 0.032) ** 2)) + 0.25
    d = d - 0.0042 * s * np.sin(y * 165 + 1.6 * np.sin(a + 0.6) + 2.0 * noise(q, 12)) - 0.003 * noise(q, 16)
    cuff = np.hypot(q[..., 0], q[..., 2]) - (0.0335 - 0.0021 * np.abs(np.sin(a * 17)))
    cuff = np.maximum(cuff, np.abs(y + L - 0.018) - 0.027)
    d = join(d, cuff, 0.012)
    return np.maximum(d, -(L + 0.008) - y)


def hand(q, grip):
    """Her hand, hanging from the wrist at 0: fingers down, palm to her side
    (-x for the left), thumb forwards. `grip`: round a handle, or pointing."""
    # palm
    d = egg(q, (0.002, -0.045, 0.002), (0.0165, 0.041, 0.032))
    d = join(d, limb(q, (0, 0.02, 0), (0, -0.02, 0), 0.0205, 0.0215), 0.02)
    roots = [(0.003, -0.077, 0.0245), (0.004, -0.083, 0.0085), (0.003, -0.081, -0.008), (0.001, -0.074, -0.0225)]
    lens = [0.034, 0.038, 0.035, 0.028]
    rs = [0.0082, 0.0084, 0.008, 0.0072]
    for i, (r, L, w) in enumerate(zip(roots, lens, rs)):
        if grip == "grip":
            bend = [0.95, 1.5, 1.2]
        elif grip == "point" and i > 0:
            bend = [1.25, 1.65, 1.1]
        elif grip == "point":
            bend = [0.05, 0.12, 0.1]
        else:
            bend = [0.28 + 0.06 * i, 0.38, 0.25]
        at = V(*r)
        ang = 0.0
        pts = [at]
        for k, b in enumerate(bend):
            ang += b
            at = at + V(-math.sin(ang), -math.cos(ang), (0.06 - 0.05 * i) * (1 if k == 0 else 0.3)) * L * [1, 0.68, 0.52][k]
            pts.append(at)
        f = chain(q, pts, [w * 1.05, w * 1.02, w * 0.94, w * 0.84], 0.004)
        f = join(f, ball(q, pts[1], w * 1.12), 0.004)
        d = join(d, f, 0.0065)
    if grip == "open":
        th = [(-0.004, -0.018, 0.022), (-0.012, -0.046, 0.041), (-0.016, -0.071, 0.046)]
    else:
        th = [(-0.006, -0.02, 0.022), (-0.024, -0.05, 0.036), (-0.038, -0.066, 0.022)]
    d = join(d, chain(q, th, [0.0125, 0.0098, 0.0082], 0.006), 0.011)
    return d + 0.0006 * noise(q, 120) + 0.0008 * noise(q, 55)


def handcolor(q):
    c = np.tile(srgb("#e0ab8f"), (len(q), 1))
    w = np.clip(sstep(-0.07, -0.13, q[:, 1]) * 0.45 + 0.15 * noise(q, 70), 0, 1)[:, None]
    c = c * (1 - w) + srgb("#d57d68") * w
    s = (sstep(0.5, 0.7, noise(q + 9, 150)) * 0.35)[:, None]
    return c * (1 - s) + srgb("#a8714f") * s


def slipper(q):
    """From under her ankle, at the floor."""
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = egg(q, (0, 0.03, 0.06), (0.047, 0.042, 0.088))
    d = join(d, egg(q, (0, 0.036, -0.03), (0.039, 0.045, 0.05)), 0.05)
    d = both(d, -(y - 0.010), 0.006)
    hole = np.maximum(limb(q, (0, 0.06, -0.02), (0, 0.16, -0.03), 0.035, 0.05), 0.045 - y)
    d = cut(d, hole, 0.006)
    return d - 0.0012 * noise(q, 60)


def sole(q):
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = join(egg(q, (0, 0.03, 0.06), (0.049, 0.042, 0.090)), egg(q, (0, 0.036, -0.03), (0.041, 0.045, 0.052)), 0.05)
    return both(d, np.abs(y - 0.006) - 0.006, 0.003)


def leg(q):
    y = q[..., 1]
    d = chain(q, [(0, 0.05, -0.02), (0, 0.1, -0.026), (0, 0.24, -0.032), (0, 0.42, -0.02)], [0.033, 0.031, 0.045, 0.05], 0.02)
    return d - 0.0022 * np.sin(y * 210 + 2 * noise(q, 18)) * np.exp(-(((y - 0.095) / 0.03) ** 2))


def fluff(c, r, n, seed, length):
    """A bobble of wool."""
    g = np.random.default_rng(seed)
    ms = []
    for _ in range(n):
        d = g.normal(0, 1, 3)
        d /= np.linalg.norm(d)
        side = np.cross(d, g.normal(0, 1, 3)) * 0.5
        a = V(*c) + d * r * 0.3
        L = r * g.uniform(0.85, 1.1)
        ms.append(tube(np.array([a, a + d * L * 0.5, a + (d + side * 0.4) * L * 0.9]), [length, length, length * 0.5], 4, False))
    return merge(*ms)


def make_body():
    P, F = mesh(cardigan, (-0.24, 0.79, -0.2), (0.24, 1.3, 0.2), 0.0032)
    part("cardigan", P, F, "knit", "chest", uv=ringuv(P, (0, 0), 0.155, 1),
         weights=bend(P, "hips", "chest", 0.88, 1.0))
    P, F = mesh(blouse, (-0.2, 1.04, -0.2), (0.2, 1.29, 0.2), 0.003)
    part("blouse", P, F, "linen", "chest", uv=ringuv(P, (0, 0), 0.12, 1))
    say("torso")
    # A lace collar: two rounds, scalloped.
    n, m = 220, 26
    # It lies on her shoulders, over the edges of what is beneath and not in them.
    under = lambda q: join(torso(q) - 0.0085, limb(q, (0, 1.2, -0.012), (0, 1.258, -0.004), 0.074, 0.062), 0.03)
    a = np.linspace(-math.pi + 0.0, math.pi, n)
    ms, uvs = [], []
    for s in (1, -1):
        A = np.linspace(0.055, math.pi, n) * s
        R = np.linspace(0, 1, m)
        AA, RR = np.meshgrid(A, R, indexing="ij")
        wide = 0.052 + 0.012 * np.cos(AA) + 0.0045 * np.abs(np.sin(AA * 8))
        r = 0.055 + RR * wide
        x = np.sin(AA) * r * 1.12
        z = np.cos(AA) * r * 0.95 - 0.004
        y = 1.263 - 0.018 * RR - 0.034 * RR**1.8 - 0.012 * np.cos(AA) * (1 - 0.3 * RR)
        pts = np.stack([x, y, z], -1).reshape(-1, 3)
        # Laid on whatever is under it.
        for _ in range(8):
            d = under(pts.astype(np.float32))
            e = 0.002
            gr = np.stack([under((pts + np.eye(3)[i] * e).astype(np.float32)) - d for i in range(3)], -1) / e
            gr /= np.linalg.norm(gr, axis=1, keepdims=True) + 1e-6
            edge = RR.reshape(-1) ** 0.5
            pts = pts - gr * np.where(d < 0, d, np.clip(d, 0, 0.004) * 0.8 * edge)[:, None]
        f = [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(n - 1) for j in range(m - 1)]
        f = np.array(f)
        ms.append((pts, f if s > 0 else f[:, ::-1]))
        uvs.append(np.stack([AA.reshape(-1) * 8 / math.pi, RR.reshape(-1)], -1))
    p, f = merge(*ms)
    q = part("collar", p, f, "lace", "chest", uv=np.vstack(uvs))
    ni, mi = list(range(0, n, 4)), [0, 5, 10, 15, 20, 23, 25]
    ids = [[k * n * m + i * m + j for j in mi] for k in range(2) for i in ni]
    a_ = len(ni)
    low = [(k * a_ + i, k * a_ + i + 1, j) for k in range(2) for i in range(a_ - 1) for j in range(len(mi) - 1)]
    flip = np.cross(p[ids[0][1]] - p[ids[0][0]], p[ids[1][0]] - p[ids[0][0]])[1]
    fs = []
    for i, i2, j in low:
        g = (i * 7 + j, i2 * 7 + j, i2 * 7 + j + 1, i * 7 + j + 1)
        a, b, d = (p[ids[v // 7][v % 7]] for v in g[:3])
        fs.append(g if np.cross(b - a, d - a)[1] > 0 else g[::-1])
    flat = np.stack([q["uv"][:, 0] * math.pi / 8 * 0.1 + np.repeat([0, 1], n * m), q["uv"][:, 1] * 0.06], -1)
    ids = np.array(ids).ravel()
    q["low"], q["flat"] = (p[ids], np.array(fs)), flat[ids]
    # Brooch, buttons.
    def on(x, y, out):
        z = np.linspace(0.2, 0.02, 400)
        q = np.stack([np.full(400, x), np.full(400, y), z], -1).astype(np.float32)
        d = np.minimum(cardigan(q), blouse(q))
        return V(x, y, z[np.argmax(d < 0)] + out)
    c = on(0, 1.226, 0.011)
    part("brooch", *mesh(lambda q: egg(q, c, (0.0115, 0.0145, 0.006)), c - 0.02, c + 0.02, 0.0012), "teal", "chest")
    p, f = ringtube(c, 0.0125, 0.0022, 40, 8, (-0.25, 0), 1.24)
    part("rim", p, f, "brass", "chest")
    ms = []
    for y in (1.095, 1.035, 0.972, 0.91, 0.848):
        c = on(0.004, y, 0.0025)
        def btn(q, c=c):
            r = np.hypot(q[..., 0] - c[0], q[..., 1] - c[1])
            z = q[..., 2] - c[2]
            d = both(r - 0.0105, np.abs(z) - 0.0024, 0.002)
            d = cut(d, np.hypot(r, (z - 0.006) * 1.2) - 0.0062, 0.001)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    d = np.maximum(d, 0.0011 - np.hypot(q[..., 0] - c[0] - sx * 0.0025, q[..., 1] - c[1] - sy * 0.0025))
            return d
        ms.append(mesh(btn, c - 0.014, c + 0.014, 0.0007))
    p, f = merge(*ms)
    part("buttons", p, f, "horn", "chest", weights=bend(p, "hips", "chest", 0.88, 1.0))
    say("collar")
    P, F = mesh(skirt, (-0.33, 0.3, -0.31), (0.33, 0.98, 0.31), 0.0042)
    part("skirt", P, F, "tweed", "hips", uv=ringuv(P, (0, 0), 0.215, 1))
    P, F = mesh(apron, (-0.2, 0.42, 0.0), (0.2, 0.98, 0.32), 0.0024)
    part("apron", P, F, "apron", "hips", uv=ringuv(P, (0, 0), 0.215, 1))
    say("skirt")
    for s, side in ((1, "L"), (-1, "R")):
        M = V(s, 1, 1)
        sh = SHOULDER * M
        P, F = mesh(sleeve, (-0.09, -0.48, -0.09), (0.09, 0.08, 0.09), 0.003)
        uv = ringuv(P, (0, 0), 0.05, 1)
        y = P[:, 1]
        w = sstep(-UPPER + 0.045, -UPPER - 0.045, y)
        part("sleeve" + side, P * M + sh, F if s > 0 else F[:, ::-1], "knit", None, uv=uv,
             weights={"upper" + side: 1 - w, "lower" + side: w})
        wrist = sh + V(0, -UPPER - LOWER, 0)
        for g in (("open",) if s > 0 else ("grip", "point")):
            P, F = mesh(lambda q: hand(q, g), (-0.1, -0.2, -0.06), (0.05, 0.05, 0.08), 0.0016)
            part("hand" + side + g, P * M + wrist, F if s > 0 else F[:, ::-1], "skin", "hand" + side, col=handcolor(P))
        foot = V(s * 0.085, 0, 0.015)
        R = rot(0, s * 0.16)
        for nm, fn, lo, hi, mat in (
            ("slipper", slipper, (-0.07, -0.01, -0.1), (0.07, 0.1, 0.17), "felt"),
            ("sole", sole, (-0.07, -0.01, -0.1), (0.07, 0.03, 0.17), "sole"),
            ("leg", leg, (-0.07, 0.01, -0.1), (0.07, 0.48, 0.05), "sock"),
        ):
            P, F = mesh(fn, lo, hi, 0.0022)
            uv = np.stack([P[:, 0], P[:, 2] + P[:, 1] * 0.6], -1) if nm != "leg" else ringuv(P, (0, -0.03), 0.04, 1)
            part(nm + side, P @ R.T + foot, F, mat, "foot" + side, uv=uv)
        p, f = fluff((0, 0.083, 0.095), 0.023, 420, 2 + s, 0.0011)
        part("bobble" + side, p @ R.T + foot, f, "wool", "foot" + side)
    # A wedding ring, worn thin.
    p, f = ringtube((0.158 + 0.0025 - 0.001, 1.195 - UPPER - LOWER - 0.094, -0.012 - 0.0085), 0.0088, 0.0011, 30, 8, (math.pi / 2, 0))
    part("ring", p, f, "brass", "handL")


def bend(P, low, high, y0, y1):
    w = sstep(y0, y1, P[:, 1])
    return {low: 1 - w, high: w}


def make_glass():
    """Her magnifying glass, held: in her right hand's own space."""
    wrist = SHOULDER * V(-1, 1, 1) + V(0, -UPPER - LOWER, 0)
    # The handle lies through the fist, along z; the glass is in front.
    at = wrist + V(0.030, -0.0885, 0)
    L = lambda z: at + V(0, 0, z)
    zs = np.array([-0.062, -0.058, -0.05, -0.02, 0.02, 0.05, 0.056])
    rs = np.array([0.001, 0.0085, 0.0105, 0.0095, 0.0085, 0.0095, 0.006])
    p, f = tube(np.array([L(z) for z in zs]), rs, 20)
    part("handle", p, f, "wood", "handR")
    p, f = merge(tube(np.array([L(0.052), L(0.06), L(0.062), L(0.082)]), [0.0112, 0.0112, 0.005, 0.0045], 18),
                 ringtube(L(0.128), 0.0445, 0.0042, 64, 10, (math.pi / 2, 0)))
    part("hoop", p, f, "brass", "handR")
    n, m = 9, 48
    pts = [(0.043 * i / (n - 1) * math.cos(j / m * 2 * math.pi), t * 0.0045 * (1 - (i / (n - 1)) ** 2), 0.043 * i / (n - 1) * math.sin(j / m * 2 * math.pi)) for t in (1, -1) for i in range(n) for j in range(m)]
    fs = []
    for t in range(2):
        o = t * n * m
        for i in range(n - 1):
            for j in range(m):
                q = (o + i * m + j, o + i * m + (j + 1) % m, o + (i + 1) * m + (j + 1) % m, o + (i + 1) * m + j)
                fs.append(q if t == 0 else q[::-1])
    part("magnifier", np.array(pts) + L(0.128), np.array(fs), "glass", "handR")


def make_lantern():
    """A little brass lantern on her apron string."""
    c = V(0.206, 0.735, 0.146)
    ms = [ringtube(c + V(0, 0.072, 0), 0.021, 0.0021, 36, 8)]
    part("cord", *tube(curve([c + V(0, 0.092, 0), c + V(-0.004, 0.13, -0.004), c + V(-0.02, 0.2, -0.015)], 10), 0.0022, 7), "linen", "hips", uv=np.zeros((72, 2)))
    def lathe(prof, n=36):
        p = np.array([(r * math.cos(j / n * 2 * math.pi), y, r * math.sin(j / n * 2 * math.pi)) for r, y in prof for j in range(n)]) + c
        f = np.array([(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)])
        return p, f[:, ::-1]
    ms.append(lathe([(0.0005, 0.052), (0.006, 0.05), (0.008, 0.044), (0.016, 0.038), (0.027, 0.028), (0.029, 0.024), (0.029, 0.020), (0.002, 0.020)]))
    ms.append(lathe([(0.002, -0.034), (0.028, -0.034), (0.031, -0.037), (0.031, -0.046), (0.027, -0.05), (0.001, -0.05)]))
    for i in range(4):
        a = i * math.pi / 2 + 0.78
        x, z = math.cos(a) * 0.026, math.sin(a) * 0.026
        ms.append(tube(np.array([c + V(x, -0.035, z), c + V(x, 0.022, z)]), 0.0017, 8))
    p, f = merge(*ms)
    part("lantern", p, f, "brass", "hips")
    p, f = lathe([(0.001, -0.034), (0.022, -0.034), (0.0225, 0.02), (0.001, 0.02)])
    part("flame", p, f, "lamp", "hips")


# -------------------------------------------------------------------- cloth


def save(name, rgb, data=False):
    h, w = rgb.shape[:2]
    im = bpy.data.images.new(name, w, h, float_buffer=False, is_data=data)
    px = np.ones((h, w, 4), dtype=np.float32)
    if rgb.ndim == 2:
        rgb = np.repeat(rgb[..., None], 3, 2)
    px[..., : rgb.shape[2]] = np.clip(rgb, 0, 1)
    im.pixels.foreach_set(px[::1].ravel())
    im.filepath_raw = os.path.join(OUT, name + ".png")
    im.file_format = "PNG"
    im.save()
    im.pack()
    return im


def tosrgb(c):
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)


def tile(n):
    v, u = np.meshgrid((np.arange(n) + 0.5) / n, (np.arange(n) + 0.5) / n, indexing="ij")
    return u, v


def speck(n, f, seed):
    """Noise that repeats at the edges."""
    g = np.random.default_rng(seed)
    a = g.normal(size=(n, n))
    k = np.fft.fft2(a)
    fx = np.fft.fftfreq(n)[:, None] * n
    fy = np.fft.fftfreq(n)[None] * n
    r = np.hypot(fx, fy)
    out = np.real(np.fft.ifft2(k * np.exp(-((r / f) ** 2))))
    return out / out.std()


def cloths():
    """Each: (size in metres of one tile, colour, height 0..1 in metres)."""
    n = 1024
    u, v = tile(n)
    res = {}
    # Knitting: V over V, 16 stitches to a tile.
    sx, sy = 16, 20
    wob = 0.03 * speck(n, 10, 1)
    U = u * sx + wob
    half = np.floor(U * 2) % 2
    s = (U * 2) % 1
    lean = np.where(half == 0, s, 1 - s)
    t = (v * sy + lean * 0.85 + 0.02 * speck(n, 10, 2)) % 1
    yarn = np.sin(math.pi * s) ** 0.55 * (0.25 + 0.75 * np.sin(math.pi * t) ** 0.55)
    ply = 0.07 * np.sin((lean * 1.0 + t * 1.3) * 2 * math.pi * 2.0)
    h = np.clip(yarn + ply * yarn + 0.035 * speck(n, 180, 3), 0, 1.1)
    heather = 0.5 + 0.17 * speck(n, 40, 4) + 0.1 * speck(n, 200, 5)
    a, b = srgb("#5b1f3f"), srgb("#a04a76")
    c = a + (b - a) * np.clip(heather, 0, 1)[..., None]
    c = c * (0.28 + 0.72 * np.clip(h, 0, 1)[..., None])
    res["knit"] = (0.145, c, h * 0.0034)
    # Tweed: a twill with a windowpane check, and flecks of every colour.
    k = 96
    tw = 0.5 + 0.5 * np.sin(2 * math.pi * (u * k + np.abs(((v * 8) % 2) - 1) * 12 * 0 + v * k))
    thread = 0.5 + 0.5 * np.sin(2 * math.pi * u * k * 2)
    base = srgb("#4c5a45")
    dark = srgb("#2f3a30")
    c = dark + (base - dark) * np.clip(0.55 * tw + 0.45 + 0.16 * speck(n, 150, 6), 0, 1.4)[..., None]
    def stripe(w, at, wide):
        d = np.abs(((w - at + 0.5) % 1) - 0.5)
        return sstep(wide, wide * 0.7, d)
    for w, rows in ((u, tw), (v, 1 - tw)):
        m = stripe(w, 0.25, 0.028) + stripe(w, 0.75, 0.028)
        c = c * (1 - (m * (0.35 + 0.5 * rows))[..., None]) + srgb("#b4813f") * (m * (0.35 + 0.5 * rows))[..., None]
        m = stripe(w, 0.0, 0.05) + stripe(w, 0.5, 0.05)
        c = c * (1 - (m * 0.55 * (0.4 + 0.6 * rows))[..., None]) + srgb("#232b26") * (m * 0.55 * (0.4 + 0.6 * rows))[..., None]
    g = np.random.default_rng(8)
    for col, seed in (("#c98a3c", 11), ("#a8493a", 12), ("#d9cfb4", 13), ("#4f7f86", 14)):
        sp = speck(n, 130, seed) > 2.55
        c[sp] = c[sp] * 0.3 + srgb(col) * 0.7
    res["tweed"] = (0.14, c, (0.6 * tw + 0.2 * thread) * 0.0007 + 0.00008 * speck(n, 200, 9))
    # Linen, for her apron and her blouse; little sprigs on the apron.
    k = 110
    wx = np.sin(2 * math.pi * u * k + 0.5 * speck(n, 30, 20))
    wy = np.sin(2 * math.pi * v * k + 0.5 * speck(n, 30, 21))
    weave = np.maximum(wx * np.sign(wy), wy * np.sign(wx)) * 0.5
    slub = 0.5 + 0.12 * speck(n, 60, 22)
    c = srgb("#d9ccb0") + (srgb("#f0e7d3") - srgb("#d9ccb0")) * np.clip(slub + 0.25 * weave, 0, 1)[..., None]
    res["linen"] = (0.11, c, weave * 0.00022 + 0.00006 * speck(n, 30, 23))
    c = c.copy()
    for (cx, cy), fl in (((0.25, 0.25), 1), ((0.75, 0.75), 1), ((0.75, 0.25), 0), ((0.25, 0.75), 0)):
        for i in range(5):
            a = i / 5 * 2 * math.pi + cx * 3
            r = 0.03 if fl else 0.017
            d = np.hypot(u - cx - math.cos(a) * r, v - cy - math.sin(a) * r) - r * 0.72
            m = sstep(0.004, -0.002, d)[..., None] * 0.8
            c = c * (1 - m) + srgb("#b8434a" if fl else "#4d7ea0") * m
        m = sstep(0.004, -0.002, np.hypot(u - cx, v - cy) - (0.014 if fl else 0.008))[..., None]
        c = c * (1 - m) + srgb("#e0a83c") * m
        for a in (-0.5, 0.5):
            x, y = (u - cx) - a * 0.045, (v - cy) + (0.085 if fl else 0.05)
            ca, sa = math.cos(a * 1.6), math.sin(a * 1.6)
            d = np.hypot((x * ca + y * sa) / 0.011, (-x * sa + y * ca) / 0.026) - 1
            m = sstep(0.15, -0.1, d)[..., None] * 0.75
            c = c * (1 - m) + srgb("#5e7c4a") * m
    res["apron"] = (0.13, c, res["linen"][2])
    # Felt with a tartan on it, for the slippers.
    c = np.tile(srgb("#8e2430"), (n, n, 1)) * (1 + 0.12 * speck(n, 120, 30))[..., None]
    for w in (u, v):
        for at, wide, col, k in ((0.5, 0.11, "#1f3d33", 0.6), (0.5, 0.012, "#e2c069", 0.75), (0.0, 0.018, "#e6ddc8", 0.55)):
            m = (stripe(w, at, wide) * k * (0.6 + 0.4 * (np.sin(2 * math.pi * (u + v) * 90) > 0)))[..., None]
            c = c * (1 - m) + srgb(col) * m
    res["felt"] = (0.037, c, 0.00018 * speck(n, 110, 31) + 0.0001 * speck(n, 30, 32))
    # Stockings in stripes, ribbed.
    rib = np.abs(np.sin(math.pi * u * 32))
    row = 0.5 + 0.5 * np.sin(2 * math.pi * v * 48)
    st = sstep(-0.05, 0.05, np.sin(2 * math.pi * v * 2))[..., None]
    c = srgb("#dccdae") * st + srgb("#2f5c66") * (1 - st)
    c = c * (0.35 + 0.65 * (rib * (0.7 + 0.3 * row)))[..., None] * (1 + 0.06 * speck(n, 100, 33))[..., None]
    res["sock"] = (0.1, c, (rib**0.6) * 0.0012 + row * 0.0003)
    # Lace: one scallop to a tile, from the neck (v 0) to the edge (v 1).
    fl = np.zeros((n, n))
    X, Y = (u - 0.5) * 0.9, v
    ring = lambda cx, cy, r, w: sstep(w, w * 0.6, np.abs(np.hypot(X - cx, Y - cy) - r))
    net = np.maximum(sstep(0.3, 0.15, np.abs(np.sin(math.pi * (u * 6 + v * 7)))), sstep(0.3, 0.15, np.abs(np.sin(math.pi * (u * 6 - v * 7)))))
    fl = np.maximum(fl, net * 0.9)
    fl = np.maximum(fl, sstep(0.10, 0.08, v) + 0)
    for i in range(6):
        a = i / 6 * 2 * math.pi
        fl = np.maximum(fl, sstep(0.085, 0.07, np.hypot((X - math.cos(a) * 0.15), (Y - 0.62 - math.sin(a) * 0.15))))
    fl = np.maximum(fl, sstep(0.06, 0.05, np.hypot(X, Y - 0.62)))
    fl = np.maximum(fl, ring(0, 0.62, 0.29, 0.03))
    fl = np.maximum(fl, sstep(0.9, 0.915, v))
    for i in range(5):
        fl = np.maximum(fl, sstep(0.05, 0.04, np.hypot(X - (i - 2) * 0.19, Y - 0.30)))
    c = srgb("#efe6d2") * (0.75 + 0.25 * np.sin(2 * math.pi * (u + v) * 60) * 0.4 + 0.1)[..., None]
    res["lace"] = (1, np.concatenate([c, np.clip(fl, 0, 1)[..., None]], -1), fl * 0.0012)
    return res


# ---------------------------------------------------------------- materials


def materials():
    res = {}

    def new(name, **k):
        m = bpy.data.materials.new("g_" + name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        for key, v in k.items():
            b.inputs[key.replace("_", " ")].default_value = v
        res[name] = m
        return m, m.node_tree, b

    def vcol(nt, b):
        a = nt.nodes.new("ShaderNodeVertexColor")
        a.layer_name = "Col"
        nt.links.new(a.outputs[0], b.inputs["Base Color"])
        return a

    def bump(nt, b, sock, dist):
        n = nt.nodes.new("ShaderNodeBump")
        n.inputs["Strength"].default_value = 1
        n.inputs["Distance"].default_value = dist
        nt.links.new(sock, n.inputs["Height"])
        nt.links.new(n.outputs[0], b.inputs["Normal"])

    m, nt, b = new("skin", Roughness=0.5, Subsurface_Weight=0.3, Subsurface_Scale=0.012, Specular_IOR_Level=0.4)
    b.inputs["Subsurface Radius"].default_value = (1, 0.35, 0.2)
    vcol(nt, b)
    t = nt.nodes.new("ShaderNodeTexNoise")
    t.inputs["Scale"].default_value = 900
    t.inputs["Detail"].default_value = 3
    bump(nt, b, t.outputs[0], 0.0004)
    m, nt, b = new("lips", Roughness=0.35, Specular_IOR_Level=0.5)
    vcol(nt, b)
    m, nt, b = new("hair", Roughness=0.42, Sheen_Weight=0.3, Specular_IOR_Level=0.5)
    vcol(nt, b)
    m, nt, b = new("eye", Roughness=0.04, Coat_Weight=1.0, Coat_Roughness=0.02)
    vcol(nt, b)
    new("brass", Roughness=0.27, Metallic=1.0, Base_Color=(*srgb("#c8963e"), 1))
    m, nt, b = new("glass", Roughness=0.02, Alpha=0.1, Base_Color=(0.9, 0.95, 1, 1), Specular_IOR_Level=0.7)
    new("pearl", Roughness=0.18, Base_Color=(*srgb("#efe6da"), 1), Coat_Weight=0.5)
    new("red", Roughness=0.25, Base_Color=(*srgb("#a8332c"), 1), Coat_Weight=0.5)
    new("teal", Roughness=0.2, Base_Color=(*srgb("#256069"), 1), Coat_Weight=0.8)
    new("horn", Roughness=0.3, Base_Color=(*srgb("#5a3620"), 1), Coat_Weight=0.3)
    new("wood", Roughness=0.32, Base_Color=(*srgb("#4a2716"), 1), Coat_Weight=0.4)
    new("sole", Roughness=0.9, Base_Color=(*srgb("#43352b"), 1))
    new("wool", Roughness=0.95, Base_Color=(*srgb("#ece2cb"), 1), Sheen_Weight=0.5)
    new("lamp", Base_Color=(0.9, 0.6, 0.3, 1), Emission_Color=(1, 0.5, 0.16, 1), Emission_Strength=3.0)
    for name, (size, c, h) in cloths().items():
        m, nt, b = new(name, Roughness=0.9, Sheen_Weight=0.35 if name in ("knit", "tweed", "felt") else 0.1, Sheen_Roughness=0.5)
        uv = nt.nodes.new("ShaderNodeUVMap")
        uv.uv_map = "Cloth"
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1 / size, 1 / size, 1)
        nt.links.new(uv.outputs[0], mp.inputs[0])
        t = nt.nodes.new("ShaderNodeTexImage")
        col = tosrgb(np.clip(c[..., :3], 0, 1))
        if c.shape[2] == 4:
            col = np.concatenate([col, c[..., 3:]], -1)
        t.image = save("g_" + name, col)
        nt.links.new(mp.outputs[0], t.inputs[0])
        nt.links.new(t.outputs[0], b.inputs["Base Color"])
        if c.shape[2] == 4:
            nt.links.new(t.outputs[1], b.inputs["Alpha"])
        lo, hi = h.min(), h.max()
        e = nt.nodes.new("ShaderNodeTexImage")
        e.image = save("g_" + name + "_h", (h - lo) / (hi - lo), True)
        nt.links.new(mp.outputs[0], e.inputs[0])
        bump(nt, b, e.outputs[0], float(hi - lo))
    return res


# --------------------------------------------------------------------- bones
# The same as the game's (components/tattletale/rooms/real/gran.ts).


def turn_to(a, b):
    """The least turn that takes one way to another."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v = np.cross(a, b)
    c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def M(R=np.eye(3), t=(0, 0, 0)):
    m = np.eye(4)
    m[:3, :3] = R
    m[:3, 3] = t
    return m


def about(R, c):
    return M(t=c) @ M(R) @ M(t=-np.asarray(c))


def pose(p):
    """Bone matrices from a pose, in her own metres."""
    hips = M(t=(0, p.get("sink", 0), 0)) @ about(rot(p["lean"] * 0.35, 0, p["tip"] * 0.5), HIPS)
    chest = hips @ about(rot(p["lean"] * 0.8, 0, p["tip"] * 0.6), WAIST)
    head = chest @ about(rot(p["headPitch"] - p["lean"] * 0.55, p["headYaw"], p["headTip"]), NECK)
    B = dict(hips=hips, chest=chest, head=head)
    for s, side, to, twist in ((1, "L", p["left"], p.get("twistL", 0)), (-1, "R", p["right"], p.get("twistR", 0))):
        sh = SHOULDER * V(s, 1, 1)
        a = sh.astype(float)
        c = np.asarray(to, dtype=float) - a
        far = np.linalg.norm(c)
        c /= far
        most = (UPPER + LOWER) * 0.995
        far = min(max(far, 0.05), most * 1.15)
        st = max(1, far / most)
        l1, l2 = UPPER * st, LOWER * st
        x = (l1**2 - l2**2 + far**2) / (2 * far)
        h = math.sqrt(max(0, l1**2 - x * x))
        pole = np.array(p.get("pole", (0.7, -0.4, -0.6))) * (s, 1, 1)
        d = pole - c * (c @ pole)
        d /= np.linalg.norm(d)
        el = a + d * h + c * x
        end = a + c * far
        down = np.array([0, -1.0, 0])
        R1 = turn_to(down, el - a)
        R2 = turn_to(down, end - el)
        S = np.diag([1, st, 1])
        B["upper" + side] = chest @ M(R1 @ S, a) @ M(t=-sh)
        B["lower" + side] = chest @ M(R2 @ S, el) @ M(t=-(sh + V(0, -UPPER, 0)))
        B["hand" + side] = chest @ M(R2 @ rot(0, s * twist), end) @ M(t=-(sh + V(0, -UPPER - LOWER, 0)))
        B["foot" + side] = M(t=p["foot" + side])
        e = HEAD + EYE * V(s, 1, 1)
        lx, ly = p["look"]
        B["eye" + side] = head @ about(rot(-ly * 0.4, lx * 0.45), e)
        B["brow" + side] = head @ M(t=(0, 0.006 * p["brow"], 0)) @ about(rot(0, 0, s * (0.28 * min(0, p["brow"]) + 0.12 * max(0, p["brow"]))), HEAD + V(s * 0.038, 0.038, 0.09))
    return B


STAND = dict(lean=0.05, tip=0.0, headPitch=0.0, headYaw=0.0, headTip=0.0, look=(0, 0), brow=0,
             left=(0.24, 0.78, 0.05), right=(-0.24, 0.78, 0.05), footL=(0, 0, 0), footR=(0, 0, 0))
PEER = dict(STAND, lean=0.16, tip=-0.03, headPitch=0.0, headYaw=0.16, headTip=0.1, look=(0.12, 0.0), brow=0.5,
            right=(-0.13, 1.11, 0.27), left=(0.2, 0.93, 0.17), footL=(0.02, 0, 0.06), footR=(0, 0, -0.03), twistR=0.5)


def build(p, hide=(), to=lambda v: v):
    mats = materials()
    bones = pose(p)
    objs = []
    for q in PARTS:
        if q["name"] in hide:
            continue
        P = np.c_[q["pts"], np.ones(len(q["pts"]))]
        v = sum(w[:, None] * (P @ bones[b].T)[:, :3] for b, w in q["weights"].items())
        v = to(v)
        me = bpy.data.meshes.new(q["name"])
        v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1)
        faces = [[i for k, i in enumerate(f) if i != f[k - 1]] for f in q["faces"].tolist()]
        me.from_pydata(v.tolist(), [], faces)
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        vi = np.empty(len(me.loops), dtype=np.int64)
        me.loops.foreach_get("vertex_index", vi)
        if q["col"] is not None:
            a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
            a.data.foreach_set("color", np.c_[q["col"], np.ones(len(v))].astype(np.float32).ravel())
        if q["uv"] is not None:
            l = me.uv_layers.new(name="Cloth")
            uv = q["uv"][vi].copy()
            # Across the seam behind, count on instead of back.
            if q["mat"] in ("knit", "tweed", "linen", "apron", "sock"):
                st = np.empty(len(me.polygons), dtype=np.int64)
                n = np.empty(len(me.polygons), dtype=np.int64)
                me.polygons.foreach_get("loop_start", st)
                me.polygons.foreach_get("loop_total", n)
                top = np.maximum.reduceat(uv[:, 0], st)
                span = np.abs(q["uv"][:, 0]).max() * 2
                far = np.repeat(top, n) - uv[:, 0] > span * 0.5
                uv[far, 0] += span
            l.data.foreach_set("uv", uv.astype(np.float32).ravel())
        me.materials.append(mats[q["mat"]])
        o = bpy.data.objects.new(q["name"], me)
        bpy.context.scene.collection.objects.link(o)
        objs.append(o)
    return objs


def sculpt():
    make_head()
    make_body()
    make_glass()
    make_lantern()
    say("sculpted", sum(len(p["faces"]) for p in PARTS), "quads")


# ------------------------------------------------------------ for the game
# One skin of about 16,000 triangles and one sheet of pictures, taken off the
# sculpture. The game bends it itself (rooms/real/gran.ts), so each corner
# carries two bones, how much of the second, and what it is: 0 cloth, 1 skin,
# 2 a light.

BONES = ["hips", "chest", "head", "upperL", "upperR", "lowerL", "lowerR", "handL", "handR", "footL", "footR",
         "eyeL", "eyeR", "browL", "browR", "lidL", "lidR", "mouth", "gripR", "pointR", "glassR"]
# Triangles, and how much bigger than life on the sheet.
LOW = {
    "face": (3000, 2.3), "hair": (2300, 1.5), "specs": (760, 1.2), "needle": (60, 1.2), "pearl": (40, 1),
    "cardigan": (1700, 1.05), "blouse": (240, 0.9), "collar": (1100, 1.5), "brooch": (90, 2.2), "rim": (120, 2),
    "buttons": (240, 2.2), "skirt": (1500, 0.85), "apron": (800, 1.15), "sleeveL": (950, 1.05),
    "handLopen": (900, 1.7), "handRgrip": (900, 1.7), "handRpoint": (900, 1.7), "slipperL": (300, 1.2),
    "soleL": (70, 0.5), "legL": (180, 0.8), "ring": (60, 1), "handle": (110, 1.3), "hoop": (420, 1.1),
    "cord": (40, 0.6), "lantern": (620, 1.2), "flame": (60, 0.6), "eyeL": (260, 2.6), "lidL": (90, 1.6), "mouth": (330, 2.4),
}
TWINS = ("sleeve", "slipper", "sole", "leg", "eye", "lid")
RAW = ("browL", "browR", "wisps", "bobbleL", "bobbleR")
# What is all one colour needs no picture, only a spot of it: colour, how
# rough, how much a metal.
SPOTS = {
    "specs": ("#c8963e", 0.26, 1), "needle": ("#a8332c", 0.25, 0), "pearl": ("#efe6da", 0.2, 0),
    "brooch": ("#256069", 0.16, 0), "rim": ("#c8963e", 0.28, 1), "buttons": ("#5a3620", 0.3, 0),
    "ring": ("#c8963e", 0.25, 1), "handle": ("#4a2716", 0.3, 0), "hoop": ("#c8963e", 0.26, 1),
    "cord": ("#d9ccb0", 0.9, 0), "lantern": ("#b98a3a", 0.33, 1), "flame": ("#ff9a3c", 0.9, 0),
    "soleL": ("#43352b", 0.9, 0), "lidL": ("#d9957b", 0.5, 0), "needle2": ("#256069", 0.25, 0),
}
# Wound round her, so that they come off in one piece: about where, and how big.
WOUND = {"skirt": (0, 0, 0.26), "apron": (0, 0, 0.26), "sleeveL": (0.158, -0.012, 0.05), "legL": (0.085, -0.02, 0.045)}
PX = 2048
STRIP = 0.02


def make_moving():
    """What only the game needs: her upper lids, and a mouth to open."""
    n, m = 9, 20
    t = np.linspace(0, math.pi / 2, n)
    a = np.linspace(0, 2 * math.pi, m, endpoint=False)
    T, A = np.meshgrid(t, a, indexing="ij")
    R = EYE_R + 0.0014
    p = np.stack([np.sin(T) * np.cos(A), np.cos(T), np.sin(T) * np.sin(A)], -1).reshape(-1, 3) * R
    f = np.array([(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)])
    part("lidL", p + EYE + HEAD, f, "skin", "lidL", col=np.tile(srgb("#d9957b"), (len(p), 1)))
    # The mouth, open about as far as for an "ah"; the game makes it others.
    W, H = 0.0165, 0.0115
    face_ = lambda x, y: np.stack([x, y, -(x**2) / 0.05 - (y**2) / 0.06], -1)
    ms, col = [], []
    k = 28
    a = np.linspace(0, 2 * math.pi, k, endpoint=False)
    rs = [0, 0.35, 0.7, 0.93]
    p = np.concatenate([face_(np.cos(a) * W * r, np.sin(a) * H * r) + V(0, 0, -0.0035 * (1 - r * r)) for r in rs])
    f = np.array([(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(3) for j in range(k)])
    c = np.tile(srgb("#3a100f"), (len(p), 1))
    tongue = np.exp(-((p[:, 0] / 0.009) ** 2) - ((p[:, 1] + 0.0075) / 0.0045) ** 2)[:, None]
    c = c * (1 - tongue) + srgb("#b5524c") * tongue
    ms.append((p, f)); col.append(c)
    # Lips round it.
    q = 8
    b = np.linspace(0, 2 * math.pi, q, endpoint=False)
    A, Bb = np.meshgrid(a, b, indexing="ij")
    w = 0.0036
    out = face_(np.cos(A) * (W + w * np.cos(Bb) * 0.9), np.sin(A) * (H + w * np.cos(Bb)))
    out[..., 2] += w * 0.75 * np.sin(Bb) - 0.0004
    f = np.array([(i * q + j, ((i + 1) % k) * q + j, ((i + 1) % k) * q + (j + 1) % q, i * q + (j + 1) % q) for i in range(k) for j in range(q)])
    ms.append((out.reshape(-1, 3), f)); col.append(np.tile(srgb("#bd5f52"), (k * q, 1)))
    # Her own teeth, most of them.
    u = np.linspace(-0.72, 0.72, 13)
    top = face_(u * W, np.sqrt(1 - u**2) * H * 0.95)
    low = top - V(0, 1, 0) * (0.0034 * (1 - 0.35 * u[:, None] ** 2))
    p = np.concatenate([top, low]) - V(0, 0, 0.0012)
    f = np.array([(i + 13, i + 14, i + 1, i) for i in range(12)])
    ms.append((p, f)); col.append(np.tile(srgb("#e9dfc9"), (26, 1)))
    p, f = merge(*ms)
    part("mouth", p + MOUTH + HEAD, f, "lips", "mouth", col=np.vstack(col))


MOUTH = V(0, -0.066, 0.1005)


def hairs(name):
    """Single hairs as thin blades: points, triangles and which way they face."""
    g = np.random.default_rng(len(name) * 7 + ord(name[-1]))
    P, N, Fs = [], [], []

    def blade(path, w, n):
        t = path[-1] - path[0]
        s = np.cross(t, n)
        s /= np.linalg.norm(s) + 1e-9
        k = len(P)
        for i, at in enumerate(path[:-1]):
            f = 1 - i / (len(path) - 1)
            P.extend([at - s * w * f, at + s * w * f])
        P.append(path[-1])
        N.extend([n] * (len(path) * 2 - 1))
        for i in range(len(path) - 2):
            a = k + i * 2
            Fs.extend([(a, a + 1, a + 3), (a, a + 3, a + 2)])
        a = k + (len(path) - 2) * 2
        Fs.append((a, a + 1, a + 2))

    if name.startswith("brow"):
        s = 1 if name[-1] == "L" else -1
        p = curve([(s * 0.0155, 0.0325, 0.1005), (s * 0.031, 0.0405, 0.0975), (s * 0.046, 0.041, 0.0875), (s * 0.06, 0.0345, 0.073)], 60)
        for _ in range(150):
            i = int(g.random() * 58)
            at = p[i] + g.normal(0, 0.002, 3) * V(0.6, 1, 0.3)
            way = p[i + 1] - p[i]
            way = way / np.linalg.norm(way) + V(0, g.normal(0.25, 0.25), g.normal(0.08, 0.06))
            n = p[i] * V(1, 0.6, 1)
            blade(np.array([at - V(0, 0, 0.001), at + way * 0.0125 * g.uniform(0.6, 1.15)]), 0.0011, n / np.linalg.norm(n))
        return np.array(P) + HEAD, np.array(Fs), np.array(N), "#e9e2d6"
    if name == "wisps":
        q = next(q for q in PARTS if q["name"] == "wisps")
        for i in range(0, len(q["pts"]), 28):
            path = q["pts"][i : i + 28].reshape(7, 4, 3).mean(1)[::2]
            n = path[0] - (HEAD + V(0, 0.04, -0.03))
            blade(path, 0.0007, n / np.linalg.norm(n))
        return np.array(P), np.array(Fs), np.array(N), "#eae4da"
    s = 1 if name[-1] == "L" else -1
    c = rot(0, s * 0.16) @ V(0, 0.083, 0.095) + V(s * 0.085, 0, 0.015)
    for _ in range(330):
        d = g.normal(0, 1, 3)
        d /= np.linalg.norm(d)
        side = np.cross(d, g.normal(0, 1, 3)) * 0.35
        blade(np.array([c + d * 0.006, c + (d + side) * 0.0235 * g.uniform(0.85, 1.1)]), 0.0026, d)
    return np.array(P), np.array(Fs), np.array(N), "#ece2cb"


def matter(name, mat):
    return 2 if mat == "lamp" else 1 if mat in ("skin", "lips") else 0


def game():
    import bmesh
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    import kinds  # its way of reading a material's numbers

    make_moving()
    raws = [hairs(r) for r in RAW]
    for q in PARTS:
        n = q["name"]
        g = {"handRgrip": "gripR", "handRpoint": "pointR", "handle": "glassR", "hoop": "glassR", "magnifier": "glassR"}.get(n)
        if g:
            q["weights"] = {g: np.ones(len(q["pts"]))}
    byname = {}
    for q in PARTS:
        byname.setdefault(q["name"], []).append(q)
    # One object for each part, high and low, each in a place of its own so
    # that none is taken for its neighbour.
    keep = [n for n in LOW]
    PARTS[:] = [q for n in keep for q in byname[n]]
    zero = {b: np.eye(4) for b in BONES}
    global pose
    pose = lambda p: zero
    high = build(None)
    lows, where = [], []
    body = []
    for q, h in zip(PARTS, high):
        name = q["name"]
        want, big = LOW[name]
        o = h.copy()
        o.data = h.data.copy()
        if "low" in q:
            v, fs = q["low"]
            o.data = bpy.data.meshes.new(name)
            o.data.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1).tolist(), [], fs.tolist())
            want = 9e9
        bpy.context.scene.collection.objects.link(o)
        me = o.data
        bm = bmesh.new()
        bm.from_mesh(me)
        if name in ("skirt", "apron"):
            # Nobody sees the inside.
            gone = [f for f in bm.faces if (lambda c, n: c.x * n.x + c.y * n.y)(f.calc_center_median(), f.normal) < 0 and f.calc_center_median().z > (0.34 if name == "skirt" else 0.456)]
            bmesh.ops.delete(bm, geom=gone, context="FACES")
        if name == "cardigan":
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.8 and f.calc_center_median().z < 0.83], context="FACES")
        if name in ("face", "hair", "cardigan", "blouse", "skirt"):
            # Nor what lies deep under something else.
            cover = {"face": ("hair", "blouse"), "hair": ("face",), "cardigan": ("skirt", "blouse"), "blouse": ("cardigan", "collar"), "skirt": ("cardigan", "apron")}[name]
            for other in cover:
                t = BVHTree.FromObject(next(k for k, z in zip(high, PARTS) if z["name"] == other), bpy.context.evaluated_depsgraph_get())
                gone = []
                for f in bm.faces:
                    c = f.calc_center_median()
                    at, n, _, d = t.find_nearest(c)
                    if at is not None and (c - at).dot(n) < 0 and d > 0.012:
                        gone.append(f)
                bmesh.ops.delete(bm, geom=gone, context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        # A seam is no reason for a hole.
        n1 = len(me.polygons)
        if n1 > want:
            md = o.modifiers.new("d", "DECIMATE")
            md.ratio = want / n1
            if name == "face":
                g = o.vertex_groups.new(name="keep")
                c = np.empty(len(me.vertices) * 3)
                me.vertices.foreach_get("co", c)
                c = np.stack([c[0::3], c[2::3], -c[1::3]], -1) - HEAD
                w = np.exp(-(np.linalg.norm((c - V(0, -0.045, 0.1)) / V(0.05, 0.05, 0.05), axis=1) ** 2))
                w = np.maximum(w, np.exp(-(np.linalg.norm((np.abs(c) * V(1, 0, 1) + c * V(0, 1, 0) - V(0.037, 0.004, 0.09)) / V(0.028, 0.024, 0.04), axis=1) ** 2)))
                for lv in range(1, 9):
                    idx = np.nonzero((w > lv / 9) & (w <= (lv + 1) / 9))[0]
                    g.add(idx.tolist(), lv / 8, "REPLACE")
                md.vertex_group = "keep"
                md.invert_vertex_group = True
                md.vertex_group_factor = 1.2
            dg = bpy.context.evaluated_depsgraph_get()
            done = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
            o.modifiers.clear()
            o.data = done
            me = done
        for k in [a.name for a in me.color_attributes]:
            me.color_attributes.remove(me.color_attributes[k])
        while me.uv_layers:
            me.uv_layers.remove(me.uv_layers[0])
        me.uv_layers.new(name="UVMap")
        me.materials.clear()
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        if name in ("lantern", "buttons", "handle", "hoop", "flame", "specs"):
            me.set_sharp_from_angle(angle=math.radians(48))
        c = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", c)
        y = c[2::3]
        b = np.zeros((len(me.vertices), 4), np.float32)
        ws = list(q["weights"])
        b[:, 0] = b[:, 1] = BONES.index(ws[0])
        if len(ws) > 1:
            b[:, 1] = BONES.index(ws[1])
            b[:, 2] = sstep(0.88, 1.0, y) if name != "sleeveL" else sstep(SHOULDER[1] - UPPER + 0.045, SHOULDER[1] - UPPER - 0.045, y)
        b[:, 3] = matter(name, q["mat"])
        me.attributes.new("_BONE", "FLOAT_COLOR", "POINT").data.foreach_set("color", b.ravel())
        # Skins are cut apart by hand-sized pieces.
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.context.view_layer.update()
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=0, correct_aspect=False, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode="OBJECT")
        if name in WOUND:
            vi = np.empty(len(me.loops), np.int64)
            me.loops.foreach_get("vertex_index", vi)
            x0, z0, r0 = WOUND[name]
            a = np.arctan2(c[0::3] - x0, -c[1::3] - z0)[vi].reshape(-1, 3)
            a = np.where(a.max(1, keepdims=True) - a > math.pi, a + 2 * math.pi, a).ravel()
            me.uv_layers[0].data.foreach_set("uv", np.stack([a * r0, y[vi]], -1).astype(np.float32).ravel())
        if name == "collar":
            l = o.data.uv_layers[0].data
            flat = q["flat"]
            vi = np.empty(len(me.loops), np.int64)
            me.loops.foreach_get("vertex_index", vi)
            l.foreach_set("uv", flat[vi].astype(np.float32).ravel())
        lows.append(o)
        where.append(big)
        seen = sum(1 for z in lows if z.name.split(".")[0] == name) if name == "needle" else 1
        spot = name if seen < 2 else "needle2"
        o["spot"] = list(SPOTS).index(spot) if spot in SPOTS else -1
        say(name, n1, "->", len(me.polygons))
    plain = bpy.data.materials.new("x gran")
    plain.use_nodes = True
    for o in lows:
        o.data.materials.append(plain)
        o.data.attributes.new("part", "INT", "FACE").data.foreach_set("value", [lows.index(o)] * len(o.data.polygons))
    step = lambda i: Vector(((i % 6) * 1.0, (i // 6) * 1.0, 0))
    def spread(objs, sign):
        for i, o in enumerate(objs):
            d = step(i) * sign
            o.data.transform(__import__("mathutils").Matrix.Translation(d))
    spread(high, 1)
    spread(lows, 1)
    def joined(objs, name):
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = name
        return objs[0]
    # Which parts need no picture: they go in later, each on its spot.
    plain_ = [i for i, o in enumerate(lows) if o["spot"] >= 0]
    for i in plain_:
        o = lows[i]
        o.data.uv_layers[0].data.foreach_set("uv", np.tile(((len(RAW) + o["spot"] + 0.5) * STRIP, STRIP * 0.45), len(o.data.loops)).astype(np.float32))
    H, L = joined(high, "high"), joined([o for i, o in enumerate(lows) if i not in plain_], "low")
    bpy.ops.object.select_all(action="DESELECT")
    L.select_set(True)
    bpy.context.view_layer.objects.active = L
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    me = L.data
    nl = len(me.loops)
    fp = np.empty(len(me.polygons), np.int32)
    me.attributes["part"].data.foreach_get("value", fp)
    lp = np.repeat(fp, 3)
    uv = np.empty(nl * 2, np.float32)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * np.array(where, np.float32)[lp][:, None]
    me.uv_layers[0].data.foreach_set("uv", uv.ravel())
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="ANY", scale=True, margin_method="FRACTION", margin=0.0022, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    me.uv_layers[0].data.foreach_get("uv", uv.ravel())
    u2 = np.empty(nl * 2, np.float32)
    me.uv_layers[0].data.foreach_get("uv", u2)
    u2 = u2.reshape(-1, 2) * (1 - STRIP) + (0, STRIP)
    me.uv_layers[0].data.foreach_set("uv", u2.astype(np.float32).ravel())
    say("unwrapped")

    kinds.cycles(16)
    s = bpy.context.scene
    b = s.render.bake
    b.margin = 8
    b.margin_type = "EXTEND"
    nt = plain.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = tex
    maps = {}
    def read(im):
        a = np.empty(PX * PX * 4, np.float32)
        im.pixels.foreach_get(a)
        return a.reshape(PX, PX, 4)[:, :, :3].copy()
    for m in H.data.materials:
        # Lace: holes are the dark of what is behind it.
        n = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        if n.inputs["Alpha"].links:
            a = n.inputs["Alpha"].links[0].from_socket
            c = n.inputs["Base Color"].links[0].from_socket
            mx = m.node_tree.nodes.new("ShaderNodeMix")
            mx.data_type = "RGBA"
            m.node_tree.links.new(a, mx.inputs[0])
            mx.inputs[6].default_value = (*srgb("#45182f") * 0.8, 1)
            m.node_tree.links.new(c, mx.inputs[7])
            m.node_tree.links.new(mx.outputs[2], n.inputs["Base Color"])
            m.node_tree.links.remove(n.inputs["Alpha"].links[0])
    for what, how, k in (("color", "EMIT", 8), ("arm", "EMIT", 4), ("normal", "NORMAL", 12)):
        im = bpy.data.images.new(what, PX, PX, float_buffer=True, alpha=True)
        im.colorspace_settings.name = "Non-Color"
        tex.image = im
        for m in H.data.materials:
            kinds.show(m, what)
        s.cycles.samples = k
        bpy.ops.object.select_all(action="DESELECT")
        H.select_set(True)
        L.select_set(True)
        bpy.context.view_layer.objects.active = L
        bpy.ops.object.bake(type=how, use_clear=True, use_selected_to_active=True, cage_extrusion=0.008, max_ray_distance=0.02, normal_space="TANGENT", margin=8)
        maps[what] = read(im)
        say("baked", what)
    # Put together again, arms held out: what each fold hides from the room.
    vp = np.zeros(len(me.vertices), np.int32)
    li = np.empty(nl, np.int32)
    me.loops.foreach_get("vertex_index", li)
    vp[li] = lp
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    back = np.array([step(i) for i in range(len(where))], np.float32)
    co -= back[vp]
    names = [q["name"] for q in PARTS]
    off = np.array([(0.5 if n in ("sleeveL", "handLopen", "ring") else -0.5 if n in ("handRgrip", "handle", "hoop") else -0.9 if n == "handRpoint" else 1.4 if n in ("mouth", "lidL") else -1.6 if n == "eyeL" else 0, 0, 0) for n in names], np.float32)
    me.vertices.foreach_set("co", (co + off[vp]).ravel())
    me.update()
    H.hide_render = True
    g = bpy.data.objects.new("g", bpy.data.meshes.new("g"))
    g.data.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
    s.collection.objects.link(g)
    s.world = bpy.data.worlds.new("w")
    s.world.light_settings.distance = 0.16
    im = bpy.data.images.new("ao", PX, PX, float_buffer=True, alpha=True)
    im.colorspace_settings.name = "Non-Color"
    tex.image = im
    s.cycles.samples = 96
    bpy.ops.object.select_all(action="DESELECT")
    L.select_set(True)
    bpy.context.view_layer.objects.active = L
    bpy.ops.object.bake(type="AO", use_clear=True, use_selected_to_active=False, margin=8)
    maps["arm"][:, :, 0] = read(im)[:, :, 0] ** 0.8
    for i in plain_:
        lows[i].data.transform(__import__("mathutils").Matrix.Translation(-step(i)))
    me.vertices.foreach_set("co", co.ravel())
    me.update()
    say("baked ao")

    # The patches her single hairs are coloured from, along the bottom.
    n = int(PX * STRIP)
    cols = [r[3] for r in raws]
    spots = [(c, 0.5 if i < 3 else 0.95, 0) for i, c in enumerate(cols)] + list(SPOTS.values())
    for i, (c, rough, metal) in enumerate(spots):
        maps["color"][: n - 4, i * n : (i + 1) * n] = srgb(c)
        maps["arm"][: n - 4, i * n : (i + 1) * n] = (1, rough, metal)
        maps["normal"][: n - 4, i * n : (i + 1) * n] = (0.5, 0.5, 1)
    nm = maps["normal"] * 2 - 1
    nm /= np.maximum(1e-4, np.linalg.norm(nm, axis=2, keepdims=True))
    kinds.save(kinds.srgb(maps["color"]), "gran_color")
    kinds.save(nm * 0.5 + 0.5, "gran_normal")
    kinds.save(maps["arm"], "gran_orm")

    # Her other side.
    L = joined([L] + [lows[i] for i in plain_], "low")
    me = L.data
    fp = np.empty(len(me.polygons), np.int32)
    me.attributes["part"].data.foreach_get("value", fp)
    vp = np.zeros(len(me.vertices), np.int32)
    li = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", li)
    vp[li] = np.repeat(fp, 3)
    me.attributes.remove(me.attributes["part"])
    bm = bmesh.new()
    bm.from_mesh(me)
    lay = bm.verts.layers.float_color["_BONE"]
    bm.verts.ensure_lookup_table()
    left = {names.index(t + "L") for t in TWINS}
    fs = [f for f in bm.faces if int(vp[f.verts[0].index]) in left]
    d = bmesh.ops.duplicate(bm, geom=list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs)["geom"]
    for v in d:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x = -v.co.x
            a = v[lay]
            # Every left bone's twin is the next one.
            v[lay] = (a[0] + 1, a[1] + 1, a[2], a[3])
    bmesh.ops.reverse_faces(bm, faces=[f for f in d if isinstance(f, bmesh.types.BMFace)])
    bm.to_mesh(me)
    bm.free()
    objs = [L]
    for i, (r, (p, f, nr, _)) in enumerate(zip(RAW, raws)):
        m = bpy.data.meshes.new(r)
        m.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], -1).tolist(), [], f.tolist())
        m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
        m.uv_layers.new(name="UVMap").data.foreach_set("uv", np.tile(((i + 0.5) * STRIP, STRIP * 0.45), len(m.loops)).astype(np.float32))
        k = BONES.index({"browL": "browL", "browR": "browR", "wisps": "head", "bobbleL": "footL", "bobbleR": "footR"}[r])
        m.attributes.new("_BONE", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.tile((k, k, 0, 0), len(m.vertices)).astype(np.float32))
        m.normals_split_custom_set_from_vertices(np.stack([nr[:, 0], -nr[:, 2], nr[:, 1]], -1).tolist())
        m.materials.append(plain)
        o = bpy.data.objects.new(r, m)
        s.collection.objects.link(o)
        objs.append(o)
    gran = joined(objs, "gran")
    # Her lenses: only what they mirror is drawn.
    gl = []
    for q in byname["lens"] + byname["magnifier"]:
        m = bpy.data.meshes.new("l")
        v = q["pts"]
        m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1).tolist(), [], q["faces"].tolist())
        k = BONES.index(next(iter(q["weights"])))
        m.attributes.new("_BONE", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.tile((k, k, 0, 0), len(v)).astype(np.float32))
        m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
        m.uv_layers.new(name="UVMap")
        m.materials.append(plain)
        o = bpy.data.objects.new("l", m)
        s.collection.objects.link(o)
        gl.append(o)
    lens = joined(gl, "lens")
    for o in (gran, lens):
        o.data.name = o.name
        while len(o.data.materials) > 1:
            o.data.materials.pop()
        say(o.name, len(o.data.polygons), "faces", len(o.data.vertices), "points")
    bpy.ops.object.select_all(action="DESELECT")
    gran.select_set(True)
    lens.select_set(True)
    plain.node_tree.nodes.remove(tex)
    bpy.ops.export_scene.gltf(filepath=os.path.join(WORK, "out", "gran.glb"), use_selection=True, export_format="GLB", export_normals=True, export_tangents=False, export_texcoords=True, export_vertex_color="NONE", export_attributes=True, export_yup=True, export_animations=False)
    say("written")


# --------------------------------------------------------------------- looks


def cycles(samples, w, h):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "METAL"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "METAL"
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.transparent_max_bounces = 12
    s.cycles.sample_clamp_indirect = 4
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Base Contrast"
    s.render.resolution_x, s.render.resolution_y = w, h


def shoot(name, at, to, fov):
    from mathutils import Vector

    B3 = lambda v: Vector((v[0], -v[2], v[1]))
    c = bpy.data.cameras.new(name)
    c.sensor_fit = "VERTICAL"
    c.angle = math.radians(fov)
    c.clip_start = 0.01
    o = bpy.data.objects.new(name, c)
    o.location = B3(at)
    o.rotation_euler = (B3(to) - B3(at)).to_track_quat("-Z", "Y").to_euler()
    s = bpy.context.scene
    s.collection.objects.link(o)
    s.camera = o
    s.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    say("shot", name)


VIEWS = {
    "front": ((0.0, 1.05, 3.6), (0, 0.84, 0), 28),
    "three": ((1.5, 1.35, 3.1), (0, 0.86, 0), 28),
    "side": ((3.5, 1.1, 0.2), (0, 0.84, 0), 28),
    "back": ((-1.2, 1.2, -3.3), (0, 0.84, 0), 28),
    "face": ((0.22, 1.47, 1.0), (0.0, 1.45, 0.0), 24),
    "facef": ((0.0, 1.43, 1.0), (0.0, 1.45, 0.0), 24),
    "faces": ((1.0, 1.43, 0.12), (0.0, 1.45, 0.0), 24),
    "chest": ((0.25, 1.15, 1.1), (0.0, 1.05, 0.0), 30),
    "hand": ((-0.5, 1.2, 0.9), (-0.1, 1.08, 0.2), 20),
}


def light(at, size, power, color):
    from mathutils import Vector

    l = bpy.data.lights.new("l", "AREA")
    l.size = size
    l.energy = power
    l.color = color
    o = bpy.data.objects.new("l", l)
    o.location = (at[0], -at[2], at[1])
    o.rotation_euler = (Vector((0, 0, 1.1)) - o.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    nums = [int(a) for a in args if a.isdigit()]
    w = nums[0] if nums else 500
    samples = nums[1] if len(nums) > 1 else 48
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if args[0] == "look":
        sculpt()
        names = [a for a in args[1:] if a in VIEWS]
        isstand = "stand" in args
        build(STAND if isstand else PEER, hide=("handRpoint",) if not isstand else ("handRgrip", "handle", "hoop", "magnifier"))
        wd = bpy.data.worlds.new("w")
        bpy.context.scene.world = wd
        wd.use_nodes = True
        wd.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.055, 0.07, 1)
        light((-1.6, 2.0, 1.8), 0.5, 42, (1, 0.75, 0.5))
        light((2.2, 1.4, 1.2), 1.0, 14, (1, 0.62, 0.36))
        light((1.0, 2.2, -1.8), 0.6, 30, (0.6, 0.75, 1))
        fl = bpy.data.meshes.new("floor")
        fl.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
        bpy.context.scene.collection.objects.link(bpy.data.objects.new("floor", fl))
        for n in names or ["front", "face"]:
            tall = n in ("front", "three", "side", "back")
            cycles(samples, w, round(w * 1.5) if tall else w)
            shoot(n, *VIEWS[n])
    if args[0] == "game":
        sculpt()
        game()
    if args[0] == "room":
        # Her, in the living room, by the light that is there.
        import room

        room.build()
        say("room built")
        sculpt()
        x, z, turn = (float(v) for v in os.environ.get("AT", "2.55,3.05,-1.15").split(","))
        R = rot(0, turn)
        build(PEER, hide=("handRpoint",), to=lambda v: v @ R.T + V(x, 0, z))
        cycles(samples, w, round(w * 1050 / 1600))
        bpy.context.scene.view_settings.exposure = 1.9
        cam = [float(v) for v in os.environ.get("CAM", "0.75,1.4,2.35,3.1,1.1,2.95,46").split(",")]
        shoot("room", cam[:3], cam[3:6], cam[6])
