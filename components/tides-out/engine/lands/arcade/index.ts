import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  type Material,
} from "three";
import type { ArcadeWorld, Box } from "@/lib/tides-out/lands/arcade";
import { HUE } from "@/lib/tides-out/lands/arcade/bits";
import { PANEL, PLAN, type MazeWorld } from "@/lib/tides-out/lands/arcade/maze";
import { STICK } from "@/lib/tides-out/lands/arcade/place";
import { dice, smooth } from "@/lib/tides-out/math";
import type { SeaLook } from "../../look";
import { fun, soft } from "../../toys/bits";
import { slab } from "../gear";
import type { Extra, LandExtra, LandLook } from "../types";
import { CAST, smallgnome } from "./cast";
import { PROPS } from "./props";
import { screens } from "./screens";
import {
  boxStuff,
  CLOCK,
  FREE,
  glassFloor,
  hillStuff,
  matStuff,
  sky,
} from "./stuffs";
import { blocks } from "./voxel";

/** Inside the machine: where the light comes from the cracks in the floor. */
const SKY: SeaLook = {
  zenith: 0x080a20,
  horizon: 0x6a1c66,
  sun: 0xffd9e6,
  sunAt: [2.6, 0.78],
  sunPower: 2.5,
  sky: 0x8a92ff,
  floor: 0xff4fa0,
  skyPower: 1.05,
  haze: 0,
  clouds: 0,
  night: 0.25,
  sandLow: 0x0b0d1c,
  sandHigh: 0x5a4bd0,
  stone: 0x1b2050,
  stoneTop: 0x3a4290,
  life: 0x18b894,
  lifeTop: 0x46f08a,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x23dcff,
  deep: 0x0b0d1c,
  exposure: 1,
};

/** Many boxes, as two things: the dark of them, and the light on their rims. */
function boxesOf(list: readonly Box[]) {
  const lots = [0, 1].map(() => ({
    p: [] as number[],
    n: [] as number[],
    c: [] as number[],
  }));
  const hue = new Color();
  const add = (
    lot: 0 | 1,
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    hex: number
  ) => {
    const g = new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
      .toNonIndexed();
    const { p, n, c } = lots[lot];
    p.push(...g.getAttribute("position").array);
    n.push(...g.getAttribute("normal").array);
    hue.set(hex);
    for (let i = 0; i < 36; i += 1) c.push(hue.r, hue.g, hue.b);
    g.dispose();
  };
  const W = 0.55;
  for (const b of list) {
    add(0, [b.x0, b.y0, b.z0], [b.x1, b.y1, b.z1], b.body ?? 0x1a2058);
    const [l, r, u, d] = b.rim ?? [true, true, true, true];
    const y0 = b.y1 - 0.35;
    const y1 = b.y1 + 0.12;
    const [x0, x1, z0, z1] = [b.x0 - 0.1, b.x1 + 0.1, b.z0 - 0.1, b.z1 + 0.1];
    if (l) add(1, [x0, y0, z0], [x0 + W, y1, z1], b.hue);
    if (r) add(1, [x1 - W, y0, z0], [x1, y1, z1], b.hue);
    if (u) add(1, [x0, y0, z0], [x1, y1, z0 + W], b.hue);
    if (d) add(1, [x0, y0, z1 - W], [x1, y1, z1], b.hue);
  }
  return lots.map(({ p, n, c }) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
    return g;
  });
}

