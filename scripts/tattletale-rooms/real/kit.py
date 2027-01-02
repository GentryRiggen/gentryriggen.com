"""Tools for building a room in Blender: carpentry, lathe work, props, materials.

Everything here speaks the game's coordinates (metres, x right, y up, z towards
the viewer) and turns them into Blender's (z up) at the last moment.
"""

import hashlib
import json
import math
import os
import random

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

WORK = os.environ["ROOM_WORK"]
TEX = os.path.join(WORK, "tex")
ATLAS = json.load(open(os.path.join(TEX, "atlas.json")))

rnd = random.Random(11)


def B(x, y, z):
    """Game coordinates to Blender's."""
    return Vector((x, -z, y))


# ---------------------------------------------------------------- materials

MATS = {}


def _img(name, data=False):
    im = bpy.data.images.load(os.path.join(TEX, name), check_existing=True)
    im.colorspace_settings.name = "Non-Color" if data else "sRGB"
    return im


def material(
    name,
    color=(0.8, 0.8, 0.8),
    tex=None,
    orm=None,
    normal=None,
    rough=0.6,
    metal=0.0,
    repeat=1.0,
    emit=0.0,
    emit_color=None,
    mul=None,
    alpha=False,
    normal_strength=1.0,
):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UVMap"

    def image(file, data, rep=1.0):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = _img(file, data)
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (rep, rep, 1)
        nt.links.new(uv.outputs[0], mp.inputs[0])
        nt.links.new(mp.outputs[0], t.inputs[0])
        return t

    col = None
    if tex:
        t = image(tex, False)
        col = t.outputs[0]
        if mul:
            mx = nt.nodes.new("ShaderNodeMix")
            mx.data_type = "RGBA"
            mx.blend_type = "MULTIPLY"
            mx.inputs[0].default_value = 1
            nt.links.new(col, mx.inputs[6])
            mx.inputs[7].default_value = (*mul, 1)
            col = mx.outputs[2]
        nt.links.new(col, bsdf.inputs["Base Color"])
        if alpha:
            nt.links.new(t.outputs[1], bsdf.inputs["Alpha"])
    else:
        bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if orm:
        t = image(orm, True)
        sp = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(t.outputs[0], sp.inputs[0])
        nt.links.new(sp.outputs[1], bsdf.inputs["Roughness"])
        nt.links.new(sp.outputs[2], bsdf.inputs["Metallic"])
    if normal:
        t = image(normal, True, repeat)
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.uv_map = "UVMap"
        nm.inputs[0].default_value = normal_strength
        nt.links.new(t.outputs[0], nm.inputs[1])
        nt.links.new(nm.outputs[0], bsdf.inputs["Normal"])
    if emit:
        bsdf.inputs["Emission Strength"].default_value = emit
        if emit_color:
            bsdf.inputs["Emission Color"].default_value = (*emit_color, 1)
        elif col:
            nt.links.new(col, bsdf.inputs["Emission Color"])
    MATS[name] = m
    return m


# ------------------------------------------------------------------- meshes


def new_object(name, bm, mat, smooth=None):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(MATS[mat] if isinstance(mat, str) else mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if smooth is not None:
        for p in me.polygons:
            p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(smooth))
    return o


def world_uv(bm, tile, grain=None, offset=None, flip=False):
    """Box-projects metres onto the texture. `grain` (a Blender axis) runs along v."""
    uv = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")
    ou, ov = offset if offset else (rnd.random(), rnd.random())
    for f in bm.faces:
        n = f.normal
        a = max(range(3), key=lambda i: abs(n[i]))
        ax = [i for i in range(3) if i != a]
        if grain is not None and grain in ax:
            v = grain
            u = ax[0] if ax[1] == grain else ax[1]
        else:
            u, v = ax
        if flip:
            u, v = v, u
        s = -1 if (n[a] < 0) else 1
        for l in f.loops:
            c = l.vert.co
            l[uv].uv = (c[u] * s / tile + ou, c[v] / tile + ov)


