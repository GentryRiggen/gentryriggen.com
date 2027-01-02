import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  Group,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  SpotLight,
  type DataArrayTexture,
  type Texture,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Box, Room } from "@/lib/tattletale/inside/types";
import {
  block,
  brass,
  cloth,
  Craft,
  felt,
  paint,
  paper,
  wood,
  type Put,
  type Stuff,
} from "../../craft/mesh";
import { GALLERIES, pictureAt } from "../../craft/gallery";
import { drawPrints, galleryOf, printOf } from "../../craft/prints";
import { printTexture } from "../../craft/stuff";
import type { Look, LookMaker } from "../engine/look";
import { makeStuff, type Made } from "../engine/material";
import { openness } from "./shade";

/**
 * The plain room: its boxes, in colours that are worth hiding among, and a
 * lamp to hide from. It is there to play in until the real ones come.
 */

const SHEETS = [
  printOf("living"),
  printOf("hall"),
  printOf("boards"),
  printOf("rugRed"),
  printOf("runner"),
  galleryOf(0),
  ...Array.from({ length: GALLERIES - 1 }, (_, i) => galleryOf(i + 1)),
];
const sheet = (print: number) => SHEETS.indexOf(print);

const LOOKS: Record<string, { color: string; stuff: Stuff; soft: number }> = {
  oak: { color: "#9a6236", stuff: wood, soft: 0.006 },
  back: { color: "#6d4326", stuff: wood, soft: 0.001 },
  walnut: { color: "#6a3d24", stuff: wood, soft: 0.01 },
  sofa: { color: "#2f6a5c", stuff: felt, soft: 0.06 },
  chair: { color: "#a8642f", stuff: felt, soft: 0.06 },
};

/** On the far wall: what, where its middle is, and how big. */
const FRAMES = [
  ["ship", 3.05, 1.56, 0.44, 0.44],
  ["lighthouse", 3.68, 1.64, 0.5, 0.5],
  ["pear", 4.3, 1.5, 0.36, 0.36],
  ["duck", -1.65, 1.6, 0.46, 0.46],
] as const;

/** A flat piece with enough corners on it to be shaded. */
function pane(w: number, h: number, tile: number | null): BufferGeometry {
  const g = new PlaneGeometry(
    w,
    h,
    Math.max(1, Math.round(w / 0.15)),
    Math.max(1, Math.round(h / 0.15))
  );
  if (tile) {
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i += 1)
      uv.setXY(i, (uv.getX(i) * w) / tile, (-uv.getY(i) * h) / tile);
  }
  return g;
}

/** A plain box with corners all along it, standing on y 0. */
const crate = (w: number, h: number, d: number): BufferGeometry => {
  const n = (v: number) => Math.max(1, Math.min(14, Math.round(v / 0.13)));
  return new BoxGeometry(w, h, d, n(w), n(h), n(d)).translate(0, h / 2, 0);
};

