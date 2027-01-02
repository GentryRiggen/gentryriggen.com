"""Works out the room's light with Cycles and writes what the game needs.

WORK/out/room.glb      everything that stays put: uv, a second uv for the lightmap,
                       or a colour per vertex that is its light
WORK/out/light.rgba    the lightmap (colour without the fire; the fire in alpha)
WORK/out/probes.bin    light in the air, on a grid, for the loose things
WORK/out/env.hdr       the room seen from its middle, for reflections
WORK/out/room.json     sizes and ranges for all of the above

Of a room.py it needs LM, VTX, MOVE, GLOW, PARTS, EMIT and CAMERAS. It may have GRID,
ENV (where the reflections are taken, and the walls they bend to), FAIRIES, FAIRY,
FIRES (which glows burn), SHEER (glows that throw no shadow), SKY (how much
light the world gives), PLAIN (a plain dull material), and QUALITY (over Q).
"""

import json
import math
import os
import struct

import bmesh
import bpy
import numpy as np
from mathutils import Vector

import room
from kit import B, MATS, WORK, bake_transform, join

OUT = os.path.join(WORK, "out")
os.makedirs(OUT, exist_ok=True)

Q = {
    "draft": dict(size=1024, lm=48, vtx=64, probe=128, env=64),
    "mid": dict(size=2048, lm=160, vtx=256, probe=512, env=128),
    "final": dict(size=2048, lm=900, vtx=1024, probe=2048, env=512),
}
for _k, _v in getattr(room, "QUALITY", {}).items():
    Q[_k] |= _v
RANGE = 8.0  # the brightest irradiance the lightmap holds
FIRE = 8.0
# Fine enough that a teapot on one shelf isn't lit by the next. What can be a
# player is lit by this alone, so it has to be right everywhere, the hall too.
GRID = getattr(room, "GRID", dict(lo=(-2.9, 0.08, 0.13), hi=(5.9, 2.6, 4.9), n=(36, 12, 24)))
ENV = getattr(room, "ENV", dict(at=(3.1, 1.25, 2.55), lo=(0, 0, 0), hi=(6, 2.7, 5)))
FIRES = getattr(room, "FIRES", ("ember",))
SHEER = getattr(room, "SHEER", ("fringe", "night", "fairy", "globe"))
SKY = getattr(room, "SKY", 0.25)


def pack(x, top):
    """Light as a cube root, so the dark end keeps its steps; the shader cubes it."""
    x = np.maximum(x, 0) / top
    x = np.where(x > 0.7, 0.7 + 0.3 * np.tanh((x - 0.7) / 0.3), x)
    return np.cbrt(np.clip(x, 0, 1)).astype(np.float32)


def group(which, only=None):
    """Turns on the fire or everything else, or of that only the lights called so."""
    for o in bpy.data.objects:
        if o.type == "LIGHT":
            o.hide_render = o["group"] != which or (only is not None and not o.name.startswith(only))
    f = which == "fire"
    for m, v in room.EMIT.items():
        on = (m in FIRES) == f and not (only and m == "fairy")
        MATS[m].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v if on else 0
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0 if f else SKY


def everything_on():
    for o in bpy.data.objects:
        if o.type == "LIGHT":
            o.hide_render = False
    for m, v in room.EMIT.items():
        MATS[m].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = SKY


