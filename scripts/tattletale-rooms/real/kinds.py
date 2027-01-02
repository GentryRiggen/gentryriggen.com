"""The things a player can be: each one mesh with one skin, all on one sheet.

   blender -b -P kinds.py -- make [kind ...]   builds them finely and bakes them down
   blender -b -P kinds.py -- sheet             puts them on one sheet and measures them
   blender -b -P kinds.py -- look [kind ...]   a picture of each, as a check

Some begin as scans from Poly Haven (sources.json, "kinds"), some are made here.
Either way what comes out is the same sort of thing, so nothing about a model
says whether it was always in the room. The base is at 0 and the front is +z.

WORK/kinds/<kind>.blend, .npz    one thing, and its skin
WORK/out/kinds.glb, bodies.json  all of them, and how much room each takes up
WORK/tex/kinds_*.png             the sheet

Another place has a script of its own that imports this one, puts its own things in
MAKE (and COLS and ROWS, if 32 squares are too many), and calls run().
"""

import json
import math
import os
import random
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True

import bpy

def icons(kinds):
    """Each on nothing at all, in lamplight, for the row along the bottom."""
    s = bpy.context.scene
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.72, 0.74, 0.9, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    c = bpy.data.cameras.new("c")
    c.type = "ORTHO"
    cam = bpy.data.objects.new("c", c)
    cam.rotation_euler = (math.radians(74), 0, 0)
    s.collection.objects.link(cam)
    s.camera = cam
    for at, watts, size, color in (((-2, -3, 3.4), 210, 1.6, (1, 0.82, 0.6)), ((2.6, 1.5, 2.2), 90, 0.8, (0.62, 0.74, 1))):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.size, l.color = watts, size, color
        o = bpy.data.objects.new("l", l)
        o.location = at
        o.rotation_euler = (Vector((0, 0, 0.5)) - o.location).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
    s.render.resolution_x = s.render.resolution_y = 384
    s.render.film_transparent = True
    s.render.image_settings.color_mode = "RGBA"
    cycles(96)
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = 0.35
    for k in kinds:
        o = dressed(k)
        o.scale = (1 / max(o.dimensions),) * 3
        o.rotation_euler = (0, 0, math.radians(-26))
        bpy.context.view_layer.update()
        R = cam.matrix_world.to_3x3()
        pts = [R.transposed() @ (o.matrix_world @ v.co) for v in o.data.vertices]
        lo = [min(p[i] for p in pts) for i in range(3)]
        hi = [max(p[i] for p in pts) for i in range(3)]
        c.ortho_scale = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.04
        cam.location = R @ Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] + 3))
        s.render.filepath = os.path.join(OUT, "icons", k + ".png")
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(o)
    say("pictures of", len(kinds))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)

import bmesh
import numpy as np
from mathutils import Matrix, Vector

from kit import B, WORK, apply, bake_transform, box, join, lathe, new_object, surface, tube

HERE = os.path.join(WORK, "kinds")
OUT = os.path.join(WORK, "out")
PX = 1024
T0 = time.time()