def box(name, x, y, z, mat, bevel=0.003, tile=1.0, grain=None, seg=2, skip=(), rot=None):
    """A planed board between x=(a,b), y=(a,b), z=(a,b). `skip` drops hidden faces."""
    bm = bmesh.new()
    lo, hi = B(x[0], y[0], z[1]), B(x[1], y[1], z[0])
    size = hi - lo
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((lo[i] + (v.co[i] + 0.5) * size[i] for i in range(3)))
    bm.normal_update()
    if skip:
        dirs = {"+x": (1, 0, 0), "-x": (-1, 0, 0), "+y": (0, 0, 1), "-y": (0, 0, -1), "+z": (0, -1, 0), "-z": (0, 1, 0)}
        dead = [f for f in bm.faces if any(f.normal.dot(Vector(dirs[s])) > 0.9 for s in skip)]
        bmesh.ops.delete(bm, geom=dead, context="FACES")
    if bevel:
        edges = [e for e in bm.edges if len(e.link_faces) == 2]
        b = min(bevel, min(size) * 0.4)
        bmesh.ops.bevel(bm, geom=edges, offset=b, segments=seg, profile=0.5, affect="EDGES")
    bm.normal_update()
    if grain is None:
        grain = max(range(3), key=lambda i: size[i])
    world_uv(bm, tile, grain)
    if rot:
        angle, axis, pivot = rot
        bmesh.ops.rotate(bm, verts=bm.verts, cent=B(*pivot), matrix=Matrix.Rotation(math.radians(angle), 3, axis))
    return new_object(name, bm, mat, 50)