def select(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def unwrap(objs, size):
    """A second uv for the lightmap: every surface at its true size times its weight."""
    for o in objs:
        uv = o.data.uv_layers.new(name="Light")
        o.data.uv_layers.active = uv
    select(objs)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, scale_to_bounds=False, correct_aspect=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in objs:
        w = o.get("w", 1.0)
        d = o.data.uv_layers["Light"].data
        a = np.empty(len(d) * 2, np.float32)
        d.foreach_get("uv", a)
        d.foreach_set("uv", a * w)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="AXIS_ALIGNED", scale=True, margin_method="FRACTION", margin=2.5 / size, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers["UVMap"]
        o.data.uv_layers["UVMap"].active_render = True


def denoise(a):
    """Open Image Denoise through the compositor."""
    h, w = a.shape[:2]
    s = bpy.data.scenes.new("dn")
    src = bpy.data.images.new("dn_src", w, h, float_buffer=True, alpha=True)
    src.colorspace_settings.name = "Non-Color"
    src.pixels.foreach_set(np.dstack([a, np.ones((h, w), np.float32)]).astype(np.float32).ravel())
    src.update()
    path = os.path.join(WORK, "dn")
    src.filepath_raw = path + "_in.exr"
    src.file_format = "OPEN_EXR"
    src.save()
    ng = bpy.data.node_groups.new("dn", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    i = ng.nodes.new("CompositorNodeImage")
    i.image = bpy.data.images.load(path + "_in.exr")
    i.image.colorspace_settings.name = "Non-Color"
    d = ng.nodes.new("CompositorNodeDenoise")
    g = ng.nodes.new("NodeGroupOutput")
    ng.links.new(i.outputs[0], d.inputs[0])
    ng.links.new(d.outputs[0], g.inputs[0])
    s.compositing_node_group = ng
    s.render.use_compositing = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 100
    s.view_settings.view_transform = "Raw"
    s.render.image_settings.file_format = "OPEN_EXR"
    s.render.image_settings.color_depth = "32"
    s.render.filepath = path + "_out.exr"
    c = bpy.data.objects.new("dnc", bpy.data.cameras.new("dnc"))
    s.collection.objects.link(c)
    s.camera = c
    bpy.ops.render.render(write_still=True, scene=s.name)
    r = bpy.data.images.load(path + "_out.exr")
    r.colorspace_settings.name = "Non-Color"
    o = np.empty(w * h * r.channels, np.float32)
    r.pixels.foreach_get(o)
    bpy.data.scenes.remove(s)
    return o.reshape(h, w, r.channels)[:, :, :3]


def dilate(a, mask, n):
    """Spreads the edge of each island outward so filtering never finds black."""
    a = a.copy()
    mask = mask.copy()
    for _ in range(n):
        acc = np.zeros_like(a)
        cnt = np.zeros(mask.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            m = np.roll(mask, (dy, dx), (0, 1))
            acc += np.roll(a, (dy, dx), (0, 1)) * m[..., None]
            cnt += m
        new = (~mask) & (cnt > 0)
        a[new] = acc[new] / cnt[new][:, None]
        mask |= new
    return a


def bake_opts(target, samples):
    s = bpy.context.scene
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    s.cycles.bake_type = "DIFFUSE"
    b = s.render.bake
    b.use_pass_direct = True
    b.use_pass_indirect = True
    b.use_pass_color = False
    b.margin = 0
    b.target = target


def bake_image(o, size, samples, say):
    im = bpy.data.images.new("lm", size, size, float_buffer=True, alpha=True)
    im.generated_color = (0, 0, 0, 0)
    im.colorspace_settings.name = "Non-Color"
    for m in o.data.materials:
        nt = m.node_tree
        n = nt.nodes.get("LM") or nt.nodes.new("ShaderNodeTexImage")
        n.name = "LM"
        n.image = im
        nt.nodes.active = n
    o.data.uv_layers.active = o.data.uv_layers["Light"]
    o.data.uv_layers["UVMap"].active_render = True
    select([o])
    out = {}
    for g in ("room", "fire"):
        group(g)
        bake_opts("IMAGE_TEXTURES", samples)
        bpy.ops.object.bake(type="DIFFUSE", use_clear=True, uv_layer="Light")
        a = np.empty(size * size * 4, np.float32)
        im.pixels.foreach_get(a)
        out[g] = a.reshape(size, size, 4)
        say("lightmap", g, "max", float(out[g][..., :3].max()), "cover", float((out[g][..., 3] > 0).mean()))
    for m in o.data.materials:
        m.node_tree.nodes.remove(m.node_tree.nodes["LM"])
    return out


def bake_vertices(o, samples, say, tag, groups=("room", "fire"), only=None, direct=True, indirect=True):
    n = len(o.data.vertices)
    out = {}
    select([o])
    for g in groups:
        group(g, only)
        c = o.data.color_attributes.new("bk", "FLOAT_COLOR", "POINT")
        o.data.color_attributes.active_color = c
        bake_opts("VERTEX_COLORS", samples)
        bpy.context.scene.render.bake.use_pass_direct = direct
        bpy.context.scene.render.bake.use_pass_indirect = indirect
        bpy.ops.object.bake(type="DIFFUSE", use_clear=True)
        a = np.empty(n * 4, np.float32)
        o.data.color_attributes["bk"].data.foreach_get("color", a)
        out[g] = a.reshape(n, 4)[:, :3] * math.pi
        o.data.color_attributes.remove(o.data.color_attributes["bk"])
        say(tag, g, n, "max", float(out[g].max()), "mean", float(out[g].mean()))
    return out


LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)


def probes(samples, say):
    """Six tiny faces at every point of a grid, baked as one mesh."""
    lo, hi, n = GRID["lo"], GRID["hi"], GRID["n"]
    dirs = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
    V, F, P = [], [], []
    e = 0.008
    for k in range(n[2]):
        for j in range(n[1]):
            for i in range(n[0]):
                p = [lo[a] + (hi[a] - lo[a]) * (i, j, k)[a] / (n[a] - 1) for a in range(3)]
                P.append(p)
                for d in dirs:
                    c = Vector(p) + Vector(d) * e
                    u = Vector((d[1], d[2], d[0]))
                    w = Vector(d).cross(u)
                    b = len(V)
                    for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                        V.append(B(*(c + (u * s + w * t) * e * 0.9)))
                    F.append((b, b + 1, b + 2, b + 3))
    me = bpy.data.meshes.new("probes")
    me.from_pydata(V, [], F)
    me.materials.append(MATS[getattr(room, "PLAIN", "plaster")].copy())
    for l in list(me.materials[0].node_tree.links):
        if l.to_socket.name == "Normal":
            me.materials[0].node_tree.links.remove(l)
    me.uv_layers.new(name="UVMap")
    me.update()
    o = bpy.data.objects.new("probes", me)
    bpy.context.scene.collection.objects.link(o)
    o.visible_diffuse = o.visible_glossy = o.visible_shadow = o.visible_transmission = False
    # Make sure every face looks outward.
    for f in me.polygons:
        pi, di = divmod(f.index, 6)
        if f.normal.dot(B(*dirs[di])) < 0:
            f.flip()
    me.update()
    # What comes straight from a lamp the game works out for itself, exactly, with
    # its shadows; the grid has what comes off walls and floor, and the night sky.
    whole = bake_vertices(o, samples // 2, say, "whole")
    r = bake_vertices(o, samples, say, "probes", direct=False)
    r["room"] += bake_vertices(o, samples, say, "sky", groups=("room",), only="sky", indirect=False)["room"]
    bpy.data.objects.remove(o)
    dg = bpy.context.evaluated_depsgraph_get()
    N = len(P)
    res = {}
    # A probe inside the furniture sees nothing: borrow from its neighbours.
    r["whole"] = whole["room"] + whole["fire"] * 0.55
    amb = {g: r[g].reshape(N, 6, 4, 3).mean(2) for g in r}
    blocked = np.zeros(N, bool)
    sc = bpy.context.scene
    for idx, p in enumerate(P):
        back = 0
        for d in dirs:
            hit, loc, nor, *_ = sc.ray_cast(dg, B(*p), B(*d))
            if hit and nor.dot(B(*d)) > 0:
                back += 1
        blocked[idx] = back >= 3
    say("probes inside things", int(blocked.sum()), "of", N)
    nx, ny, nz = n
    for g, a in amb.items():
        a = a.reshape(nz, ny, nx, 18).copy()
        ok = ~blocked.reshape(nz, ny, nx)
        for _ in range(6):
            if ok.all():
                break
            acc = np.zeros_like(a)
            cnt = np.zeros(ok.shape, np.float32)
            for ax in range(3):
                for s in (1, -1):
                    m = np.roll(ok, s, ax)
                    sl = [slice(None)] * 3
                    sl[ax] = 0 if s == 1 else -1
                    m[tuple(sl)] = False
                    acc += np.roll(a, s, ax) * m[..., None]
                    cnt += m
            new = (~ok) & (cnt > 0)
            a[new] = acc[new] / cnt[new][:, None]
            ok |= new
        res[g] = a.reshape(N, 6, 3)
    # Five volumes, each (mean, x, y, z): red, green, blue and fire without what
    # comes straight from a lamp; then how light it is there, all told.
    def l1(c):
        return np.stack([c.mean(1), (c[:, 0] - c[:, 1]) / 2, (c[:, 2] - c[:, 3]) / 2, (c[:, 4] - c[:, 5]) / 2], 1)
    vols = [l1(res["room"][:, :, k]) for k in range(3)] + [l1(res["fire"] @ LUM), l1(res["whole"] @ LUM)]
    np.concatenate([v.astype(np.float16).ravel() for v in vols]).tofile(os.path.join(OUT, "probes.bin"))


def environment(samples, say):
    s = bpy.context.scene
    c = bpy.data.cameras.new("env")
    c.type = "PANO"
    c.panorama_type = "EQUIRECTANGULAR"
    c.clip_start = 0.02
    o = bpy.data.objects.new("env", c)
    o.location = B(*ENV["at"])
    o.rotation_euler = (math.radians(90), 0, math.radians(-90))
    s.collection.objects.link(o)
    s.camera = o
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = 1024, 512
    s.render.image_settings.file_format = "HDR"
    s.render.filepath = os.path.join(OUT, "env.hdr")
    everything_on()
    bpy.ops.render.render(write_still=True)
    say("environment")


def take_apart(o, prefix):
    """One object for each part that can be hidden, called prefix__part."""
    out = []
    for i, p in enumerate(room.PARTS):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        a = bm.faces.layers.int["part"]
        dead = [f for f in bm.faces if f[a] != i]
        if len(dead) < len(bm.faces):
            bmesh.ops.delete(bm, geom=dead, context="FACES")
            n = o.copy()
            n.data = o.data.copy()
            bm.to_mesh(n.data)
            n.data.attributes.remove(n.data.attributes["part"])
            n.name = f"{prefix}__{p}"
            n.hide_render = False
            bpy.context.scene.collection.objects.link(n)
            out.append(n)
        bm.free()
    return out


def export(objs, name):
    # Only the names of the materials travel; the game has its own.
    for o in objs:
        for i, m in enumerate(o.data.materials):
            tag = ("v " if "Color" in o.data.color_attributes else "x ") + m.name
            plain = bpy.data.materials.get(tag)
            if not plain:
                plain = bpy.data.materials.new(tag)
                plain.use_nodes = True
                if tag[0] == "v":  # a colour is only written if the material uses it
                    nt = plain.node_tree
                    c = nt.nodes.new("ShaderNodeVertexColor")
                    c.layer_name = "Color"
                    p = nt.nodes["Principled BSDF"]
                    nt.links.new(c.outputs[0], p.inputs["Base Color"])
                    nt.links.new(c.outputs[1], p.inputs["Alpha"])
            o.data.materials[i] = plain
    select(objs)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, name),
        use_selection=True,
        export_format="GLB",
        export_materials="EXPORT",
        export_normals=True,
        export_tangents=False,
        export_texcoords=True,
        export_all_vertex_colors=False,
        export_vertex_color="MATERIAL",
        export_yup=True,
        export_apply=False,
        export_extras=True,
        export_animations=False,
    )


def describe(q):
    json.dump(dict(size=q["size"], range=RANGE, fire=FIRE, grid=GRID, env=ENV, strings=[[*(round(c, 4) for c in f["a"]), round(f["b"][0], 4), f["n"]] for f in getattr(room, "FAIRIES", [])], fairy=getattr(room, "FAIRY", 0), cameras={k: dict(at=c[0], to=c[1], fov=c[2]) for k, c in room.CAMERAS.items()}), open(os.path.join(OUT, "room.json"), "w"), indent=1)


def run(quality, say, part=None):
    q = Q[quality]
    s = bpy.context.scene
    from __main__ import cycles

    cycles(64)
    for o in room.MOVE:
        o.hide_render = True
    # Hidden originals would only slow everything down.
    for o in list(bpy.data.objects):
        if o.hide_viewport and o.type == "MESH":
            bpy.data.objects.remove(o)
    unwrap(room.LM, q["size"])
    say("unwrapped", len(room.LM))
    big = join(room.LM)
    big.name = "lit_by_map"
    for o in room.VTX:
        while len(o.data.uv_layers) > 1:
            o.data.uv_layers.remove(o.data.uv_layers[-1])
    small = join(room.VTX)
    small.name = "lit_by_vertex"
    for o in room.GLOW:
        o.visible_shadow = o.name.split(".")[0] not in SHEER
    say("joined")
    probes(q["probe"], say)
    if part == "probes":
        describe(q)
        return
    v = bake_vertices(small, q["vtx"], say, "vertices")
    lm = bake_image(big, q["size"], q["lm"], say)

    mask = lm["room"][..., 3] > 0
    col = denoise(np.maximum(0, lm["room"][..., :3]) * math.pi)
    fire = denoise(np.maximum(0, lm["fire"][..., :3]) * math.pi)
    say("denoised", "p99.9", float(np.percentile(col[mask], 99.9)), float(np.percentile(fire[mask], 99.9)))
    np.savez_compressed(os.path.join(OUT, "light.npz"), col=col.astype(np.float16), fire=fire.astype(np.float16), mask=mask)
    col, fire = dilate(col, mask, 6), dilate(fire, mask, 6)
    img = np.dstack([pack(col, RANGE), pack(fire @ LUM, FIRE)[..., None]])
    (np.clip(img[::-1], 0, 1) * 255 + 0.5).astype(np.uint8).tofile(os.path.join(OUT, "light.rgba"))

    # Vertex light travels as a colour: rgb the room, alpha the fire, as cube roots.
    n = len(small.data.vertices)
    c = small.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    enc = np.hstack([pack(v["room"], RANGE), pack(v["fire"] @ LUM, FIRE)[:, None]])
    c.data.foreach_set("color", enc.ravel())
    small.data.color_attributes.active_color = c
    environment(q["env"], say)
    shine = join(room.GLOW)
    export(take_apart(big, "map") + take_apart(small, "vertex") + take_apart(shine, "glow"), "room.glb")
    describe(q)
    say("done")
