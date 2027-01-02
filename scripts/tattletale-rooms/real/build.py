"""blender -b -P build.py -- preview [camera] [width] [samples]
   blender -b -P build.py -- bake [draft|mid|final] [probes]

Another place: ROOM=<its folder beside this one>, whose room.py is built instead.
What bake.py reads from a room.py is listed at its top."""

import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", os.environ.get("ROOM", "real")))
sys.dont_write_bytecode = True

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
import room
from kit import B, WORK

args = sys.argv[sys.argv.index("--") + 1 :]
T0 = time.time()


def say(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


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
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.diffuse_bounces = 6
    s.cycles.glossy_bounces = 3
    s.cycles.transparent_max_bounces = 8
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 4
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Base Contrast"


room.build()
tri = lambda os_: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in os_)
say("built", {k: (len(v), tri(v)) for k, v in dict(lm=room.LM, vtx=room.VTX, move=room.MOVE, glow=room.GLOW).items()})

if os.environ.get("TALLY"):
    from collections import Counter

    c = Counter()
    for o in room.LM + room.VTX + room.MOVE + room.GLOW:
        c[o.name.split(".")[0]] += tri([o])
    for k, v in c.most_common(45):
        print("TALLY", k, v)
if args[0] == "preview":
    names = [args[1]] if len(args) > 1 and args[1] != "all" else list(room.CAMERAS)
    w = int(args[2]) if len(args) > 2 else 800
    cycles(int(args[3]) if len(args) > 3 else 48)
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w, round(w * 1050 / 1600)
    s.view_settings.exposure = float(os.environ.get("EV", "1.9"))
    for n in names:
        gone = [o for o in room.LM + room.VTX + room.GLOW if n == "outside" and room.PARTS[o.data.attributes["part"].data[0].value] in getattr(room, "NEAR", ("ceiling", "wall_s", "hall_s"))]
        for o in gone:
            o.hide_render = True
        at, to, fov = room.CAMERAS[n]
        c = bpy.data.cameras.new(n)
        c.sensor_fit = "VERTICAL"
        c.angle = math.radians(fov)
        c.clip_start = 0.02
        o = bpy.data.objects.new(n, c)
        o.location = B(*at)
        o.rotation_euler = (B(*to) - B(*at)).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
        s.camera = o
        s.render.filepath = os.path.join(WORK, "prev", n + ".png")
        bpy.ops.render.render(write_still=True)
        for o in gone:
            o.hide_render = False
        say("rendered", n)
else:
    import bake

    bake.run(args[1] if len(args) > 1 else "draft", say, args[2] if len(args) > 2 else None)