def sweep(name, profile, path, mat, closed=False, tile=1.0, cap=True, smooth=40, side=1):
    """Runs a moulding along a level path. Profile: (out, up) metres; out is to the
    left of travel in the game's plan (x, z) when side=1."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    n = len(path)
    rings = []
    dist = [0.0]
    for i in range(1, n + (1 if closed else 0)):
        a, b = path[i - 1], path[i % n]
        dist.append(dist[-1] + math.dist(a, b))
    for i, p in enumerate(path):
        def d(a, b):
            v = Vector((b[0] - a[0], b[2] - a[2]))
            return v.normalized()
        prev = d(path[i - 1], p) if (i > 0 or closed) else None
        nxt = d(p, path[(i + 1) % n]) if (i < n - 1 or closed) else None
        prev = prev or nxt
        nxt = nxt or prev
        n1, n2 = Vector((prev.y, -prev.x)) * side, Vector((nxt.y, -nxt.x)) * side
        m = (n1 + n2)
        m = m / max(0.2, m.length_squared) * 2
        rings.append([bm.verts.new(B(p[0] + m.x * o, p[1] + u, p[2] + m.y * o)) for o, u in profile])
    plen = [0.0]
    for a, b in zip(profile, profile[1:]):
        plen.append(plen[-1] + math.dist(a, b))
    r0 = rnd.random()
    for i in range(n if closed else n - 1):
        A, C = rings[i], rings[(i + 1) % n]
        for k in range(len(profile) - 1):
            f = bm.faces.new((A[k], A[k + 1], C[k + 1], C[k]))
            co = [(plen[k], dist[i]), (plen[k + 1], dist[i]), (plen[k + 1], dist[i + 1]), (plen[k], dist[i + 1])]
            for l, c in zip(f.loops, co):
                l[uv].uv = (c[0] / tile + r0, c[1] / tile + r0)
    if cap and not closed:
        for r in (rings[0], rings[-1]):
            f = bm.faces.new(r)
            for l in f.loops:
                l[uv].uv = (r0, r0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # An open shell can come out inside-out, and then it bakes black: face it outward.
    a, b = path[0], path[1]
    out = Vector((b[2] - a[2], -(b[0] - a[0]))).normalized() * side
    want = B(out.x, 0, out.y)
    lot = [f for f in bm.faces if abs(f.normal.dot(want)) > 0.05 and all(v in set(rings[0]) | set(rings[1]) for v in f.verts)]
    if sum(f.normal.dot(want) * f.calc_area() for f in lot) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return new_object(name, bm, mat, smooth)


def frame(name, plane, fixed, a, b, profile, mat, face=1, tile=1.0):
    """A mitred rectangle of moulding on a wall. plane 'x' or 'z' is the wall's axis;
    a=(u0,u1) along the wall, b=(y0,y1). Profile: (in from the edge, out of the wall)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    cs = [(a[0], b[0], 1, 1), (a[1], b[0], -1, 1), (a[1], b[1], -1, -1), (a[0], b[1], 1, -1)]
    rings = []
    for u, y, su, sy in cs:
        r = []
        for i, o in profile:
            uu, yy, ff = u + su * i, y + sy * i, fixed + face * o
            r.append(bm.verts.new(B(ff, yy, uu) if plane == "x" else B(uu, yy, ff)))
        rings.append(r)
    plen = [0.0]
    for p, q in zip(profile, profile[1:]):
        plen.append(plen[-1] + math.dist(p, q))
    r0 = rnd.random()
    for i in range(4):
        A, C = rings[i], rings[(i + 1) % 4]
        L = math.dist(cs[i][:2], cs[(i + 1) % 4][:2])
        for k in range(len(profile) - 1):
            f = bm.faces.new((A[k], A[k + 1], C[k + 1], C[k]))
            for l, c in zip(f.loops, [(plen[k], 0), (plen[k + 1], 0), (plen[k + 1], L), (plen[k], L)]):
                l[uv].uv = (c[0] / tile + r0, c[1] / tile + r0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # An open shell can come out inside-out: face it into the room.
    want = B(face, 0, 0) if plane == "x" else B(0, 0, face)
    if sum(f.normal.dot(want) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return new_object(name, bm, mat, 35)


def panel(name, plane, fixed, a, b, mat, face=1, holes=(), tile=1.0, step=0.5, uv_rot=False):
    """A flat wall, floor or ceiling with rectangular holes. plane is its axis (x, y or z)."""
    us = {a[0], a[1]}
    vs = {b[0], b[1]}
    for h in holes:
        us |= {min(max(h[0], a[0]), a[1]), min(max(h[1], a[0]), a[1])}
        vs |= {min(max(h[2], b[0]), b[1]), min(max(h[3], b[0]), b[1])}

    def fill(s):
        s = sorted(s)
        out = []
        for p, q in zip(s, s[1:]):
            n = max(1, round((q - p) / step))
            out += [p + (q - p) * i / n for i in range(n)]
        return out + [s[-1]]

    us, vs = fill(us), fill(vs)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    at = {"x": lambda u, v: B(fixed, v, u), "z": lambda u, v: B(u, v, fixed), "y": lambda u, v: B(u, fixed, v)}[plane]
    grid = [[bm.verts.new(at(u, v)) for v in vs] for u in us]
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            if any(h[0] < cu < h[1] and h[2] < cv < h[3] for h in holes):
                continue
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            cs = [(us[i], vs[j]), (us[i + 1], vs[j]), (us[i + 1], vs[j + 1]), (us[i], vs[j + 1])]
            for l, c in zip(f.loops, cs):
                l[uv].uv = (c[1] / tile, c[0] / tile) if uv_rot else (c[0] / tile, c[1] / tile)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    want = {"x": B(face, 0, 0), "y": B(0, face, 0), "z": B(0, 0, face)}[plane]
    f0 = next(iter(bm.faces))
    if f0.normal.dot(want) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return new_object(name, bm, mat)


def lathe(name, pts, mat, at=(0, 0, 0), seg=24, tile=1.0, smooth=40, ripple=None):
    """Turned work. pts: (radius, height) from bottom to top. ripple(angle, t) scales the radius."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    plen = [0.0]
    for a, b in zip(pts, pts[1:]):
        plen.append(plen[-1] + math.dist(a, b))
    rmax = max(p[0] for p in pts)
    rings = []
    for k, (r, h) in enumerate(pts):
        ring = []
        for i in range(seg):
            th = 2 * math.pi * i / seg
            rr = r * (ripple(th, k / (len(pts) - 1)) if ripple else 1)
            ring.append(bm.verts.new(B(at[0] + math.cos(th) * rr, at[1] + h, at[2] + math.sin(th) * rr)))
        rings.append(ring)
    circ = 2 * math.pi * rmax
    for k in range(len(pts) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            try:
                f = bm.faces.new((rings[k][i], rings[k + 1][i], rings[k + 1][j], rings[k][j]))
            except ValueError:
                continue
            us = [i / seg * circ, i / seg * circ, (i + 1) / seg * circ, (i + 1) / seg * circ]
            vs = [plen[k], plen[k + 1], plen[k + 1], plen[k]]
            for l, u, v in zip(f.loops, us, vs):
                l[uv].uv = (u / tile, v / tile)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_object(name, bm, mat, smooth)


def tube(name, path, radius, mat, seg=8, tile=1.0, closed=False):
    """A rod along points in space."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    P = [B(*p) for p in path]
    n = len(P)
    rings = []
    up = Vector((0, 0, 1))
    d0 = (P[1] - P[0]).normalized()
    side = d0.cross(up)
    if side.length < 0.1:
        side = d0.cross(Vector((1, 0, 0)))
    side.normalize()
    for i, p in enumerate(P):
        a = P[i - 1] if (i or closed) else P[i]
        b = P[(i + 1) % n] if (i < n - 1 or closed) else P[i]
        d = (b - a).normalized()
        side = (side - d * side.dot(d)).normalized()
        q = d.cross(side)
        r = radius(i / max(1, n - 1)) if callable(radius) else radius
        rings.append([bm.verts.new(p + (side * math.cos(t) + q * math.sin(t)) * r) for t in (2 * math.pi * k / seg for k in range(seg))])
    L = 0
    for i in range(n if closed else n - 1):
        A, C = rings[i], rings[(i + 1) % n]
        dl = (P[(i + 1) % n] - P[i]).length
        for k in range(seg):
            j = (k + 1) % seg
            f = bm.faces.new((A[k], A[j], C[j], C[k]))
            for l, c in zip(f.loops, [(k, L), (k + 1, L), (k + 1, L + dl), (k, L + dl)]):
                l[uv].uv = (c[0] / seg * 0.1 / tile, c[1] / tile)
        L += dl
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_object(name, bm, mat, 50)


def surface(name, fn, nu, nv, mat, tile=(1, 1), face=None):
    """Cloth and other bent sheets: fn(u, v) gives game coordinates, u and v in 0..1.
    `face` is the way the seen side looks."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    g = [[bm.verts.new(B(*fn(i / nu, j / nv))) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
            for l, (a, b) in zip(f.loops, [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]):
                l[uv].uv = (a / nu * tile[0], b / nv * tile[1])
    bm.normal_update()
    if face and sum(f.normal.dot(B(*face)) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return new_object(name, bm, mat, 80)


def apply(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me


# -------------------------------------------------------------------- props

_cache = {}


def load(asset):
    """A scanned prop as Blender objects, hidden, with its UVs moved into the atlas."""
    if asset in _cache:
        return _cache[asset]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(WORK, "dl/m", asset, asset + ".gltf"))
    objs = [o for o in bpy.data.objects if o not in before]
    out = []
    for o in objs:
        if o.type != "MESH":
            continue
        me = o.data
        me.transform(o.matrix_world)
        o.parent = None
        o.matrix_world = Matrix()
        me.uv_layers[0].name = "UVMap"
        while len(me.uv_layers) > 1:
            me.uv_layers.remove(me.uv_layers[1])
        for c in list(me.color_attributes):
            me.color_attributes.remove(c)
        # Glass and flames are left out; the atlas has the rest.
        keep = []
        rects = []
        for m in me.materials:
            key = m.name.split(".")[0]
            rects.append(ATLAS.get(key))
        bm = bmesh.new()
        bm.from_mesh(me)
        uv = bm.loops.layers.uv["UVMap"]
        dead = []
        for f in bm.faces:
            a = rects[f.material_index]
            if not a:
                dead.append(f)
                continue
            x, y, s, t = a["rect"]
            for l in f.loops:
                u, v = l[uv].uv
                u = min(1, max(0, u)) if -0.05 < u < 1.05 else u % 1
                v = min(1, max(0, v)) if -0.05 < v < 1.05 else v % 1
                l[uv].uv = (x + u * s, 1 - (y + (1 - v) * t))
            f.material_index = 1 if a["atlas"] == "cutout" else 0
        bmesh.ops.delete(bm, geom=dead, context="FACES")
        bm.to_mesh(me)
        bm.free()
        me.materials.clear()
        me.materials.append(MATS["atlas"])
        me.materials.append(MATS["cutout"])
        o.hide_render = True
        o.hide_viewport = True
        out.append(o)
    for o in objs:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    _cache[asset] = out
    return out


def prop(asset, x, y, z, rot=0, scale=1.0, only=None, keep=1.0, recentre=False, tilt=(0, 0), name=None):
    """Stands a prop on a surface. rot in degrees about up; 0 faces the viewer (+z).
    `only` picks parts by substring; `keep` is the share of triangles to keep."""
    parts = []
    for src in load(asset):
        if only and not any(s in src.name for s in ([only] if isinstance(only, str) else only)):
            continue
        o = src.copy()
        o.data = src.data.copy()
        o.hide_render = False
        o.hide_viewport = False
        bpy.context.scene.collection.objects.link(o)
        parts.append(o)
    if len(parts) > 1:
        join(parts)
    o = parts[0]
    o.name = name or asset
    if keep < 1:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bm.to_mesh(o.data)
        bm.free()
        md = o.modifiers.new("d", "DECIMATE")
        md.ratio = keep
        apply(o)
    if recentre:
        cs = [v.co for v in o.data.vertices]
        c = [(min(v[i] for v in cs) + max(v[i] for v in cs)) / 2 for i in range(3)]
        o.data.transform(Matrix.Translation((-c[0], -c[1], -min(v[2] for v in cs))))
    o.matrix_world = (
        Matrix.Translation(B(x, y, z))
        @ Matrix.Rotation(math.radians(rot), 4, "Z")
        @ Matrix.Rotation(math.radians(tilt[0]), 4, "X")
        @ Matrix.Rotation(math.radians(tilt[1]), 4, "Y")
        @ Matrix.Scale(scale, 4)
    )
    return o


def finer(o, most=0.17):
    """Cuts long edges, so that light kept per vertex has somewhere to be kept."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    k = o.matrix_world.to_scale().x
    for _ in range(4):
        long = [e for e in bm.edges if e.calc_length() * k > most]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    bm.to_mesh(o.data)
    bm.free()


def drape(name, fn, nu, nv, mat, uv, over, frames=90):
    """Lets a cloth fall over things. fn(u, v) is where it starts, `over` what it lands
    on. The result is kept in WORK/out, as falling takes a while."""
    o = surface(name, fn, nu, nv, mat, uv, face=(0, 1, 0))
    key = hashlib.md5(repr([[round(c, 4) for c in v.co] for v in o.data.vertices][::7] + [[round(c, 3) for r in q.matrix_world for c in r] for q in over] + [frames]).encode()).hexdigest()[:10]
    file = os.path.join(WORK, "out", f"{name}.{key}.npy")
    n = len(o.data.vertices)
    if not os.path.exists(file):
        os.makedirs(os.path.dirname(file), exist_ok=True)
        hard = []
        for q in over:
            c = q.copy()
            c.data = q.data.copy()
            bpy.context.scene.collection.objects.link(c)
            c.modifiers.new("c", "COLLISION")
            c.collision.thickness_outer = 0.008
            c.collision.cloth_friction = 30
            hard.append(c)
        md = o.modifiers.new("cloth", "CLOTH")
        st = md.settings
        st.quality = 10
        st.mass = 0.5
        st.tension_stiffness = st.compression_stiffness = 12
        st.shear_stiffness = 4
        st.bending_stiffness = 0.4
        st.air_damping = 2
        md.collision_settings.collision_quality = 4
        md.collision_settings.distance_min = 0.006
        md.collision_settings.use_self_collision = True
        md.collision_settings.self_distance_min = 0.006
        md.point_cache.frame_end = frames
        sc = bpy.context.scene
        for f in range(1, frames + 1):
            sc.frame_set(f)
            bpy.context.view_layer.update()
        me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        a = np.empty(n * 3, np.float32)
        me.vertices.foreach_get("co", a)
        np.save(file, a)
        o.modifiers.clear()
        for c in hard:
            bpy.data.objects.remove(c)
        sc.frame_set(1)
    o.data.vertices.foreach_set("co", np.load(file, allow_pickle=False))
    o.data.update()
    return o


def join(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_viewport = False
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    return objs[0]


def bake_transform(o):
    flip = o.matrix_world.determinant() < 0
    o.data.transform(o.matrix_world)
    if flip:
        o.data.flip_normals()
    o.matrix_world = Matrix()