function make(room: Room, gl: WebGLRenderer): Look {
  const group = new Group();
  const all = drawPrints();
  const prints: DataArrayTexture = printTexture(SHEETS.map((i) => all[i]));
  const stuff = makeStuff({ prints, hasShade: true });
  /** Not drawn, and still in the way of the light. */
  const hidden = makeStuff({ hasShade: true });
  hidden.colorWrite = false;
  hidden.depthWrite = false;
  const solids = room.solids.filter((s) => !s.isWall || s.y0 < 1);

  /** Makes it, and works out how dark it is all over. */
  const mesh = (craft: Craft, name: string): Mesh => {
    const g = craft.done(0);
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const shade = new Float32Array(p.count);
    for (let i = 0; i < p.count; i += 1)
      shade[i] = openness(room, solids, p.getX(i), p.getY(i), p.getZ(i), [
        n.getX(i),
        n.getY(i),
        n.getZ(i),
      ]);
    g.setAttribute("shade", new BufferAttribute(shade, 1));
    const m = new Mesh(g, stuff);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // ---- Floors, rugs and the outer walls

  const b = room.bounds;
  const wide = b.x1 - b.x0;
  const deep = b.z1 - b.z0;
  const HALF = Math.PI / 2;
  const ground = new Craft();
  ground.add(pane(wide, deep, 1.7), "#c79a70", wood, {
    at: [(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2],
    turn: [-HALF, 0, 0],
    print: sheet(printOf("boards")),
  });
  ground.add(block(2.5, 0.008, 1.7, 0.003), "#ffffff", cloth, {
    at: [3.4, 0, 2.15],
  });
  ground.add(pane(2.5, 1.7, null), "#f2e6da", cloth, {
    at: [3.4, 0.0095, 2.15],
    turn: [-HALF, 0, 0],
    print: sheet(printOf("rugRed")),
  });
  ground.add(pane(2.1, 0.8, null), "#e6ddd0", cloth, {
    at: [-1.45, 0.005, 2.55],
    turn: [-HALF, 0, 0],
    print: sheet(printOf("runner")),
  });
  mesh(ground, "floor");

  const walls = new Map<string, Mesh>();
  const LIVING: Put = { print: sheet(printOf("living")) };
  const HALL: Put = { print: sheet(printOf("hall")) };
  const PAPER = ["#d9cdb4", "#e3d3bd"];
  const skirt = (
    c: Craft,
    w: number,
    at: [number, number, number],
    y: number
  ) => c.add(crate(w, 0.13, 0.024), "#efe2c8", paint, { at, turn: [0, y, 0] });
  const far = new Craft();
  far.add(pane(b.x1, b.y1, 1.5), PAPER[0], paper, {
    at: [b.x1 / 2, b.y1 / 2, 0],
    ...LIVING,
  });
  far.add(pane(-b.x0, b.y1, 1.5), PAPER[1], paper, {
    at: [b.x0 / 2, b.y1 / 2, 0],
    ...HALL,
  });
  skirt(far, b.x1, [b.x1 / 2, 0, 0], 0);
  skirt(far, -b.x0, [b.x0 / 2, 0, 0], 0);
  walls.set("far", mesh(far, "far"));
  const near = new Craft();
  near.add(pane(b.x1, b.y1, 1.5), PAPER[0], paper, {
    at: [b.x1 / 2, b.y1 / 2, b.z1],
    turn: [0, Math.PI, 0],
    ...LIVING,
  });
  near.add(pane(-b.x0, b.y1, 1.5), PAPER[1], paper, {
    at: [b.x0 / 2, b.y1 / 2, b.z1],
    turn: [0, Math.PI, 0],
    ...HALL,
  });
  skirt(near, wide, [(b.x0 + b.x1) / 2, 0, b.z1], 0);
  walls.set("near", mesh(near, "near"));
  const west = new Craft();
  west.add(pane(deep, b.y1, 1.5), PAPER[1], paper, {
    at: [b.x0, b.y1 / 2, deep / 2],
    turn: [0, HALF, 0],
    ...HALL,
  });
  skirt(west, deep, [b.x0, 0, deep / 2], HALF);
  walls.set("west", mesh(west, "west"));
  const east = new Craft();
  east.add(pane(deep, b.y1, 1.5), PAPER[0], paper, {
    at: [b.x1, b.y1 / 2, deep / 2],
    turn: [0, -HALF, 0],
    ...LIVING,
  });
  skirt(east, deep, [b.x1, 0, deep / 2], HALF);
  // A window with the night in it.
  const [wz, wy] = [3, 1.5];
  east.add(crate(0.03, 1.2, 1.3), "#efe2c8", paint, {
    at: [b.x1 - 0.015, wy - 0.6, wz],
  });
  for (const dz of [-0.29, 0.29])
    for (const dy of [-0.27, 0.27])
      east.add(crate(0.01, 0.48, 0.52), "#33508c", paint, {
        at: [b.x1 - 0.034, wy + dy - 0.24, wz + dz],
        glow: 0.9,
      });
  for (const s of [-1, 1])
    east.add(crate(0.07, 1.75, 0.3), "#8d3b34", felt, {
      at: [b.x1 - 0.05, 0.55, wz + s * 0.82],
    });
  walls.set("east", mesh(east, "east"));
  const roof = new Craft();
  roof.add(pane(wide, deep, null), "#d8c9ae", paper, {
    at: [(b.x0 + b.x1) / 2, b.y1, deep / 2],
    turn: [HALF, 0, 0],
  });
  walls.set("ceiling", mesh(roof, "ceiling"));

  for (const s of room.solids) {
    if (!s.isWall) continue;
    const c = new Craft();
    const [w, h, d] = [s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0];
    const mid = [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2] as const;
    c.add(crate(w - 0.004, h, d), "#efe2c8", paint, {
      at: [mid[0], s.y0, mid[1]],
    });
    for (const side of [1, -1])
      c.add(pane(d, h, 1.5), side > 0 ? PAPER[0] : PAPER[1], paper, {
        at: [mid[0] + (side * w) / 2, s.y0 + h / 2, mid[1]],
        turn: [0, side * HALF, 0],
        ...(side > 0 ? LIVING : HALL),
      });
    if (s.y0 === 0)
      for (const side of [1, -1])
        skirt(c, d, [mid[0] + side * (w / 2), 0, mid[1]], HALF);
    walls.set(s.id, mesh(c, s.id));
  }

  // ---- Furniture

  const made = new Craft();
  const put = (s: Box) => {
    const look = LOOKS[s.look ?? "oak"] ?? LOOKS.oak;
    const [w, h, d] = [s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0];
    const isSoft = look.soft > 0.02;
    made.add(
      isSoft
        ? block(w + 0.012, h + 0.006, d + 0.012, look.soft)
        : crate(w, h, d),
      look.color,
      look.stuff,
      { at: [(s.x0 + s.x1) / 2, s.y0, (s.z0 + s.z1) / 2] }
    );
  };
  room.solids.filter((s) => !s.isWall).forEach(put);
  // Doors and knobs on the sideboard, and pictures over it.
  const side = room.solids.find((s) => s.id === "sideboard");
  if (side)
    for (let i = 0; i < 4; i += 1) {
      const x = side.x0 + 0.2 + i * 0.4;
      made.add(crate(0.36, 0.64, 0.012), "#7b4a2c", wood, {
        at: [x, 0.1, side.z1 + 0.004],
      });
      made.add(block(0.025, 0.025, 0.025, 0.01), "#d3a44d", brass, {
        at: [x + (i % 2 ? -0.13 : 0.13), 0.44, side.z1 + 0.02],
      });
    }
  for (const [name, x, y, w, h] of FRAMES) {
    const at = pictureAt(name);
    made.add(crate(w, h, 0.03), "#b98a45", brass, { at: [x, y - h / 2, 0] });
    const g = new PlaneGeometry(w - 0.06, h - 0.06);
    const uv = g.getAttribute("uv");
    // A sheet is drawn from the top, and a print is read from there too.
    for (let i = 0; i < uv.count; i += 1)
      uv.setXY(
        i,
        at.u + (0.03 + uv.getX(i) * 0.94) * at.size,
        at.v + (0.03 + (1 - uv.getY(i)) * 0.94) * at.size
      );
    made.add(g, "#ffffff", paper, {
      at: [x, y, 0.032],
      print: sheet(galleryOf(at.sheet)),
    });
  }
  // The lamp that hangs in each room.
  for (const l of room.lights) {
    if (l.y < 1.9) continue;
    made.add(crate(0.012, b.y1 - l.y - 0.1, 0.012), "#2c2018", paint, {
      at: [l.x, l.y + 0.1, l.z],
    });
  }
  mesh(made, "furniture");

  // ---- Light

  const warm = new HemisphereLight("#ffdcae", "#6d4a35", 0.9);
  group.add(warm);
  for (const l of room.lights) {
    if (l.isSpot) {
      const spot = new SpotLight(l.color, l.power, 9, 1.24, 0.75, 1.6);
      spot.position.set(l.x, l.y, l.z);
      spot.target.position.set(l.x - 0.05, 0, l.z - 0.1);
      spot.castShadow = true;
      spot.shadow.mapSize.set(2048, 2048);
      spot.shadow.camera.near = 0.15;
      spot.shadow.camera.far = 6;
      spot.shadow.bias = -0.0006;
      spot.shadow.normalBias = 0.012;
      spot.shadow.radius = 5;
      group.add(spot, spot.target);
    }
    const bulb = new PointLight(l.color, l.isSpot ? 2.4 : l.power, 7, 1.7);
    bulb.position.set(l.x, l.y - (l.isSpot ? 0.25 : 0), l.z);
    group.add(bulb);
  }
  const moon = new SpotLight("#7fa2ff", 26, 9, 0.62, 0.5, 1.5);
  moon.position.set(b.x1 - 0.05, 2.35, wz + 0.15);
  moon.target.position.set(3.1, 0, 2.9);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.near = 0.2;
  moon.shadow.bias = -0.0008;
  moon.shadow.normalBias = 0.015;
  moon.shadow.radius = 5;
  group.add(moon, moon.target);

  const pmrem = new PMREMGenerator(gl);
  const env: Texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  stuff.envMap = env;
  stuff.envMapIntensity = 0.16;

  return {
    group,
    stuff: () => {
      const m = makeStuff();
      m.envMap = env;
      m.envMapIntensity = 0.2;
      return m;
    },
    stand: (material, at, tall) => {
      const m = material as Made;
      const mid = at.y + Math.min(tall / 2, 0.3);
      // In the middle of it, and not darker than what it stands on.
      m.userData.uOpen.value = Math.min(
        1,
        0.16 + openness(room, solids, at.x, mid, at.z + 0.02, null) * 1.02
      );
    },
    open: (gone) => {
      for (const [name, m] of walls) {
        // It still throws its shadow: only you see through it.
        const isGone = gone.has(name);
        m.material = isGone ? hidden : stuff;
      }
    },
    dispose: () => {
      group.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      prints.dispose();
      env.dispose();
      stuff.dispose();
      hidden.dispose();
    },
  };
}

export const SKY = new Color("#10131f");

export const PLAIN: LookMaker = {
  gl: {
    antialias: true,
    // For the pale shape of you behind things: see ghostOf.
    stencil: true,
  },
  make,
};