def say(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


# ------------------------------------------------------------- what it is made of


class Nodes:
    """A few words for wiring up a material. Everything is worked out in space, in
    metres, so nothing here needs to be unwrapped."""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.bsdf = self.t.nodes["Principled BSDF"]
        self.at = self.add("ShaderNodeTexCoord").outputs["Object"]

    def add(self, kind, **k):
        n = self.t.nodes.new(kind)
        for a, v in k.items():
            setattr(n, a, v)
        return n

    def put(self, v, socket):
        if hasattr(v, "node"):
            self.t.links.new(v, socket)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and len(getattr(socket, "default_value", [0])) == 4:
            socket.default_value = (*v, 1)
        else:
            socket.default_value = v

    def scaled(self, by):
        n = self.add("ShaderNodeMapping")
        n.inputs["Scale"].default_value = by if isinstance(by, tuple) else (by,) * 3
        self.t.links.new(self.at, n.inputs[0])
        return n.outputs[0]

    def noise(self, scale, detail=4, rough=0.55, warp=0.0):
        n = self.add("ShaderNodeTexNoise")
        self.t.links.new(self.scaled(scale), n.inputs["Vector"])
        n.inputs["Scale"].default_value = 1
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        n.inputs["Distortion"].default_value = warp
        return n.outputs[0]

    def cells(self, scale):
        n = self.add("ShaderNodeTexVoronoi")
        self.t.links.new(self.scaled(scale), n.inputs["Vector"])
        n.inputs["Scale"].default_value = 1
        return n.outputs[0]

    def wave(self, scale, axis="X", warp=0.0):
        n = self.add("ShaderNodeTexWave", bands_direction=axis)
        self.t.links.new(self.at, n.inputs["Vector"])
        n.inputs["Scale"].default_value = scale
        n.inputs["Distortion"].default_value = warp
        return n.outputs[1]

    def math(self, op, a, b=0.0, c=0.0):
        n = self.add("ShaderNodeMath", operation=op)
        for v, s in zip((a, b, c), n.inputs):
            self.put(v, s)
        return n.outputs[0]

    def ramp(self, v, *stops):
        """Between colours or numbers: (at, value), ..."""
        n = self.add("ShaderNodeValToRGB")
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for q, (p, c) in zip(e, stops):
            q.position = p
            q.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        self.put(v, n.inputs[0])
        return n.outputs[0]

    def mix(self, k, a, b, how="MIX"):
        n = self.add("ShaderNodeMix", data_type="RGBA", blend_type=how)
        self.put(k, n.inputs[0])
        self.put(a, n.inputs[6])
        self.put(b, n.inputs[7])
        return n.outputs[2]

    def axis(self, which):
        n = self.add("ShaderNodeSeparateXYZ")
        self.t.links.new(self.at, n.inputs[0])
        return n.outputs[which]

    def worn(self):
        """High where there is an edge to rub."""
        n = self.add("ShaderNodeNewGeometry")
        return self.ramp(n.outputs["Pointiness"], (0.5, 0.0), (0.56, 1.0))

    def image(self, file):
        uv = self.add("ShaderNodeUVMap")
        uv.uv_map = "UVMap"
        n = self.add("ShaderNodeTexImage")
        n.image = bpy.data.images.load(file, check_existing=True)
        self.t.links.new(uv.outputs[0], n.inputs[0])
        return n.outputs[0]

    def done(self, color, rough=0.6, metal=0.0, bump=None, deep=0.001):
        self.put(color, self.bsdf.inputs["Base Color"])
        self.put(rough, self.bsdf.inputs["Roughness"])
        self.put(metal, self.bsdf.inputs["Metallic"])
        if bump is not None:
            n = self.add("ShaderNodeBump")
            n.inputs["Strength"].default_value = 1
            n.inputs["Distance"].default_value = deep
            self.put(bump, n.inputs["Height"])
            self.t.links.new(n.outputs[0], self.bsdf.inputs["Normal"])
        return self.m


_made = {}


def stuff(f):
    def g(*a, **k):
        key = (f.__name__, repr(a), repr(k))
        if key not in _made:
            _made[key] = f(Nodes(f.__name__), *a, **k)
        return _made[key]

    return g


@stuff
def wood(n, dark, light, along=2, rough=0.38, worn=(0.5, 0.33, 0.18)):
    """Turned or planed; `along` is the way of the grain, as Blender has it."""
    s = [70.0, 70.0, 70.0]
    s[along] = 5.0
    f = [420.0, 420.0, 420.0]
    f[along] = 14.0
    a = n.noise(tuple(s), 5, 0.6, 1.2)
    b = n.noise(tuple(f), 2)
    c = n.ramp(a, (0.3, dark), (0.72, light))
    c = n.mix(0.35, c, n.ramp(b, (0.35, 0.35), (0.65, 1.0)), "MULTIPLY")
    c = n.mix(n.math("MULTIPLY", n.worn(), 0.45), c, worn)
    r = n.math("ADD", rough - 0.08, n.math("MULTIPLY", n.noise(25, 3), 0.25))
    return n.done(c, r, 0, b, 0.0006)


@stuff
def brass(n, color=(0.78, 0.53, 0.23), dull=(0.30, 0.19, 0.08), rough=0.25):
    a = n.noise(16, 5, 0.65)
    k = n.ramp(a, (0.45, 0.0), (0.75, 0.75))
    return n.done(n.mix(k, color, dull), n.math("ADD", rough, n.math("MULTIPLY", k, 0.3)), 1.0, n.noise(90, 3), 0.0003)


@stuff
def paint(n, color, rough=0.4, deep=0.0004, spots=0.12):
    a = n.noise(22, 5, 0.6)
    c = n.mix(n.ramp(a, (0.35, spots), (0.65, 0.0)), color, (0.02, 0.015, 0.01))
    return n.done(c, rough, 0, n.noise(130, 3), deep)


@stuff
def cloth(n, color, other=None, thread=900, rough=0.95, deep=0.0005, stripe=None, axis=2):
    """Woven: a soft unevenness, and threads both ways."""
    a = n.noise(30, 4)
    c = n.mix(n.ramp(a, (0.3, 0.3), (0.7, 0.0)), color, tuple(v * 0.55 for v in color))
    if stripe:
        w = n.math("FRACT", n.math("MULTIPLY", n.axis(axis), stripe))
        c = n.mix(n.ramp(w, (0.5, 0.0), (0.52, 1.0)), c, other)
    t = n.math("ADD", n.wave(thread / 6.28, "X"), n.wave(thread / 6.28, "Z"))
    return n.done(c, rough, 0, n.math("ADD", n.math("MULTIPLY", t, 0.3), a), deep)


@stuff
def mohair(n, dark, light):
    a = n.noise((110, 110, 60), 4, 0.7, 1.5)
    b = n.noise(430, 3, 0.7, 0.5)
    c = n.ramp(n.math("ADD", n.math("MULTIPLY", a, 0.6), n.math("MULTIPLY", b, 0.4)), (0.36, dark), (0.62, light))
    return n.done(c, 1.0, 0, n.math("ADD", n.math("MULTIPLY", a, 0.7), n.math("MULTIPLY", b, 0.5)), 0.0042)


@stuff
def yarn(n, color, pale):
    b = n.noise(900, 2)
    return n.done(n.mix(n.ramp(b, (0.3, 0.0), (0.7, 1.0)), color, pale), 1.0, 0, b, 0.0006)


@stuff
def skin(n):
    """A pumpkin's."""
    r = n.add("ShaderNodeVertexColor")
    r.layer_name = "deep"
    a = n.noise(18, 5, 0.6)
    c = n.ramp(a, (0.3, (0.62, 0.19, 0.022)), (0.7, (0.80, 0.33, 0.045)))
    c = n.mix(n.ramp(n.cells(110), (0.03, 0.5), (0.1, 0.0)), c, (0.82, 0.56, 0.22))
    c = n.mix(n.math("MULTIPLY", r.outputs[0], 0.62), c, (0.33, 0.085, 0.012))
    return n.done(c, 0.42, 0, n.noise(50, 5), 0.0016)


@stuff
def glaze(n, color, pool):
    a = n.noise((9, 9, 3), 4, 0.6, 0.8)
    return n.done(n.ramp(a, (0.3, pool), (0.65, color)), 0.1, 0, n.noise(30, 3), 0.0006)


@stuff
def varnish(n):
    """A cello's: amber in the middle of the plates, dark at the rim, and flamed."""
    r = n.add("ShaderNodeVertexColor")
    r.layer_name = "deep"
    flame = n.noise((16, 16, 130), 3, 0.5, 0.8)
    grain = n.noise((620, 620, 7), 2)
    c = n.ramp(flame, (0.3, (0.235, 0.062, 0.014)), (0.7, (0.42, 0.135, 0.030)))
    c = n.mix(0.3, c, n.ramp(grain, (0.3, 0.3), (0.7, 1.0)), "MULTIPLY")
    c = n.mix(n.math("MULTIPLY", r.outputs[0], 0.7), c, (0.06, 0.014, 0.006))
    return n.done(c, 0.2, 0, grain, 0.0003)


@stuff
def earth(n):
    c = n.image(os.path.join(WORK, "tex", "globe_map.png"))
    a = n.noise(14, 5)
    return n.done(n.mix(n.ramp(a, (0.4, 0.28), (0.7, 0.0)), c, (0.24, 0.12, 0.05)), 0.24, 0, n.noise(60, 3), 0.0003)


@stuff
def record(n):
    a = n.add("ShaderNodeVectorMath", operation="LENGTH")
    n.t.links.new(n.at, a.inputs[0])
    return n.done((0.012, 0.011, 0.011), 0.25, 0, None)


@stuff
def pages(n):
    w = n.noise((3, 3, 1500), 2)
    return n.done(n.ramp(w, (0.3, (0.42, 0.31, 0.17)), (0.7, (0.74, 0.62, 0.42))), 0.9, 0, w, 0.0007)


# ------------------------------------------------------------------ shapes


def ell(at, r, mat, rot=(0, 0, 0), seg=40, name="ell", power=1.0):
    """A ball pulled out of round. rot in degrees about the game's x, y and z."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    m = Matrix.Rotation(math.radians(rot[1]), 3, "Z") @ Matrix.Rotation(math.radians(rot[0]), 3, "X") @ Matrix.Rotation(math.radians(-rot[2]), 3, "Y")
    for v in bm.verts:
        q = Vector((v.co.x * r[0], v.co.y * r[2], v.co.z * r[1]))
        if power != 1:  # fuller at one end: a pear
            q.x *= 1 + (power - 1) * -v.co.z
            q.y *= 1 + (power - 1) * -v.co.z
        v.co = m @ q + B(*at)
    return new_object(name, bm, mat, 180)


def loft(rings, mat, seg=48, name="loft", cap=True, deep=None):
    """A skin over level rings: (y, cx, cz, rx, rz) or with a function of the angle."""
    bm = bmesh.new()
    lay = bm.verts.layers.float_color.new("deep") if deep else None
    R = []
    for y, cx, cz, rx, rz, *f in rings:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            k = f[0](a) if f else 1
            v = bm.verts.new(B(cx + math.cos(a) * rx * k, y, cz + math.sin(a) * rz * k))
            if lay:
                d = deep(a, y)
                v[lay] = (d, d, d, 1)
            ring.append(v)
        R.append(ring)
    for p, q in zip(R, R[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((p[i], p[j], q[j], q[i]))
    if cap:
        bm.faces.new(R[0])
        bm.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_object(name, bm, mat, 50)


def bend(pts, n=40):
    """A smooth way through points."""
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    m = len(P) - 3
    for i in range(n + 1):
        t = i / n * m
        k = min(m - 1, int(t))
        t -= k
        a, b, c, d = P[k : k + 4]
        out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    return out


def scan(asset, scale, rot=0, only=None, mul=None, keep=None, upright=False):
    """A scan from Poly Haven, stood in the middle with its base at 0."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(WORK, "dl/m", asset, asset + ".gltf"))
    lot = []
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.type == "MESH" and not o.name.split(".")[0].endswith("_glass") and (not only or any(s in o.name for s in only)):
            if o.data.shape_keys:  # or moving it changes nothing that is drawn
                o.shape_key_clear()
            o.data.transform(o.matrix_world)
            o.parent = None
            o.matrix_world = Matrix()
            lot.append(o)
        else:
            bpy.data.objects.remove(o)
    o = join(lot) if len(lot) > 1 else lot[0]
    if upright:  # a cushion that was leaning on another
        a = np.array([v.co for v in o.data.vertices])
        c = a.mean(0)
        w, v = np.linalg.eigh(np.cov((a - c).T))
        flat = Vector(v[:, 0])
        flat = -flat if flat.y > 0 else flat
        q = flat.rotation_difference(Vector((0, -math.cos(upright), math.sin(upright))))
        o.data.transform(q.to_matrix().to_4x4() @ Matrix.Translation(-Vector(c)))
        b = np.array([v.co for v in o.data.vertices])
        # Square with the ground.
        best = min(range(-90, 90), key=lambda d: np.ptp((b @ np.array(Matrix.Rotation(math.radians(d / 2), 3, "Y")).T)[:, 2]))
        o.data.transform(Matrix.Rotation(math.radians(best / 2), 4, "Y"))
    o.data.transform(Matrix.Rotation(math.radians(rot), 4, "Z") @ Matrix.Scale(scale, 4))
    middle(o)
    if mul:
        for m in o.data.materials:
            nt = m.node_tree
            s = nt.nodes["Principled BSDF"].inputs["Base Color"]
            x = nt.nodes.new("ShaderNodeMix")
            x.data_type, x.blend_type = "RGBA", "MULTIPLY"
            x.inputs[0].default_value = 1
            if s.links:
                nt.links.new(s.links[0].from_socket, x.inputs[6])
            else:
                x.inputs[6].default_value = s.default_value
            x.inputs[7].default_value = (*mul, 1)
            nt.links.new(x.outputs[2], s)
    return o


def middle(o, by_foot=False):
    c = np.array([v.co for v in o.data.vertices])
    lo = c[:, 2].min()
    f = c[c[:, 2] < lo + 0.02] if by_foot else c
    o.data.transform(Matrix.Translation((-(f[:, 0].min() + f[:, 0].max()) / 2, -(f[:, 1].min() + f[:, 1].max()) / 2, -lo)))


def move(o, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1.0):
    """Turns about the game's axes, in degrees, then shifts."""
    o.data.transform(
        Matrix.Translation(B(x, y, z))
        @ Matrix.Rotation(math.radians(ry), 4, "Z")
        @ Matrix.Rotation(math.radians(rx), 4, "X")
        @ Matrix.Rotation(math.radians(-rz), 4, "Y")
        @ Matrix.Scale(s, 4)
    )
    return o


OAK = ((0.055, 0.024, 0.010), (0.15, 0.072, 0.032))
WALNUT = ((0.030, 0.014, 0.007), (0.095, 0.043, 0.019))
BEECH = ((0.24, 0.125, 0.055), (0.42, 0.24, 0.115))
IRON = (0.022, 0.020, 0.019)


# ------------------------------------------------------------------ the things


def chair():
    return [scan("painted_wooden_chair_02", 0.752, mul=(0.62, 0.46, 0.33))], 1250


def teapot():
    return [scan("tea_set_01", 1.3, 90, ["teapot"])], 3000


def clock():
    return [scan("mantel_clock_01", 1.42)], 2600


def vase():
    return [scan("antique_ceramic_vase_01", 0.8)], 1500


def stool():
    return [scan("wooden_stool_01", 1.1, 20, mul=(0.85, 0.62, 0.46))], 1900


def duck():
    return [scan("rubber_duck_toy", 0.72)], 1600


def cushion():
    return [scan("throw_pillows_01", 0.86, 0, ["pillow02"], upright=0.2)], 1400


def can():
    return [scan("watering_can_metal_01", 1.3, 90, mul=(0.50, 0.60, 0.56))], 2600


def bin_():
    o = scan("wicker_basket_02", 1.6, 0, ["base"], mul=(0.80, 0.62, 0.44))
    return [o], 2600


def boots():
    out = []
    for side, x, turn in (("boots_l", 0.076, 5), ("boots_r", -0.076, -9)):
        o = scan("rubber_boots", 0.93, 180, [side])
        out.append(move(o, x, 0, 0.006 * (1 if x > 0 else -2), ry=turn))
    return out, 2600


def broom():
    o = scan("wooden_broom", 0.93, mul=(0.95, 0.78, 0.60))
    return [o], 2400


def plant():
    o = scan("potted_plant_02", 0.86, 40)
    # The leaves are cut out of their cards, so that nothing is see-through.
    me = o.data
    slot = next(i for i, m in enumerate(me.materials) if "leaves" in m.name)
    im = bpy.data.images.load(os.path.join(WORK, "dl/m/potted_plant_02/textures/potted_plant_02_leaves_alpha.png"))
    w, h = im.size
    a = np.empty(w * h * im.channels, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, -1)[:, :, 0]
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.active
    see = lambda q: a[int(np.clip(q[1] % 1 * h, 0, h - 1)), int(np.clip(q[0] % 1 * w, 0, w - 1))]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == slot and max(see(l[uv].uv) for l in f.loops) < 0.5], context="FACES")
    edge = [e for e in bm.edges if e.is_valid and any(f.material_index == slot for f in e.link_faces) and len({see(l[uv].uv) > 0.5 for f in e.link_faces for l in f.loops}) > 1]
    bmesh.ops.subdivide_edges(bm, edges=edge, cuts=2, use_grid_fill=True)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == slot and see(sum((l[uv].uv for l in f.loops), Vector((0, 0))) / len(f.loops)) < 0.5], context="FACES")
    rim = [v for v in bm.verts if v.is_boundary and any(f.material_index == slot for f in v.link_faces)]
    for _ in range(2):
        bmesh.ops.smooth_vert(bm, verts=rim, factor=0.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(me)
    bm.free()
    # The earth in the pot is far finer than anybody will see.
    for m in me.materials:
        m.use_backface_culling = False
    middle(o, True)
    a = o.data.attributes.new("leaf", "BOOLEAN", "FACE")
    a.data.foreach_set("value", [p.material_index == slot for p in o.data.polygons])
    return [o], 3600


def lamp():
    """A standard lamp that is not on: turned oak, and a pleated shade."""
    W = wood(*OAK)
    out = [
        lathe("p", [(0.0001, 0.0), (0.155, 0.0), (0.16, 0.008), (0.158, 0.022), (0.145, 0.03), (0.13, 0.034), (0.118, 0.046), (0.07, 0.058), (0.042, 0.075), (0.03, 0.1), (0.034, 0.115), (0.028, 0.13), (0.02, 0.17), (0.024, 0.3), (0.03, 0.42), (0.027, 0.5), (0.017, 0.56), (0.03, 0.575), (0.033, 0.59), (0.028, 0.605), (0.016, 0.62), (0.019, 0.8), (0.022, 0.92), (0.017, 1.02), (0.027, 1.035), (0.03, 1.05), (0.02, 1.07), (0.013, 1.09), (0.012, 1.14), (0.0001, 1.145)], W, seg=48),
        lathe("c", [(0.019, 1.13), (0.021, 1.14), (0.016, 1.15), (0.014, 1.2), (0.017, 1.21), (0.0001, 1.215)], brass(), seg=32),
    ]
    L = cloth((0.60, 0.45, 0.27))
    trim = cloth((0.24, 0.045, 0.035))
    y0, y1 = 1.13, 1.43
    prof = [(0.25, 0), (0.249, 0.004), (0.238, 0.035), (0.215, 0.09), (0.19, 0.15), (0.165, 0.21), (0.146, 0.27), (0.14, 0.3)]
    pleat = lambda a, t: 1 + 0.013 * math.cos(a * 56) + 0.018 * abs(math.cos(a * 4)) * (1 - t)
    out.append(lathe("s", [(r, y0 + h) for r, h in prof], L, seg=336, ripple=pleat))
    out.append(lathe("si", [(r - 0.004, y0 + h) for r, h in prof], cloth((0.72, 0.58, 0.38)), seg=336, ripple=pleat))
    for r, y, k in ((0.253, y0 + 0.006, 1), (0.142, y1, 0)):
        ring = [(r * (1 + 0.018 * k * abs(math.cos(4 * a))) * math.cos(a), y, r * (1 + 0.018 * k * abs(math.cos(4 * a))) * math.sin(a)) for a in (2 * math.pi * i / 96 for i in range(96))]
        out.append(tube("t", ring, 0.006, trim, 8, closed=True))
    out.append(tube("sp", [(-0.14, y1 - 0.02, 0), (0.14, y1 - 0.02, 0)], 0.0025, brass(), 6))
    out.append(tube("rod", [(0, 1.2, 0), (0, 1.475, 0)], 0.003, brass(), 6))
    out.append(lathe("fin", [(0.0001, 1.465), (0.01, 1.47), (0.007, 1.48), (0.013, 1.492), (0.015, 1.503), (0.009, 1.515), (0.004, 1.53), (0.0001, 1.535)], brass(), seg=24))
    # Just inside, the bulb that is off.
    out.append(ell((0, 1.255, 0), (0.03, 0.04, 0.03), paint((0.72, 0.68, 0.58), 0.2)))
    return out, 3400


def umbrellas():
    """A green glazed stand with three umbrellas and a stick in it."""
    G = glaze((0.055, 0.17, 0.115), (0.012, 0.05, 0.036))
    prof = [(0.0001, 0.0), (0.118, 0.0), (0.124, 0.008), (0.124, 0.03), (0.116, 0.042), (0.112, 0.06), (0.117, 0.2), (0.116, 0.36), (0.112, 0.43), (0.121, 0.445), (0.127, 0.455), (0.124, 0.466), (0.112, 0.465), (0.105, 0.45), (0.108, 0.3), (0.105, 0.05), (0.0001, 0.045)]
    bulge = lambda a, t: 1 + (0.02 * math.cos(a * 10) if 0.25 < t < 0.55 else 0)
    out = [lathe("pot", prof, G, seg=120, ripple=bulge)]
    for a, lean, turn, color, other, tall in (
        (0.5, 11, 30, (0.022, 0.026, 0.055), None, 0.74),
        (2.5, 12, 150, (0.20, 0.022, 0.022), None, 0.79),
        (4.5, 10, 250, (0.030, 0.065, 0.040), (0.19, 0.15, 0.07), 0.71),
    ):
        C = cloth(color, other, stripe=18 if other else None)
        fold = lambda q, t: 1 + 0.22 * (0.5 + 0.5 * math.cos(q * 8 + t * 5)) ** 2
        body = lathe("u", [(0.004, 0.02), (0.010, 0.07), (0.019, 0.16), (0.027, 0.3), (0.030, 0.42), (0.024, 0.52), (0.021, 0.545), (0.023, 0.56), (0.013, 0.575), (0.009, 0.6)], C, seg=96, ripple=fold)
        band = lathe("b", [(0.031, 0.425), (0.0325, 0.43), (0.0325, 0.442), (0.031, 0.447)], C, seg=32, ripple=lambda q, t: 1.12)
        stick = tube("st", [(0, 0.0, 0), (0, tall - 0.06, 0)], 0.0055, wood(*BEECH), 12)
        hook = bend([(0, tall - 0.08, 0), (0, tall - 0.03, 0), (0.008, tall - 0.002, 0), (0.036, tall + 0.014, 0), (0.064, tall - 0.004, 0), (0.07, tall - 0.035, 0), (0.068, tall - 0.05, 0)], 28)
        H = tube("h", hook, lambda t: 0.0095 - 0.002 * t, wood(*(OAK if a < 4 else BEECH), rough=0.25), 14)
        ring = lathe("r", [(0.0095, tall - 0.085), (0.012, tall - 0.083), (0.012, tall - 0.072), (0.0095, tall - 0.07)], brass(), seg=24)
        o = join([body, band, stick, H, ring])
        r = 0.05
        move(o, ry=turn)
        # Leaning out against the rim.
        o.data.transform(Matrix.Translation(B(math.cos(a) * r * 0.35, 0.05, math.sin(a) * r * 0.35)) @ Matrix.Rotation(math.radians(lean), 4, Vector((-math.sin(-a), math.cos(-a), 0))))
        out.append(o)
    cane = tube("cane", bend([(-0.02, 0.05, -0.06), (-0.03, 0.4, -0.09), (-0.035, 0.66, -0.103)], 12), 0.008, wood(*WALNUT, rough=0.25), 12)
    out += [cane, ell((-0.036, 0.675, -0.105), (0.019, 0.017, 0.019), brass())]
    return out, 3600


def teddy():
    """An old jointed bear: honey mohair, felt pads, boot-button eyes."""
    F = mohair((0.20, 0.095, 0.035), (0.50, 0.29, 0.125))
    pad = cloth((0.42, 0.27, 0.15))
    dark = paint((0.018, 0.012, 0.009), 0.12)
    nose = cloth((0.03, 0.018, 0.014))
    out = []
    out.append(ell((0, 0.108, 0), (0.083, 0.108, 0.074), F, name="fur", power=1.14))
    out.append(ell((0, 0.262, 0.012), (0.077, 0.072, 0.07), F, name="fur"))
    out.append(ell((0, 0.243, 0.077), (0.037, 0.031, 0.038), F, name="fur"))
    for s in (-1, 1):
        out.append(ell((s * 0.06, 0.318, 0.0), (0.03, 0.03, 0.014), F, (0, 0, s * -28), name="fur"))
        out.append(ell((s * 0.06, 0.3175, 0.009), (0.02, 0.02, 0.009), pad, (0, 0, s * -28)))
        # Arms hang a little forward; legs are out in front.
        out.append(ell((s * 0.1, 0.135, 0.03), (0.03, 0.085, 0.032), F, (-32, s * -10, s * 20), name="fur", power=0.86))
        out.append(ell((s * 0.117, 0.072, 0.085), (0.02, 0.022, 0.010), pad, (40, 0, 0)))
        out.append(ell((s * 0.064, 0.045, 0.083), (0.041, 0.092, 0.043), F, (-84, s * 16, 0), name="fur", power=1.1))
        out.append(ell((s * 0.088, 0.052, 0.168), (0.037, 0.05, 0.022), F, (-6, s * 16, 0), name="fur"))
        out.append(ell((s * 0.0925, 0.052, 0.1835), (0.027, 0.038, 0.011), pad, (-6, s * 16, 0)))
        out.append(ell((s * 0.0285, 0.279, 0.0735), (0.0082, 0.0082, 0.006), dark, (0, s * 20, 0), 24))
    out.append(ell((0, 0.256, 0.112), (0.0145, 0.0095, 0.007), nose, seg=24))
    for a, b in (((0, 0.248, 0.1155), (0, 0.234, 0.1135)), ((0, 0.234, 0.1135), (-0.014, 0.2275, 0.107)), ((0, 0.234, 0.1135), (0.014, 0.2275, 0.107))):
        out.append(tube("st", [a, b], 0.0016, nose, 6))
    # A ribbon, tied at the front.
    R = cloth((0.33, 0.028, 0.030), (0.52, 0.10, 0.09), stripe=None, rough=0.6)
    ring = [(0.062 * math.cos(a), 0.2 + 0.004 * math.sin(a), 0.006 + 0.057 * math.sin(a)) for a in (2 * math.pi * i / 40 for i in range(40))]
    out.append(tube("rb", ring, 0.0062, R, 8, closed=True))
    for s in (-1, 1):
        def loop(u, v, s=s):
            a = u * 2 * math.pi
            w = 0.011 * (0.5 + 0.9 * math.sin(a / 2))
            return (s * (0.021 - 0.021 * math.cos(a)), 0.197 + 0.011 * math.sin(a) + (v - 0.5) * 2 * w * 0.8, 0.071 + 0.006 * math.sin(a / 2))
        def tail(u, v, s=s):
            return (s * (0.004 + 0.022 * u) + (v - 0.5) * 0.017, 0.195 - 0.045 * u, 0.07 + 0.006 * math.sin(u * 3) + 0.004)
        for f in (loop, tail):
            o = surface("bow", f, 24, 4, R)
            md = o.modifiers.new("s", "SOLIDIFY")
            md.thickness = 0.0022
            apply(o)
            out.append(o)
    out.append(ell((0, 0.197, 0.075), (0.008, 0.009, 0.007), R))
    return out, 3000


def books():
    """Five old cloth books in a pile, none of them straight."""
    r = random.Random(5)
    out = []
    y = 0.0
    gilt = brass((0.72, 0.47, 0.17), (0.5, 0.3, 0.1), 0.35)
    for k, (w, d, t, color, turn, dx, dz) in enumerate((
        (0.285, 0.205, 0.056, (0.028, 0.060, 0.045), 3, 0, 0),
        (0.270, 0.195, 0.044, (0.17, 0.030, 0.024), -5, 0.004, 0.002),
        (0.262, 0.185, 0.050, (0.030, 0.040, 0.088), 8, -0.004, -0.002),
        (0.235, 0.165, 0.036, (0.27, 0.165, 0.060), -11, 0.006, 0.004),
        (0.220, 0.150, 0.042, (0.085, 0.030, 0.045), 14, 0.0, 0.0),
    )):
        C = cloth(color, rough=0.72)
        b = 0.0035
        s = []
        for yy in (0, t - b):
            s.append(box("cv", (-w / 2, w / 2), (yy, yy + b), (-d / 2, d / 2), C, 0.0012))
        # The spine faces you, a little round.
        def spine(u, v, t=t, d=d, w=w):
            a = (v - 0.5) * math.pi
            return ((u - 0.5) * (w - 0.001), t / 2 + math.sin(a) * (t / 2 - 0.0004), d / 2 + math.cos(a) * 0.009 - 0.001)
        sp = surface("sp", spine, 40, 14, C, face=(0, 0, 1))
        md = sp.modifiers.new("s", "SOLIDIFY")
        md.thickness = 0.003
        apply(sp)
        s.append(sp)
        for q in (-0.36, -0.2, 0.2, 0.36):
            x = q * w
            band = [(x, t / 2 + math.sin(a) * (t / 2), d / 2 + math.cos(a) * 0.0102 - 0.001) for a in (math.pi * (i / 12 - 0.5) for i in range(13))]
            s.append(tube("bd", band, 0.0016, gilt if abs(q) > 0.3 else C, 6))
        plate = lambda u, v, t=t, d=d, w=w: ((u - 0.5) * w * 0.26, t / 2 + (v - 0.5) * t * 0.42, d / 2 + math.cos(math.asin((v - 0.5) * 0.84)) * 0.009 - 0.0004)
        s.append(surface("pl", plate, 4, 4, gilt, face=(0, 0, 1)))
        s.append(box("pg", (-w / 2 + 0.005, w / 2 - 0.005), (b, t - b), (-d / 2 + 0.005, d / 2 - 0.003), pages(), 0.001))
        o = join(s)
        move(o, dx, y, dz, ry=turn)
        out.append(o)
        y += t + 0.0008
    return out, 2400


def pumpkin():
    def rib(a):
        k = abs(math.cos(a * 5))
        return 0.865 + 0.135 * k**0.55
    rings = []
    n = 40
    for i in range(n + 1):
        t = math.pi * i / n
        r = math.sin(t) ** 0.82
        y = 0.118 - 0.118 * math.cos(t) * (1 - 0.22 * (abs(math.cos(t)) ** 6))
        f = lambda a, t=t: 1 + (rib(a) - 1) * min(1, math.sin(t) * 1.5) + 0.012 * math.sin(a * 2 + 1)
        rings.append((y, 0, 0, max(0.002, 0.176 * r), max(0.002, 0.172 * r), f))
    body = loft(rings, skin(), 180, "pk", deep=lambda a, y: (1 - abs(math.cos(a * 5)) ** 0.5) ** 1.5)
    S = wood((0.075, 0.062, 0.022), (0.21, 0.17, 0.075), rough=0.7)
    stem = bend([(0, 0.2, 0), (0.002, 0.235, 0.002), (0.012, 0.262, 0.006), (0.034, 0.284, 0.012), (0.046, 0.292, 0.014)], 24)
    st = tube("stem", stem, lambda t: 0.024 * (1 - t) ** 2 + 0.0115 + 0.004 * max(0, t - 0.8) * 5, S, 10)
    return [body, st], 1900


def wool():
    """Three balls of wool, wound strand by strand, and two needles."""
    r = random.Random(4)
    out = []
    for (x, z, rad, y), color, pale in (
        ((-0.052, 0.018, 0.082, 0), (0.19, 0.028, 0.040), (0.42, 0.11, 0.11)),
        ((0.083, 0.045, 0.060, 0), (0.50, 0.37, 0.19), (0.72, 0.60, 0.39)),
        ((0.052, -0.062, 0.066, 0), (0.030, 0.085, 0.095), (0.11, 0.22, 0.21)),
    ):
        Y = yarn(color, pale)
        c = (x, rad + y, z)
        out.append(ell(c, (rad * 0.955,) * 3, Y, seg=32))
        for g in range(15):
            # A lay of strands side by side, all the way round.
            n = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized()
            u = n.orthogonal().normalized()
            v = n.cross(u)
            w = 0.0031
            m = 7
            for q in range(m):
                h = (q - m / 2 + 0.5) * w * 1.75 + r.uniform(-0.1, 0.1) * rad
                e = rad * (0.965 + 0.022 * (g / 15))
                k = math.sqrt(max(0, e * e - h * h))
                pts = [tuple(Vector(c) + n * h + (u * math.cos(a) + v * math.sin(a)) * k) for a in (2 * math.pi * i / 40 for i in range(40))]
                out.append(tube("y", pts, w, Y, 5, closed=True))
    loose = bend([(0.1, 0.003, 0.1), (0.125, 0.003, 0.118), (0.09, 0.003, 0.14), (0.03, 0.003, 0.128), (-0.02, 0.003, 0.14), (-0.07, 0.003, 0.125)], 40)
    out.append(tube("end", loose, 0.0026, yarn((0.50, 0.37, 0.19), (0.72, 0.60, 0.39)), 6))
    N = wood(*BEECH, rough=0.3)
    for a, b in (((-0.015, 0.10, 0.03), (0.07, 0.262, -0.055)), ((0.0, 0.095, -0.01), (-0.072, 0.27, 0.02))):
        out.append(tube("nd", [a, b], 0.0036, N, 10))
        out.append(ell(b, (0.009,) * 3, paint((0.30, 0.03, 0.03), 0.2), seg=20))
    # Strands this fine can't be thinned out by a machine: what wears their skin is plain balls.
    low = [ell((x, rad, z), (rad * 1.005,) * 3, N, seg=26) for x, z, rad in ((-0.052, 0.018, 0.082), (0.083, 0.045, 0.060), (0.052, -0.062, 0.066))]
    low.append(tube("end", loose, 0.0026, N, 5))
    for a, b in (((-0.015, 0.10, 0.03), (0.07, 0.262, -0.055)), ((0.0, 0.095, -0.01), (-0.072, 0.27, 0.02))):
        low += [tube("nd", [a, b], 0.0036, N, 7), ell(b, (0.009,) * 3, N, seg=10)]
    return out, 3000, low


def globe():
    W = wood(*WALNUT, rough=0.25)
    out = [
        lathe("base", [(0.0001, 0), (0.108, 0), (0.113, 0.006), (0.111, 0.016), (0.098, 0.024), (0.085, 0.027), (0.05, 0.036), (0.026, 0.05), (0.018, 0.068), (0.023, 0.08), (0.025, 0.088), (0.017, 0.1), (0.012, 0.112), (0.0001, 0.115)], W, seg=64),
    ]
    c = (0, 0.28, 0)
    R = 0.142
    tilt = 23
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    nu, nv = 96, 48
    V = [[bm.verts.new((math.cos(2 * math.pi * i / nu) * math.sin(math.pi * j / nv) * R, math.sin(2 * math.pi * i / nu) * math.sin(math.pi * j / nv) * R, -math.cos(math.pi * j / nv) * R)) for i in range(nu)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu):
            k = (i + 1) % nu
            f = bm.faces.new((V[j][i], V[j][k], V[j + 1][k], V[j + 1][i]))
            for l, q in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uv].uv = (q[0] / nu, q[1] / nv)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    o = new_object("ball", bm, earth(), 180)
    o.data.transform(Matrix.Translation(B(*c)) @ Matrix.Rotation(math.radians(tilt), 4, "Y") @ Matrix.Rotation(math.radians(-70), 4, "Z"))
    out.append(o)
    # The brass half-ring that holds it.
    a0 = math.radians(90 - tilt)
    rr = R + 0.013
    def ring(u, v):
        a = a0 - u * math.pi
        k = v * 2 * math.pi
        q = rr + 0.0035 * math.cos(k)
        return (c[0] + math.cos(a) * q, c[1] + math.sin(a) * q, 0.008 * math.sin(k))
    out.append(surface("ring", ring, 72, 12, brass()))
    for s in (1, -1):
        d = (math.cos(a0) * s, math.sin(a0) * s)
        out.append(tube("pin", [(c[0] + d[0] * (R - 0.004), c[1] + d[1] * (R - 0.004), 0), (c[0] + d[0] * (rr + 0.016), c[1] + d[1] * (rr + 0.016), 0)], 0.0042, brass(), 12))
        out.append(ell((c[0] + d[0] * (rr + 0.018), c[1] + d[1] * (rr + 0.018), 0), (0.0085,) * 3, brass(), seg=20))
    out.append(tube("neck", [(0, 0.108, 0), (0, c[1] - rr + 0.002, 0)], 0.0085, brass(), 16))
    return out, 2600


def dummy():
    """A dressmaker's form in worn linen, on a turned stand."""
    L = cloth((0.52, 0.41, 0.28), deep=0.0008)
    prof = [  # height, half width, half depth, how far forward
        (0.76, 0.135, 0.105, 0.0), (0.775, 0.148, 0.116, 0.0), (0.83, 0.158, 0.124, -0.002), (0.89, 0.150, 0.114, -0.002), (0.95, 0.126, 0.094, 0.002), (0.99, 0.114, 0.086, 0.005),
        (1.03, 0.117, 0.09, 0.008), (1.09, 0.134, 0.103, 0.013), (1.14, 0.144, 0.112, 0.016), (1.19, 0.148, 0.105, 0.011), (1.235, 0.15, 0.09, 0.002), (1.27, 0.14, 0.075, -0.006), (1.295, 0.11, 0.062, -0.01), (1.312, 0.072, 0.052, -0.01), (1.33, 0.05, 0.046, -0.008), (1.36, 0.043, 0.042, -0.004), (1.375, 0.043, 0.042, -0.004),
    ]
    P = bend([(a, b, c) for a, b, c, _ in prof], 90)
    Z = bend([(a, d, 0) for a, _, _, d in prof], 90)
    rings = []
    for (y, rx, rz), (_, z, _) in zip(P, Z):
        # Squarer than an oval, as a back and a front are.
        f = lambda a, y=y: (abs(math.cos(a)) ** 2.3 + abs(math.sin(a)) ** 2.3) ** (-1 / 2.3) * (1 - 0.006 * max(0, 1 - abs(math.sin(a)) / 0.02) )
        rings.append((y, 0, z, rx, rz, f))
    out = [loft(rings, L, 128, "form")]
    W = wood(*WALNUT, rough=0.3)
    out.append(lathe("cap", [(0.046, 1.374), (0.049, 1.378), (0.046, 1.386), (0.03, 1.392), (0.012, 1.396), (0.009, 1.402), (0.015, 1.41), (0.014, 1.421), (0.006, 1.429), (0.0001, 1.431)], W, (0, 0, -0.004), 40))
    # Seams, tape and pins.
    thread = cloth((0.24, 0.17, 0.10))
    for a in (90, 52, 128, 0, 180, 270, 228, 312):
        q = math.radians(a)
        pts = []
        for (y, rx, rz), (_, z, _) in list(zip(P, Z))[::3]:
            k = (abs(math.cos(q)) ** 2.3 + abs(math.sin(q)) ** 2.3) ** (-1 / 2.3)
            pts.append((math.cos(q) * rx * k * 1.002, y, z + math.sin(q) * rz * k * 1.002))
        out.append(tube("seam", pts, 0.0011, thread, 5))
    tape = []
    for i in range(61):
        t = i / 60 * 2 - 1
        a = math.radians(90 + t * 150)
        y = 1.325 - 0.0
        if abs(t) < 0.35:
            tape.append(None)
    T = cloth((0.72, 0.58, 0.16), (0.05, 0.04, 0.03), stripe=100, rough=0.6)
    for s in (-1, 1):
        # Round the neck and down the front.
        way = bend([(0, 1.318, -0.066), (s * 0.052, 1.326, -0.04), (s * 0.063, 1.316, 0.01), (s * 0.05, 1.285, 0.062), (s * 0.046, 1.22, 0.106), (s * 0.047, 1.14, 0.131), (s * 0.05, 1.05 if s > 0 else 1.0, 0.12 if s > 0 else 0.112)], 50)
        def strip(u, v, way=way, s=s):
            p = Vector(way[round(u * 50)])
            k = min(1, max(0, (p.z - 0.02) / 0.05))
            side = Vector((1, 0, 0)) * k + Vector((0, 1, 0.3)) * (1 - k)
            return tuple(p + side.normalized() * (v - 0.5) * 0.017)
        o = surface("tape", strip, 50, 2, T)
        md = o.modifiers.new("s", "SOLIDIFY")
        md.thickness = 0.002
        md.offset = 0
        apply(o)
        out.append(o)
    out.append(lathe("rim", [(0.0001, 0.745), (0.128, 0.745), (0.136, 0.75), (0.137, 0.758), (0.132, 0.764), (0.0001, 0.766)], W, seg=64, ripple=lambda a, t: (abs(math.cos(a)) ** 2.3 + abs(math.sin(a) / 0.78) ** 2.3) ** (-1 / 2.3)))
    out.append(lathe("pole", [(0.0001, 0.1), (0.026, 0.11), (0.032, 0.13), (0.02, 0.15), (0.016, 0.2), (0.023, 0.3), (0.026, 0.36), (0.017, 0.43), (0.014, 0.47), (0.026, 0.48), (0.028, 0.492), (0.02, 0.505), (0.012, 0.52), (0.012, 0.75)], W, seg=32))
    for a in (90, 210, 330):
        q = math.radians(a)
        leg = bend([(0, 0.15, 0), (0.05, 0.145, 0), (0.11, 0.085, 0), (0.155, 0.024, 0), (0.19, 0.012, 0)], 24)
        o = tube("leg", leg, lambda t: 0.0155 - 0.004 * t, W, 12)
        out.append(move(o, ry=-a))
        out.append(ell((math.cos(q) * 0.19, 0.0135, math.sin(q) * 0.19), (0.017, 0.0135, 0.017), W, seg=20))
    return out, 3800


def hatstand():
    W = wood((0.10, 0.038, 0.014), (0.22, 0.095, 0.04), rough=0.28)
    out = [lathe("pole", [(0.0001, 0.05), (0.03, 0.06), (0.034, 0.08), (0.022, 0.1), (0.019, 0.16), (0.023, 0.4), (0.026, 0.52), (0.02, 0.62), (0.03, 0.635), (0.032, 0.65), (0.022, 0.665), (0.019, 0.7), (0.021, 1.0), (0.018, 1.3), (0.029, 1.315), (0.031, 1.33), (0.022, 1.345), (0.019, 1.4), (0.018, 1.6), (0.027, 1.612), (0.02, 1.626), (0.026, 1.648), (0.025, 1.668), (0.012, 1.686), (0.0001, 1.69)], W, seg=36)]
    for a in (45, 135, 225, 315):
        # Bentwood: an S up top, a hoop for sticks, and a curled foot.
        up = bend([(0.016, 1.36, 0), (0.05, 1.33, 0), (0.095, 1.37, 0), (0.12, 1.44, 0), (0.16, 1.475, 0), (0.2, 1.455, 0), (0.205, 1.42, 0)], 36)
        low = bend([(0.016, 1.34, 0), (0.06, 1.27, 0), (0.105, 1.245, 0), (0.14, 1.27, 0), (0.14, 1.3, 0)], 28)
        foot = bend([(0.0, 0.34, 0), (0.05, 0.3, 0), (0.07, 0.19, 0), (0.1, 0.075, 0), (0.16, 0.02, 0), (0.212, 0.015, 0), (0.226, 0.03, 0)], 36)
        for p, r in ((up, 0.0105), (low, 0.009), (foot, 0.0125)):
            o = tube("arm", p, r, W, 12)
            out.append(move(o, ry=a))
            e = p[-1]
            q = math.radians(a)
            out.append(ell((e[0] * math.cos(q), e[1], -e[0] * math.sin(q)), (r * 1.5,) * 3, W, seg=18))
    hoop = [(0.118 * math.cos(a), 0.44, 0.118 * math.sin(a)) for a in (2 * math.pi * i / 64 for i in range(64))]
    out.append(tube("hoop", hoop, 0.0085, W, 10, closed=True))
    for a in (0, 90, 180, 270):
        q = math.radians(a)
        out.append(tube("sp", [(0.02 * math.cos(q), 0.44, 0.02 * math.sin(q)), (0.118 * math.cos(q), 0.44, 0.118 * math.sin(q))], 0.005, W, 8))
    # Gran's garden hat, a bowler, and a long scarf.
    hat = scan("fishermans_hat", 0.9, 30, mul=(0.95, 0.80, 0.55))
    out.append(move(hat, -0.155, 1.43, 0.15, rx=14, rz=-16))
    felt = cloth((0.030, 0.024, 0.022), deep=0.0003, rough=0.9)
    dome = [(0.145, 0.016), (0.148, 0.02), (0.143, 0.017), (0.12, 0.006), (0.1, 0.004), (0.098, 0.03), (0.095, 0.07), (0.085, 0.1), (0.06, 0.122), (0.03, 0.131), (0.0001, 0.133)]
    bowler = lathe("bowler", dome, felt, seg=72, ripple=lambda a, t: 1 + 0.07 * math.cos(2 * a))
    band = lathe("band", [(0.1, 0.008), (0.1012, 0.009), (0.0995, 0.032), (0.098, 0.033)], cloth((0.10, 0.02, 0.025), rough=0.5), seg=72, ripple=lambda a, t: 1 + 0.07 * math.cos(2 * a))
    out.append(move(join([bowler, band]), 0.15, 1.44, 0.145, rx=10, ry=40, rz=14))
    S = cloth((0.27, 0.050, 0.035), (0.55, 0.41, 0.21), stripe=14, deep=0.0012, thread=420)
    for s, drop in ((1, 0.56), (-1, 0.44)):
        def hang(u, v, s=s, drop=drop):
            a = (v - 0.5) * 0.10
            fold = 0.012 * math.sin(v * 15 + u * 2)
            x = 0.145 + 0.012 * u * s + fold * 0.6
            over = 0.026
            if u < 0.12:
                t = u / 0.12
                y = 1.492 - (1 - math.cos(t * math.pi / 2)) * 0.03
                z = s * math.sin(t * math.pi / 2) * over
            else:
                y = 1.462 - (u - 0.12) / 0.88 * drop
                z = s * (over + 0.006 * math.sin(u * 7))
            k = 0.35 + 0.65 * min(1, u * 2.2)
            return (x + a * k, y, z + fold * k)
        o = surface("scarf", hang, 60, 18, S)
        md = o.modifiers.new("s", "SOLIDIFY")
        md.thickness = 0.006
        md.offset = 0
        apply(o)
        out.append(move(o, ry=-135))
    return out, 5200


def gramophone():
    """An oak box, a turning record and a brass horn like a flower."""
    W = wood(*OAK, along=0, rough=0.3)
    out = [
        box("foot", (-0.14, 0.14), (0, 0.022), (-0.14, 0.14), W, 0.006, grain=0),
        box("body", (-0.125, 0.125), (0.022, 0.135), (-0.125, 0.125), W, 0.003, grain=0),
        box("top", (-0.138, 0.138), (0.135, 0.155), (-0.138, 0.138), W, 0.007, grain=0),
    ]
    for f in (-0.1262,):
        out.append(box("pan", (-0.095, 0.095), (0.045, 0.113), (0.1255, 0.1275), W, 0.001, grain=0))
    for s in (-1, 1):
        for z in (-1, 1):
            out.append(lathe("col", [(0.0001, 0.022), (0.012, 0.022), (0.012, 0.03), (0.008, 0.035), (0.0095, 0.06), (0.0095, 0.1), (0.008, 0.122), (0.012, 0.127), (0.012, 0.135), (0.0001, 0.135)], W, (s * 0.125, 0, z * 0.125), 20))
    out.append(lathe("plat", [(0.0001, 0.155), (0.112, 0.155), (0.114, 0.16), (0.112, 0.167), (0.0001, 0.167)], brass(), seg=64))
    disc = [(0.0001, 0.17), (0.109, 0.17), (0.11, 0.1715)] + [(0.108 - i * 0.0021, 0.1733 - 0.0009 * (i % 2)) for i in range(33)] + [(0.037, 0.1733), (0.0001, 0.1733)]
    out.append(lathe("disc", disc, paint((0.012, 0.011, 0.011), 0.28, 0.0), seg=96))
    out.append(lathe("lab", [(0.034, 0.1732), (0.0338, 0.1738), (0.0001, 0.1738)], paint((0.34, 0.05, 0.035), 0.5), seg=48))
    out.append(lathe("pin", [(0.004, 0.173), (0.004, 0.18), (0.0001, 0.182)], brass(), seg=16))
    # The crank.
    out.append(tube("cr", [(0.125, 0.08, 0.02), (0.168, 0.08, 0.02), (0.172, 0.083, 0.02), (0.172, 0.13, 0.02), (0.176, 0.134, 0.02), (0.18, 0.134, 0.02)], 0.0045, brass(), 10))
    out.append(ell((0.196, 0.134, 0.02), (0.017, 0.0105, 0.0105), wood(*WALNUT), seg=20))
    # The horn: up from the back on a bracket, and over the record to the front.
    G = brass((0.80, 0.55, 0.22), (0.42, 0.26, 0.10), 0.2)
    out.append(tube("br", bend([(0, 0.15, -0.13), (0, 0.21, -0.155), (0, 0.285, -0.15), (0, 0.315, -0.125)], 20), 0.0085, G, 12))
    way = bend([(0, 0.196, 0.062), (0, 0.2, 0.02), (0, 0.235, -0.045), (0, 0.29, -0.105), (0, 0.35, -0.085), (0, 0.395, -0.02), (0, 0.42, 0.04)], 60)
    def horn(u, v):
        k = round(u * 60)
        p = Vector(way[k])
        d = (Vector(way[min(60, k + 1)]) - Vector(way[max(0, k - 1)])).normalized()
        side = Vector((1, 0, 0))
        up = side.cross(d) * -1
        a = v * 2 * math.pi
        r = 0.0085 + 0.030 * u**1.6 + 0.142 * max(0, (u - 0.52) / 0.48) ** 2.3
        r *= 1 + 0.05 * abs(math.sin(a * 4.5)) * max(0, (u - 0.6) / 0.4)
        return tuple(p + (side * math.cos(a) + up * math.sin(a)) * r + d * (0.012 * abs(math.sin(a * 4.5)) * max(0, (u - 0.8) / 0.2)))
    h = surface("horn", horn, 60, 144, G)
    md = h.modifiers.new("s", "SOLIDIFY")
    md.thickness = 0.003
    apply(h)
    out.append(h)
    out.append(ell((0, 0.196, 0.07), (0.019, 0.019, 0.01), brass(), seg=28))
    out.append(tube("nd", [(0, 0.19, 0.074), (0, 0.175, 0.08)], 0.0016, brass(), 6))
    return out, 4200


def cello():
    """Resting on a small iron stand, strings to the front."""
    V = varnish()
    half = bend([  # half the outline: (across, up)
        (0.0, 0.0, 0), (0.06, 0.004, 0), (0.125, 0.035, 0), (0.158, 0.095, 0), (0.155, 0.15, 0), (0.132, 0.19, 0), (0.113, 0.212, 0), (0.088, 0.25, 0), (0.084, 0.285, 0), (0.1, 0.325, 0), (0.122, 0.345, 0), (0.124, 0.38, 0), (0.113, 0.43, 0), (0.085, 0.468, 0), (0.04, 0.484, 0), (0.0, 0.486, 0),
    ], 90)
    ol = [(x, y) for x, y, _ in half] + [(-x, y) for x, y, _ in half[-2:0:-1]]
    n = len(ol)
    parts = []
    thick = 0.075

    def plate(z, out_, seg=9):
        """An arched plate, like the lid of a pie."""
        bm = bmesh.new()
        lay = bm.verts.layers.float_color.new("deep")
        R = []
        for k in range(seg + 1):
            t = k / seg
            ring = []
            for x, y in ol:
                cy = 0.245
                px, py = x * (1 - t) , cy + (y - cy) * (1 - t)
                if k == 0:
                    px, py = x * 1.03, cy + (y - cy) * 1.014
                h = 0.016 * (1 - (1 - t) ** 3.2)
                v = bm.verts.new(B(px, py, z + out_ * h))
                d = max(0, 1 - t * 3.2) ** 1.5
                v[lay] = (d, d, d, 1)
                ring.append(v)
            R.append(ring)
        for p, q in zip(R, R[1:]):
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((p[i], p[j], q[j], q[i]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.normal_update()
        if sum(f.normal.dot(B(0, 0, out_)) for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        o = new_object("plate", bm, V, 40)
        md = o.modifiers.new("s", "SOLIDIFY")
        md.thickness = 0.003
        apply(o)
        return o

    parts += [plate(thick / 2, 1), plate(-thick / 2, -1)]
    bm = bmesh.new()
    lay = bm.verts.layers.float_color.new("deep")
    R = [[bm.verts.new(B(x, y, z)) for x, y in ol] for z in (-thick / 2, 0, thick / 2)]
    for r in R:
        for v in r:
            v[lay] = (0.35, 0.35, 0.35, 1)
    for p, q in zip(R, R[1:]):
        for i in range(n):
            bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    parts.append(new_object("ribs", bm, V, 40))
    black = paint((0.014, 0.011, 0.010), 0.22)
    zf = thick / 2
    # Two f-holes.
    for s in (-1, 1):
        f = bend([(0.047, 0.298, 0), (0.038, 0.308, 0), (0.033, 0.297, 0), (0.041, 0.278, 0), (0.055, 0.245, 0), (0.066, 0.212, 0), (0.07, 0.193, 0), (0.062, 0.184, 0), (0.054, 0.193, 0)], 44)
        pts = [(s * x, y, zf + 0.0162 - 0.0022 * (x / 0.07)) for x, y, _ in f]
        parts.append(tube("f", pts, lambda t: 0.0011 + 0.0021 * math.sin(math.pi * t), black, 8))
        for e in (pts[0], pts[-1]):
            parts.append(ell((e[0], e[1], e[2]), (0.0045, 0.0045, 0.002), black, seg=16))
    # Neck, scroll and pegs; fingerboard, bridge, tailpiece, strings.
    M = wood((0.13, 0.042, 0.013), (0.25, 0.09, 0.03), rough=0.25)
    parts.append(tube("neck", [(0, 0.47, 0.03), (0, 0.50, 0.03), (0, 0.76, 0.024)], lambda t: 0.0165 - 0.002 * t, M, 16))
    parts.append(tube("heel", bend([(0, 0.462, 0.0), (0, 0.49, 0.008), (0, 0.53, 0.024)], 12), lambda t: 0.024 - 0.009 * t, M, 16))
    parts.append(box("peg", (-0.0145, 0.0145), (0.755, 0.855), (0.002, 0.034), M, 0.006))
    curl = [(0, 0.872 + math.cos(a) * r, 0.010 - math.sin(a) * r) for a, r in ((2 * math.pi * 1.5 * i / 44 - 0.4, 0.027 * (1 - i / 44) + 0.006) for i in range(45))]
    parts.append(tube("scroll", [(0, 0.84, 0.014)] + curl, lambda t: 0.0135 - 0.005 * t, M, 12))
    for s in (-1, 1):
        parts.append(ell((s * 0.0145, 0.872, 0.010), (0.005, 0.011, 0.011), M, seg=20))
        for y in (0.785, 0.825):
            yy = y + (0.018 if s > 0 else 0)
            parts.append(tube("pg", [(s * 0.01, yy, 0.02), (s * 0.034, yy, 0.02)], 0.0036, black, 10))
            parts.append(ell((s * 0.043, yy, 0.02), (0.0105, 0.0085, 0.004), black, seg=20))

    def board(u, v):
        y = 0.305 + u * 0.455
        w = 0.0205 - 0.0065 * u
        a = (v - 0.5) * 2
        return (a * w, y, 0.0615 - 0.0215 * u + 0.0045 * (1 - a * a))
    o = surface("fb", board, 24, 12, black, face=(0, 0, 1))
    md = o.modifiers.new("s", "SOLIDIFY")
    md.thickness = 0.008
    apply(o)
    parts.append(o)
    parts.append(box("bridge", (-0.029, 0.029), (0.243, 0.248), (zf + 0.013, zf + 0.048), wood(*BEECH), 0.002))
    def tail(u, v):
        y = 0.06 + u * 0.13
        w = 0.011 + 0.0125 * u
        a = (v - 0.5) * 2
        return (a * w, y, zf + 0.020 + 0.012 * u + 0.004 * (1 - a * a))
    o = surface("tp", tail, 12, 10, black, face=(0, 0, 1))
    md = o.modifiers.new("s", "SOLIDIFY")
    md.thickness = 0.005
    apply(o)
    parts.append(o)
    parts.append(tube("gut", [(0, 0.062, zf + 0.02), (0, 0.006, zf + 0.004)], 0.003, black, 6))
    steel = brass((0.62, 0.58, 0.52), (0.3, 0.27, 0.22), 0.25)
    for k in range(4):
        q = (k - 1.5) / 1.5
        parts.append(tube("string", [(q * 0.0165, 0.185, zf + 0.034), (q * 0.0195, 0.2455, zf + 0.0495 - abs(q) * 0.004), (q * 0.010, 0.762, 0.049)], 0.0011, steel, 5))
    parts.append(tube("pin", [(0, 0.004, 0), (0, -0.095, 0)], 0.004, steel, 10))
    o = join(parts)
    s = 1.35
    move(o, 0, 0.128, 0.03, rx=-7, s=s)
    out = [o]
    I = paint(IRON, 0.45)
    # The stand: two feet in front, one behind, and two padded arms.
    for a, b in (((0, 0.03, -0.06), (-0.16, 0.006, 0.11)), ((0, 0.03, -0.06), (0.16, 0.006, 0.11)), ((0, 0.03, -0.06), (0, 0.006, -0.19))):
        out.append(tube("leg", [a, b], 0.006, I, 10))
        out.append(ell(b, (0.011, 0.006, 0.011), black, seg=16))
    out.append(tube("mast", bend([(0, 0.03, -0.06), (0, 0.2, -0.085), (0, 0.44, -0.105)], 16), 0.0065, I, 10))
    for s_ in (-1, 1):
        out.append(tube("arm", bend([(0, 0.42, -0.105), (s_ * 0.09, 0.425, -0.11), (s_ * 0.138, 0.44, -0.06), (s_ * 0.142, 0.445, 0.02)], 24), 0.0055, I, 10))
        out.append(tube("rest", bend([(0, 0.09, -0.066), (s_ * 0.07, 0.09, -0.05), (s_ * 0.1, 0.098, 0.03), (s_ * 0.1, 0.125, 0.085)], 20), 0.0055, I, 10))
        out.append(tube("pad", [(s_ * 0.1, 0.100, 0.035), (s_ * 0.1, 0.122, 0.08)], 0.010, cloth((0.16, 0.03, 0.03)), 12))
    return out, 5600


def inside(x, y, poly):
    """Whether a place seen from the side is within a drawn outline."""
    hit = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            hit = not hit
    return hit


@stuff
def dapple(n):
    """Grey with paler rings, darker down the legs, and a cream mane."""
    d = n.ramp(n.cells(17), (0.25, 1.0), (0.62, 0.0))
    where = n.ramp(n.noise(4, 3), (0.42, 0.0), (0.58, 1.0))
    coat = n.mix(n.math("MULTIPLY", d, where), (0.33, 0.31, 0.30), (0.60, 0.57, 0.53))
    c = n.add("ShaderNodeVertexColor")
    c.layer_name = "deep"
    k = n.add("ShaderNodeSeparateColor")
    n.t.links.new(c.outputs[0], k.inputs[0])
    hair, leg, hoof = k.outputs
    coat = n.mix(leg, coat, (0.085, 0.075, 0.072))
    coat = n.mix(hair, coat, n.mix(n.noise((60, 60, 60), 3), (0.44, 0.34, 0.22), (0.72, 0.60, 0.43)))
    coat = n.mix(hoof, coat, (0.03, 0.024, 0.02))
    old = n.ramp(n.noise(26, 5), (0.63, 0.0), (0.68, 1.0))
    coat = n.mix(n.math("MULTIPLY", old, 0.45), coat, (0.30, 0.19, 0.10))
    return n.done(coat, n.ramp(n.noise(9), (0.3, 0.26), (0.7, 0.44)))


SEAT = 0.5  # how high the horse's back is


def horse():
    """An old rocking horse: dapple grey, a red saddle, and red bows to rock on.
    The horse is a rearing statue, leaned forward until it gallops."""
    o = scan("horse_statue_01", 1.0)
    me = o.data
    # Outlines as the statue is seen from its side: its head is at -x.
    mane = [(-0.024, 0.199), (-0.019, 0.187), (-0.004, 0.172), (0.0005, 0.150), (0.003, 0.132), (0.045, 0.135), (0.045, 0.235), (-0.05, 0.235), (-0.045, 0.2005), (-0.032, 0.1985)]
    tail = [(0.0615, 0.097), (0.0640, 0.085), (0.0625, 0.067), (0.0455, 0.0506), (0.040, 0.0398), (0.0195, 0.0298), (0.004, 0.0233), (0.003, 0.0), (0.1, 0.0), (0.1, 0.1)]
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1 or max(v.co.z for v in f.verts) < 0.0195 or (f.calc_center_median().z < 0.024 and f.normal.z > 0.75)], context="FACES")
    # Only the horse: what is left of the ground goes.
    lot, seen = [], set()
    for f in bm.faces:
        if f in seen:
            continue
        g, todo = [], [f]
        seen.add(f)
        while todo:
            q = todo.pop()
            g.append(q)
            for e in q.edges:
                for h in e.link_faces:
                    if h not in seen:
                        seen.add(h)
                        todo.append(h)
        lot.append(g)
    lot.sort(key=len)
    bmesh.ops.delete(bm, geom=[f for g in lot[:-1] for f in g], context="FACES")
    # Close where hooves and tail met the ground.
    open_ = {e for e in bm.edges if e.is_boundary}
    while open_:
        todo, ring = [open_.pop()], []
        while todo:
            e = todo.pop()
            ring.append(e)
            for v in e.verts:
                for h in v.link_edges:
                    if h in open_:
                        open_.discard(h)
                        todo.append(h)
        c = bm.verts.new(sum((v.co for e in ring for v in e.verts), Vector()) / (2 * len(ring)))
        for e in ring:
            a, b = e.link_loops[0].vert, e.link_loops[0].link_loop_next.vert
            bm.faces.new((b, a, c))
    lay = bm.verts.layers.float_color.new("deep")
    for v in bm.verts:
        x, z = v.co.x, v.co.z
        hair = inside(x, z, mane) or (inside(x, z, tail) and x > 0.010)
        fore = max(0, min(1, (-0.040 - x) / 0.022)) if z < 0.155 else 0
        hind = max(0, min(1, (0.062 - z) / 0.03)) if x < 0.045 else 0
        foot = (x < -0.07 and 0.118 < z < 0.1285) or (x < -0.060 and z < 0.108) or (z < 0.0265 and x < 0.012) or math.hypot(x + 0.0375, z - 0.1855) < 0.0021
        v[lay] = (float(hair), 0.0 if hair else max(fore, hind) * 0.75, float(foot and not hair), 1)
    # Leaned forward, and facing +x.
    bm.transform(Matrix.Rotation(math.radians(41), 4, "Y") @ Matrix.Scale(3.9, 4) @ Matrix.Rotation(math.radians(180), 4, "Z"))
    c = np.array([v.co for v in bm.verts])
    lo, hi = c.min(0), c.max(0)
    bm.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, 0.086 - lo[2])))
    bm.normal_update()
    bm.to_mesh(me)
    me.materials.clear()
    me.materials.append(dapple())
    for p in me.polygons:
        p.material_index = 0

    def over(cuts, up, mat, name):
        """A piece of leather cut to lie on him exactly. Each cut: a point and the way out."""
        b2 = bm.copy()
        for at, out_ in cuts:
            bmesh.ops.bisect_plane(b2, geom=b2.verts[:] + b2.edges[:] + b2.faces[:], plane_co=B(*at), plane_no=B(*out_), clear_outer=True)
        q = new_object(name, b2, mat, 50)
        md = q.modifiers.new("s", "SOLIDIFY")
        md.thickness, md.offset = up, 1
        apply(q)
        return q

    red = cloth((0.30, 0.022, 0.022), (0.42, 0.055, 0.04), rough=0.8)
    tan = paint((0.16, 0.058, 0.020), 0.34, spots=0.3)
    dark = paint((0.045, 0.018, 0.010), 0.36)
    gilt = brass()
    out = [o]
    U, D_, L_, R_ = (0, 1, 0), (0, -1, 0), (-1, 0, 0), (1, 0, 0)
    out.append(over([((-0.115, 0, 0), L_), ((0.075, 0, 0), R_), ((0, SEAT - 0.135, 0), D_)], 0.0045, red, "blanket"))
    out.append(over([((-0.115, 0, 0), L_), ((0.075, 0, 0), R_), ((0, SEAT - 0.135, 0), D_), ((0, SEAT - 0.127, 0), U)], 0.0058, gilt, "hem"))
    out.append(over([((-0.070, 0, 0), L_), ((0.040, 0, 0), R_), ((0, SEAT - 0.085, 0), D_)], 0.011, tan, "saddle"))
    out.append(over([((-0.022, 0, 0), L_), ((-0.002, 0, 0), R_), ((0, SEAT - 0.06, 0), U)], 0.0075, dark, "girth"))
    down = (0.30, -0.95, 0)
    for (x, y), w in (((0.337, 0.450), 0.006), ((0.316, 0.512), 0.005)):
        out.append(over([((x + down[0] * w, y + down[1] * w, 0), down), ((x - down[0] * w, y - down[1] * w, 0), (-down[0], -down[1], 0)), ((0.285, 0, 0), L_)], 0.0035, dark, "bridle"))
    bm.free()
    R = paint((0.30, 0.020, 0.018), 0.3)
    for s in (-1, 1):
        # The bow: part of a big wheel, curling up at each end.
        def bow(u, v, s=s):
            a = (u - 0.5) * 1.28
            r = 0.655
            x, y = math.sin(a) * r, r - math.cos(a) * r
            k = v * 2 * math.pi
            return (x - math.sin(a) * 0.02 * math.cos(k), y + 0.021 + math.cos(a) * 0.02 * math.cos(k), s * 0.115 + 0.0125 * math.copysign(abs(math.sin(k)) ** 0.5, math.sin(k)))
        out.append(surface("bow", bow, 64, 16, R))
        for e in (-1, 1):
            a = e * 0.64
            out.append(ell((math.sin(a) * 0.655, 0.655 - math.cos(a) * 0.655 + 0.021, s * 0.115), (0.021, 0.021, 0.014), R, seg=20))
    W = wood(*OAK, rough=0.35)
    for x in (-0.27, -0.14, 0.05, 0.25):
        y = 0.655 - math.sqrt(0.655**2 - x * x) + 0.047
        t = math.degrees(math.asin(x / 0.655))
        b = box("slat", (-0.03, 0.03), (-0.006, 0.006), (-0.135, 0.135), W, 0.002)
        out.append(move(b, x, y, 0, rz=t))
    # A turned post takes his weight.
    post = [(0.0001, 0.05), (0.030, 0.05), (0.030, 0.062), (0.016, 0.070), (0.013, 0.09), (0.019, 0.115), (0.022, 0.15), (0.016, 0.20), (0.012, 0.235), (0.018, 0.25), (0.018, 0.258), (0.012, 0.266), (0.013, 0.36), (0.0001, 0.36)]
    out.append(lathe("post", post, R, at=(0.05, 0, 0), seg=24))
    return out, 5200