const SIZE = 14;
type Hill = readonly [x: number, z: number, high: number];
function round(): Hill[] {
  const roll = dice(0.37);
  const spots: Hill[] = [];
  for (let i = -20; i <= 20; i += 1)
    for (let k = -20; k <= 20; k += 1) {
      const [x, z] = [i * SIZE, k * SIZE];
      const r = Math.hypot(x, z);
      if (r < 166 || r > 275) continue;
      const a = Math.atan2(z, x);
      const wave =
        0.5 +
        0.3 * Math.sin(a * 3 + 0.8) +
        0.2 * Math.sin(a * 7 + 2) +
        0.25 * (roll() - 0.5);
      const sun = 0.24 + 0.76 * smooth(0.2, 0.75, Math.abs(a));
      const high = wave * sun * 74 * smooth(156, 235, r);
      spots.push([x, z, Math.max(1, Math.round(high / 7)) * 7]);
    }
  return spots;
}
/** And hills behind a level: a strip of them, off to +x. */
function behind(z0: number, z1: number, x0: number, high: number): Hill[] {
  const roll = dice(0.61);
  const spots: Hill[] = [];
  for (let x = x0; x < x0 + 8 * SIZE; x += SIZE)
    for (let z = z0; z <= z1; z += SIZE) {
      const wave =
        0.5 +
        0.28 * Math.sin(z * 0.021 + x * 0.01) +
        0.18 * Math.sin(z * 0.057 + 2) +
        0.2 * (roll() - 0.5);
      const back = 0.35 + (0.65 * (x - x0)) / (7 * SIZE);
      spots.push([x, z, Math.max(1, Math.round((wave * back * high) / 7)) * 7]);
    }
  return spots;
}
/** Hills all round, a block at a time, lower where the sun comes up. */
function hills(
  into: Group,
  bin: { dispose(): void }[],
  spots: readonly (readonly [number, number, number])[],
  low = 0,
  deep = 0
): void {
  const g = new BoxGeometry(1, 1, 1);
  const m = hillStuff();
  const mesh = new InstancedMesh(g, m, spots.length);
  const at = new Matrix4();
  spots.forEach(([x, z, high], i) =>
    mesh.setMatrixAt(
      i,
      at
        .makeScale(SIZE, high + deep, SIZE)
        .setPosition(x, low + (high - deep) / 2 - 0.5, z)
    )
  );
  mesh.frustumCulled = false;
  into.add(mesh);
  bin.push(g, m, mesh);
}

/** What is round the maze, once she can see it: all of a machine. */
const machine = fun((s, glow) => {
  const [long, wide] = [PLAN.length * 11.5, PLAN[0].length * 11.5];
  const [a, b] = [long / 2, wide / 2];
  const DARK = 0x1a2058;
  // The frame round the glass.
  for (const k of [-1, 1]) {
    s.add(soft(long + 40, 12, 16, 2), DARK, [0, 0, k * (b + 9)]);
    glow.add(soft(long + 38, 0.8, 1.2, 0.3), HUE.pink, [0, 6.1, k * (b + 5)]);
    s.add(soft(230, 44, 9, 3), 0xe0357e, [-30, -12, k * (b + 21)]);
    glow.add(soft(226, 0.8, 1.4, 0.3), HUE.yellow, [-30, 10.2, k * (b + 21)]);
  }
  s.add(soft(16, 14, wide + 34, 2), DARK, [a + 9, 0, 0]);
  glow.add(soft(1.2, 0.8, wide + 10, 0.3), HUE.pink, [a + 5, 7.1, 0]);
  // And the board over the top, that says what it is.
  s.add(soft(26, 20, wide + 50, 3), 0xe0357e, [a + 31, 4, 0]);
  glow.add(soft(16, 0.8, wide + 34, 0.3), HUE.yellow, [a + 31, 14.2, 0]);
});
const panel = fun((s, glow) => {
  const { x0, x1, half } = PANEL;
  s.add(soft(x1 - x0, 10, half * 2, 2), 0x232a5c, [(x0 + x1) / 2, -9, 0]);
  glow.add(soft(1, 0.7, half * 2 - 6, 0.2), HUE.cyan, [x0 + 3, -3.9, 0]);
  const paint = [HUE.yellow, HUE.cyan, HUE.green, HUE.pink];
  paint.forEach((c, i) =>
    glow.add(
      soft(9, 2.4, 9, 1.1),
      c,
      [-98 - 20 * (i % 2), -3.4, 62 + 18 * Math.floor(i / 2)],
      1,
      [0, Math.PI / 4, 0]
    )
  );
});

function mazeExtra(o: Extra, walls: Group, bin: { dispose(): void }[]) {
  const w = o.world as MazeWorld;
  const { stock } = o;
  // The dots, till they are got.
  const g = new BoxGeometry(1.5, 1.5, 1.5);
  const dots = new InstancedMesh(g, stock.glow, w.dots.length);
  const c = new Color(0xffc890);
  const n = g.getAttribute("position").count;
  const hue = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) hue.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new BufferAttribute(hue, 3));
  dots.frustumCulled = false;
  o.into.add(dots);
  bin.push(g, dots);
  const frame = new Group();
  const all = stock.get("arcade-machine", machine);
  const low = stock.get("arcade-panel", panel);
  for (const [q, into] of [
    [all, frame],
    [low, o.into],
  ] as const) {
    const body = new Mesh(q.body, stock.satin);
    body.receiveShadow = true;
    into.add(body, new Mesh(q.glow!, stock.glow));
  }
  o.into.add(frame);
  const at = new Matrix4();
  return (t: number, out: number) => {
    frame.visible = out > 0;
    frame.position.y = -40 * (1 - smooth(0, 0.7, out));
    walls.position.y = -7 * smooth(0.1, 1.1, out);
    walls.visible = out < 1.2;
    let k = 0;
    for (const d of w.dots) {
      if (d.isGot || out > 0.4) continue;
      at.makeTranslation(d.x, 1.8 + 0.35 * Math.sin(t * 4 + d.x * 0.1), d.z);
      dots.setMatrixAt(k, at);
      k += 1;
    }
    dots.count = k;
    dots.visible = k > 0;
    dots.instanceMatrix.needsUpdate = true;
  };
}