MAKE = {
    "chair": (chair, 1), "lamp": (lamp, 1), "teapot": (teapot, 2), "umbrellas": (umbrellas, 1), "plant": (plant, 1), "teddy": (teddy, 1), "stool": (stool, 1), "bin": (bin_, 1),
    "clock": (clock, 1), "books": (books, 1), "duck": (duck, 1), "cushion": (cushion, 1), "vase": (vase, 1), "boots": (boots, 1), "pumpkin": (pumpkin, 1), "cello": (cello, 2),
    "hatstand": (hatstand, 1), "globe": (globe, 1), "can": (can, 1), "dummy": (dummy, 1), "horse": (horse, 1), "gramophone": (gramophone, 1), "wool": (wool, 1), "broom": (broom, 1),
}
"""Each: how it is made, and how many squares wide its skin is on the sheet."""


# ------------------------------------------------------------------ baking down


def cycles(samples):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "METAL"
    p.get_devices()
    for d in p.devices:
        d.use = d.type == "METAL"
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = False


def show(m, what):
    """Lets a material shine with one of its own numbers, so that it can be read."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    if what == "normal":
        nt.links.new(b.outputs[0], out.inputs[0])
        return
    e = nt.nodes.get("read") or nt.nodes.new("ShaderNodeEmission")
    e.name = "read"

    def wire(src, dst):
        if src.links:
            nt.links.new(src.links[0].from_socket, dst)
        else:
            for l in list(dst.links):
                nt.links.remove(l)
            dst.default_value = src.default_value

    if what == "color":
        wire(b.inputs["Base Color"], e.inputs[0])
    else:
        c = nt.nodes.get("read2") or nt.nodes.new("ShaderNodeCombineColor")
        c.name = "read2"
        c.inputs[0].default_value = 1
        wire(b.inputs["Roughness"], c.inputs[1])
        wire(b.inputs["Metallic"], c.inputs[2])
        nt.links.new(c.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], out.inputs[0])


def tufts(o, seed=3):
    """Fur that stands off an old bear, so that his edge is never a hard line."""
    me = o.data
    me.calc_loop_triangles()
    r = random.Random(seed)
    uv = me.uv_layers[0].data
    t = [(t, t.area) for t in me.loop_triangles if me.polygons[t.polygon_index].material_index == 0 and me.attributes["fur"].data[t.polygon_index].value]
    lot = r.choices([a for a, _ in t], [b for _, b in t], k=1500)
    V, N, U = [], [], []
    for q in lot:
        a, b = sorted((r.random(), r.random()))
        w = (a, b - a, 1 - b)
        p = sum((me.vertices[v].co * k for v, k in zip(q.vertices, w)), Vector())
        n = sum((me.vertices[v].normal * k for v, k in zip(q.vertices, w)), Vector()).normalized()
        u = sum((Vector(uv[l].uv) * k for l, k in zip(q.loops, w)), Vector((0, 0)))
        d = (n + Vector((r.gauss(0, 0.5), r.gauss(0, 0.5), r.gauss(0, 0.5) - 0.35))).normalized()
        s = d.cross(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))).normalized()
        L = r.uniform(0.004, 0.0085)
        V += [p - s * 0.0012 - n * 0.001, p + s * 0.0012 - n * 0.001, p + d * L]
        N += [n] * 3
        U += [u, u + Vector((0.002, 0)), u + Vector((0, 0.002))]
        # Once for each side: neither may turn its light away.
        V += [V[-3], V[-1], V[-2]]
        N += [n] * 3
        U += [U[-3], U[-1], U[-2]]
    m2 = bpy.data.meshes.new("tufts")
    m2.from_pydata(V, [], [(i, i + 1, i + 2) for i in range(0, len(V), 3)])
    l = m2.uv_layers.new(name="UVMap")
    for i, q in enumerate(U):
        l.data[i].uv = q
    for p in m2.polygons:
        p.use_smooth = True
    m2.normals_split_custom_set(N)
    m2.materials.append(me.materials[0])
    f = bpy.data.objects.new("tufts", m2)
    bpy.context.scene.collection.objects.link(f)
    return f


UNDER = set()


def under(ao, far=8):
    """Where one part goes into another the dots are black, and packing smears
    that out in blocks. The shade beside it goes on for a few dots instead. Only
    for what is all in the open (UNDER): it lights up what really is hidden."""
    ao = ao.copy()
    seen = ao > 0.12
    for _ in range(far):
        total, count = np.zeros_like(ao), np.zeros_like(ao)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            total += np.roll(ao * seen, (dy, dx), (0, 1))
            count += np.roll(seen, (dy, dx), (0, 1))
        new = ~seen & (count > 0)
        ao[new] = total[new] / count[new]
        seen |= new
    return ao


def make(kind):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    random.seed(1)
    parts, want, *own = MAKE[kind][0]()
    for o in parts:
        o.data["fur"] = 1 if o.name.startswith("fur") else 0
        a = o.data.attributes.new("fur", "BOOLEAN", "FACE")
        a.data.foreach_set("value", [o.name.startswith("fur")] * len(o.data.polygons))
        md = o.modifiers.new("t", "TRIANGULATE")
        apply(o)
    high = join(parts) if len(parts) > 1 else parts[0]
    lo = min(v.co.z for v in high.data.vertices)
    high.data.transform(Matrix.Translation((0, 0, -lo)))
    n0 = len(high.data.polygons)
    if own:
        low = join(own[0])
        low.data.transform(Matrix.Translation((0, 0, -lo)))
        low.modifiers.new("t", "TRIANGULATE")
        apply(low)
    else:
        low = high.copy()
        low.data = high.data.copy()
        bpy.context.scene.collection.objects.link(low)
    bm = bmesh.new()
    bm.from_mesh(low.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    bm.to_mesh(low.data)
    bm.free()
    n1 = len(low.data.polygons)
    if want < n1:
        md = low.modifiers.new("d", "DECIMATE")
        md.ratio = want / n1
        apply(low)
    for p in low.data.polygons:
        p.use_smooth = True
    low.data.set_sharp_from_angle(angle=math.radians(50))
    while low.data.uv_layers:
        low.data.uv_layers.remove(low.data.uv_layers[0])
    low.data.uv_layers.new(name="UVMap")
    low.data.materials.clear()
    plain = bpy.data.materials.new("kinds")
    plain.use_nodes = True
    low.data.materials.append(plain)
    for p in low.data.polygons:
        p.material_index = 0
    bpy.ops.object.select_all(action="DESELECT")
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(64), island_margin=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="ANY", scale=True, margin_method="FRACTION", margin=0.006, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    size = max(high.dimensions)
    s = bpy.context.scene
    b = s.render.bake
    b.margin = 12
    b.margin_type = "EXTEND"
    b.use_selected_to_active = True
    b.cage_extrusion = min(0.012, size * 0.012)
    b.max_ray_distance = min(0.03, size * 0.03)
    nt = plain.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = tex
    maps = {}
    for what, how, samples in (("color", "EMIT", 16), ("arm", "EMIT", 16), ("normal", "NORMAL", 16)):
        im = bpy.data.images.new(what, PX, PX, float_buffer=True, alpha=True)
        im.colorspace_settings.name = "Non-Color"
        im.generated_color = (0, 0, 0, 0)
        tex.image = im
        for m in high.data.materials:
            show(m, what)
        s.cycles.samples = samples
        bpy.ops.object.select_all(action="DESELECT")
        high.select_set(True)
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        bpy.ops.object.bake(type=how, use_clear=True, use_selected_to_active=True, cage_extrusion=b.cage_extrusion, max_ray_distance=b.max_ray_distance, normal_space="TANGENT", margin=12)
        a = np.empty(PX * PX * 4, np.float32)
        im.pixels.foreach_get(a)
        maps[what] = a.reshape(PX, PX, 4)[:, :, :3].copy()
    # How much of the room each dimple can see, standing on something.
    high.hide_render = True
    ground = bpy.data.objects.new("g", bpy.data.meshes.new("g"))
    ground.data.from_pydata([(-3, -3, -0.001), (3, -3, -0.001), (3, 3, -0.001), (-3, 3, -0.001)], [], [(0, 1, 2, 3)])
    s.collection.objects.link(ground)
    if not s.world:
        s.world = bpy.data.worlds.new("w")
    s.world.light_settings.distance = 0.25
    im = bpy.data.images.new("ao", PX, PX, float_buffer=True, alpha=True)
    im.colorspace_settings.name = "Non-Color"
    tex.image = im
    s.cycles.samples = 96
    bpy.ops.object.select_all(action="DESELECT")
    low.select_set(True)
    bpy.ops.object.bake(type="AO", use_clear=True, use_selected_to_active=False, margin=12)
    a = np.empty(PX * PX * 4, np.float32)
    im.pixels.foreach_get(a)
    ao = a.reshape(PX, PX, 4)[:, :, 0]
    maps["arm"][:, :, 0] = under(ao) if kind in UNDER else ao
    if kind == "teddy":
        low = join([low, tufts(low)])
    for a in list(low.data.attributes):
        if a.name in ("fur", "deep"):
            low.data.attributes.remove(a)
    if kind == "plant":  # a leaf has two sides
        bm = bmesh.new()
        bm.from_mesh(low.data)
        sheets = [f for f in bm.faces if f[bm.faces.layers.bool["leaf"]]]
        g = bmesh.ops.duplicate(bm, geom=sheets)
        bmesh.ops.reverse_faces(bm, faces=[f for f in g["geom"] if isinstance(f, bmesh.types.BMFace)])
        bm.to_mesh(low.data)
        bm.free()
    for a in list(low.data.attributes):
        if a.name == "leaf":
            low.data.attributes.remove(a)
    low.data.name = low.name = kind
    os.makedirs(HERE, exist_ok=True)
    bpy.data.libraries.write(os.path.join(HERE, kind + ".blend"), {low.data})
    np.savez_compressed(os.path.join(HERE, kind + ".npz"), **{k: v.astype(np.float16) for k, v in maps.items()})
    d = low.dimensions
    say(kind, f"{n0} -> {len(low.data.polygons)}", f"{d.x:.3f} wide {d.z:.3f} tall {d.y:.3f} deep")


# ------------------------------------------------------------------ one sheet

CELL = 512
COLS, ROWS = 8, 4


def places():
    """Where each skin goes, the big ones first."""
    free = {(x, y) for y in range(ROWS) for x in range(COLS)}
    at = {}
    for k in sorted(MAKE, key=lambda k: -MAKE[k][1]):
        n = MAKE[k][1]
        x, y = min((p for p in free if all((p[0] + i, p[1] + j) in free for i in range(n) for j in range(n))), key=lambda p: (p[1], p[0]))
        free -= {(x + i, y + j) for i in range(n) for j in range(n)}
        at[k] = (x, y, n)
    return at


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def save(a, name):
    h, w = a.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=False)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.dstack([a, np.ones((h, w), np.float32)]).astype(np.float32).ravel())
    im.filepath_raw = os.path.join(WORK, "tex", name + ".png")
    im.file_format = "PNG"
    im.save()


def measure(me):
    """A few boxes one on top of the other, as lib/tattletale/inside has them."""
    me.calc_loop_triangles()
    c = np.array([v.co for v in me.vertices])
    p = np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1)
    t = np.array([t.vertices for t in me.loop_triangles])
    tall = p[:, 1].max()
    N = 12
    pts = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        for s in np.linspace(0, 1, 9):
            pts.append(p[t[:, a]] * (1 - s) + p[t[:, b]] * s)
    q = np.concatenate(pts)
    k = np.clip((q[:, 1] / tall * N).astype(int), 0, N - 1)
    out = []
    for i in range(N):
        g = q[k == i]
        if not len(g):
            g = q[k == max(0, i - 1)]
        s = [tall * i / N, tall * (i + 1) / N, g[:, 0].min(), g[:, 0].max(), g[:, 2].min(), g[:, 2].max()]
        last = out[-1] if out else None
        if last and all(abs(last[j] - s[j]) < 0.025 + tall * 0.03 for j in range(2, 6)):
            last[1] = s[1]
            for j in (2, 4):
                last[j] = min(last[j], s[j])
            for j in (3, 5):
                last[j] = max(last[j], s[j])
        else:
            out.append(s)
    return [[round(float(v), 3) + 0.0 for v in s] for s in out]


def load(kind):
    with bpy.data.libraries.load(os.path.join(HERE, kind + ".blend")) as (src, dst):
        dst.meshes = [kind]
    return dst.meshes[0]


def sheet():
    at = places()
    H, W = ROWS * CELL, COLS * CELL
    S = {"color": np.zeros((H, W, 3), np.float32) + 0.2, "normal": np.zeros((H, W, 3), np.float32) + (0.5, 0.5, 1), "arm": np.zeros((H, W, 3), np.float32) + (1, 0.7, 0)}
    bodies = {}
    objs = []
    for kind, (x, y, n) in at.items():
        d = np.load(os.path.join(HERE, kind + ".npz"), allow_pickle=False)
        for k, big in S.items():
            a = d[k].astype(np.float32)
            f = PX // (CELL * n)
            if f > 1:
                a = a.reshape(CELL * n, f, CELL * n, f, 3).mean((1, 3))
            # Rows count up from the bottom here.
            y1 = H - y * CELL
            big[y1 - n * CELL : y1, x * CELL : (x + n) * CELL] = a
        me = load(kind)
        for l in me.uv_layers[0].data:
            u, v = l.uv
            l.uv = ((x + u * n) / COLS, 1 - (y + (1 - v) * n) / ROWS)
        o = bpy.data.objects.new(kind, me)
        bpy.context.scene.collection.objects.link(o)
        me.materials.clear()
        m = bpy.data.materials.get("x kinds") or bpy.data.materials.new("x kinds")
        me.materials.append(m)
        objs.append(o)
        bodies[kind] = measure(me)
    nrm = S["normal"] * 2 - 1
    nrm /= np.maximum(1e-4, np.linalg.norm(nrm, axis=2, keepdims=True))
    save(srgb(S["color"]), "kinds_color")
    save(nrm * 0.5 + 0.5, "kinds_normal")
    save(S["arm"], "kinds_orm")
    json.dump({k: bodies[k] for k in MAKE}, open(os.path.join(OUT, "bodies.json"), "w"))
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "kinds.glb"), use_selection=True, export_format="GLB", export_normals=True, export_tangents=False, export_texcoords=True, export_vertex_color="NONE", export_yup=True, export_animations=False)
    say("sheet", sum(len(o.data.polygons) for o in objs), "triangles")


def dressed(k):
    """One of them in its own colours, as it came out."""
    me = load(k)
    d = np.load(os.path.join(HERE, k + ".npz"), allow_pickle=False)
    m = bpy.data.materials.new(k)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    ims = {}
    for w in ("color", "arm", "normal"):
        im = bpy.data.images.new(k + w, PX, PX, float_buffer=True)
        im.colorspace_settings.name = "Non-Color"
        im.pixels.foreach_set(np.dstack([d[w].astype(np.float32), np.ones((PX, PX), np.float32)]).ravel())
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = im
        ims[w] = t
    nt.links.new(ims["color"].outputs[0], b.inputs["Base Color"])
    sp = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(ims["arm"].outputs[0], sp.inputs[0])
    nt.links.new(sp.outputs[1], b.inputs["Roughness"])
    nt.links.new(sp.outputs[2], b.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(ims["normal"].outputs[0], nm.inputs[1])
    nt.links.new(nm.outputs[0], b.inputs["Normal"])
    me.materials.clear()
    me.materials.append(m)
    o = bpy.data.objects.new(k, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def look(kinds):
    """All of them in a row under a soft light, as they came out."""
    s = bpy.context.scene
    cols = min(6, len(kinds))
    rows = math.ceil(len(kinds) / cols)
    for i, k in enumerate(kinds):
        o = dressed(k)
        size = max(o.dimensions) or 1
        k_ = 0.8 / size
        o.scale = (k_,) * 3
        o.rotation_euler = (0, 0, math.radians(-25))
        x, y = i % cols, i // cols
        o.location = (x, 0, (rows - 1 - y) * 1.05)
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, 0, (rows - 1 - y) * 1.05))
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.55, 0.7, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.5
    l = bpy.data.lights.new("k", "AREA")
    l.energy = 420
    l.size = 2
    l.color = (1, 0.85, 0.65)
    o = bpy.data.objects.new("k", l)
    o.location = (cols / 2 + 2.5, -5, rows + 2)
    o.rotation_euler = (Vector((cols / 2, 0, rows / 2)) - o.location).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(o)
    c = bpy.data.cameras.new("c")
    c.type = "ORTHO"
    c.sensor_fit = "HORIZONTAL"
    c.ortho_scale = cols
    o = bpy.data.objects.new("c", c)
    o.location = ((cols - 1) / 2, -8, (rows - 1) * 1.05 / 2 + 0.42 + 2.2)
    o.rotation_euler = (math.radians(90 - 15.4), 0, 0)
    s.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x = 1500
    s.render.resolution_y = round(1500 * rows * 1.03 / cols)
    cycles(64)
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.render.filepath = os.path.join(WORK, "prev", "kinds.png")
    bpy.ops.render.render(write_still=True)
    say("looked")


def icons(kinds):
    """Each on nothing at all, in lamplight, for the row along the bottom."""
    s = bpy.context.scene
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.72, 0.74, 0.9, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    c = bpy.data.cameras.new("c")
    c.type = "ORTHO"
    cam = bpy.data.objects.new("c", c)
    cam.rotation_euler = (math.radians(74), 0, 0)
    s.collection.objects.link(cam)
    s.camera = cam
    for at, watts, size, color in (((-2, -3, 3.4), 210, 1.6, (1, 0.82, 0.6)), ((2.6, 1.5, 2.2), 90, 0.8, (0.62, 0.74, 1))):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.size, l.color = watts, size, color
        o = bpy.data.objects.new("l", l)
        o.location = at
        o.rotation_euler = (Vector((0, 0, 0.5)) - o.location).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
    s.render.resolution_x = s.render.resolution_y = 384
    s.render.film_transparent = True
    s.render.image_settings.color_mode = "RGBA"
    cycles(96)
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = 0.35
    for k in kinds:
        o = dressed(k)
        o.scale = (1 / max(o.dimensions),) * 3
        o.rotation_euler = (0, 0, math.radians(-26))
        bpy.context.view_layer.update()
        R = cam.matrix_world.to_3x3()
        pts = [R.transposed() @ (o.matrix_world @ v.co) for v in o.data.vertices]
        lo = [min(p[i] for p in pts) for i in range(3)]
        hi = [max(p[i] for p in pts) for i in range(3)]
        c.ortho_scale = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.04
        cam.location = R @ Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] + 3))
        s.render.filepath = os.path.join(OUT, "icons", k + ".png")
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(o)
    say("pictures of", len(kinds))


def run(args):
    names = args[1:] or list(MAKE)
    if args[0] == "make":
        cycles(16)
        for k in names:
            make(k)
    elif args[0] == "sheet":
        sheet()
    elif args[0] == "icons":
        icons(names)
    else:
        look(names)


if __name__ == "__main__":
    run(sys.argv[sys.argv.index("--") + 1 :])