function extra(o: Extra): LandExtra {
  const world = o.world as ArcadeWorld;
  const { into, stock } = o;
  const bin: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => {
    bin.push(x);
    return x;
  };
  const walls = new Group();
  into.add(walls);
  const lay = (list: readonly Box[], to: Group) => {
    if (list.length === 0) return;
    const [dark, light] = boxesOf(list);
    const body = new Mesh(keep(dark), keep(boxStuff()));
    body.receiveShadow = body.castShadow = true;
    to.add(body, new Mesh(keep(light), stock.glow));
  };
  lay(
    world.boxes.filter((b) => b.part),
    walls
  );
  lay(
    world.boxes.filter((b) => !b.part),
    into
  );
  for (const q of world.mats) {
    const m: Material = keep(
      matStuff(q.kind, q.hue, q.x - q.long / 2, q.z - q.wide / 2)
    );
    const mesh = new Mesh(
      keep(new PlaneGeometry(q.long, q.wide).rotateX(-Math.PI / 2)),
      m
    );
    mesh.position.set(q.x, 0, q.z);
    mesh.receiveShadow = true;
    into.add(mesh);
  }
  const isPlace = world.show === "place";
  FREE.value = 0;
  if (isPlace) {
    hills(into, bin, round());
    const base = stock.get("arcade-stickbase", PROPS.stickbase);
    const b = new Mesh(base.body, stock.satin);
    b.castShadow = b.receiveShadow = true;
    const g = new Mesh(base.glow!, stock.glow);
    for (const m of [b, g]) {
      m.position.set(STICK.x, 0, STICK.z);
      m.scale.set(1.1, 1.5, 1.1);
      into.add(m);
    }
  }
  if (world.show === "arcade-4")
    hills(into, bin, behind(-240, 660, 130, 78), -60, 90);
  if (world.show === "arcade-5" || world.show === "arcade-3")
    hills(into, bin, behind(-420, 420, 210, 62), -14);
  const tv = isPlace ? keep(screens(into)) : null;
  const inMaze = world.show === "arcade-6" ? mazeExtra(o, walls, bin) : null;
  return {
    update(_dt, t, s) {
      CLOCK.value = t;
      const n = s.land?.n ?? {};
      tv?.update(t, !!n.lit);
      if (isPlace)
        FREE.value = n.lit ? smooth(0, 1.2, (n.clock ?? 0) - n.lit) : 0;
      inMaze?.(t, n.outT ?? 0);
    },
    dispose() {
      for (const x of bin) x.dispose();
    },
  };
}

/** What is dropped on the floor in here: loose change. */
const change = blocks((b) => {
  for (let y = 0; y <= 4; y += 1)
    for (let z = -2; z <= 2; z += 1)
      if (Math.hypot(y - 2, z) < 2.4)
        b.box([0, y, z], [0, y, z], y === 2 && z === 0 ? 0xfff0b0 : 0xffd030);
}, 0.62);
/** A crate: a block that has not been bumped yet. */
const crate = blocks((b) => {
  b.box([-2, 0, -2], [2, 4, 2], 0xff8a3a);
  for (const k of [-2, 2])
    for (const y of [0, 4]) {
      b.box([-2, y, k], [2, y, k], 0xffe08a);
      b.box([k, y, -2], [k, y, 2], 0xffe08a);
    }
  b.box([-2, 2, -2], [2, 2, 2], 0xffe08a);
}, 1);

export const arcadeLook: LandLook = {
  sky: SKY,
  haze: 0,
  backdrop: sky,
  ground: glassFloor,
  deck: (k) => slab(k, 6, 0),
  ramps: [0xff3d9a, 0x2a1f6a],
  gnome: smallgnome,
  stuff: { bouncer0: "shiny", bouncer1: "shiny" },
  pearl: () => {
    const q = change();
    return { body: q.body.translate(0, -1.5, 0) };
  },
  toys: {
    crate: () => {
      const q = crate();
      return { body: q.body.translate(0, -2.5, 0) };
    },
  },
  models: { ...CAST, ...PROPS },
  extra,
};
