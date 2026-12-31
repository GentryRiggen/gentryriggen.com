import { STEP } from "../../drive";
import { dice, TURN } from "../../math";
import { SETS } from "../../toysets";
import { makePlace } from "../place";
import type { LandRun, LevelArch, LevelNumber, Put } from "../types";
import { HUE, type ArcadeWorld, spare } from "./bits";
import { PLACE } from "./words";

/**
 * Inside the machine: black glass with light in the cracks, blocks for hills,
 * six cabinets as big as houses, and in the middle a stick that somebody is
 * pushing about.
 */
export const EDGE = 150;
const DEG = Math.PI / 180;
/** Each level's arch, and its cabinet just behind it. */
export const ANGLES = [-138, -92, -45, 4, 52, 106] as const;
const ARCH_AT = 92;
export const CABINET_AT = 114;
export const HUES = [
  HUE.green,
  HUE.orange,
  HUE.violet,
  HUE.yellow,
  HUE.pink,
  HUE.cyan,
] as const;
const ARCHES: readonly LevelArch[] = ANGLES.map((a, i) => ({
  n: (i + 1) as LevelNumber,
  x: Math.cos(a * DEG) * ARCH_AT,
  z: Math.sin(a * DEG) * ARCH_AT,
  yaw: a * DEG,
}));
export const CABINETS = ANGLES.map((a) => ({
  x: Math.cos(a * DEG) * CABINET_AT,
  z: Math.sin(a * DEG) * CABINET_AT,
  // Its screen looks at the middle.
  yaw: a * DEG + Math.PI,
}));
export const STICK = { x: 6, z: 0 } as const;
/** Out of order, in the dark behind the door. */
export const DEAD = { x: -104, z: 88, yaw: -0.72 } as const;
/** Big round buttons: they are for pressing. */
export const BUTTONS = [
  { x: -54, z: 22, hue: 0 },
  { x: -36, z: 34, hue: 1 },
  { x: -56, z: 42, hue: 2 },
] as const;
/** A ring of coins round the stick, and a line of them. */
const COINS: readonly (readonly [number, number, number])[] = [
  ...Array.from({ length: 10 }, (_, i): [number, number, number] => [
    STICK.x + Math.cos((i / 10) * TURN) * 32,
    STICK.z + Math.sin((i / 10) * TURN) * 32,
    0,
  ]),
  ...[0, 1, 2, 3, 4].map((i): [number, number, number] => [
    58 + i * 2,
    -8 + i * 9,
    5 + 9 * Math.sin((i / 4) * Math.PI),
  ]),
];
const COIN_BACK = 14;

export function placeWorld(seed: number): ArcadeWorld {
  const roll = dice(seed);
  const set = (name: string) => SETS[name](roll);
  const things: Put[] = [
    ...CABINETS.map((c, i) => ({
      ...{ id: `cabinet${i}`, x: c.x, z: c.z, yaw: c.yaw, r: 13.5, h: 60 },
    })),
    // Trees, more or less; and a few blocks nobody has put away.
    ...(
      [
        [24, 100],
        [-34, 108],
        [66, 40],
        [40, -88],
        [-66, -24],
        [-100, 34],
      ] as const
    ).map(([x, z], i) => ({
      ...{ id: `blocktree${i % 2}`, x, z, r: 3.4, h: 18 },
      size: 1 + 0.25 * ((i * 2) % 3),
    })),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * TURN + 0.3;
      const far = 120 + 60 * ((i * 5) % 3);
      return {
        id: `cloud${i % 3}`,
        x: Math.cos(a) * far,
        z: Math.sin(a) * far,
        y: 58 + 13 * ((i * 7) % 4),
        yaw: a,
        size: 1.7,
      };
    }),
  ];
  const movers: Put[] = [
    { id: "joystick", x: STICK.x, z: STICK.z, y: 0, r: 17, h: 40, size: 1.5 },
    { id: "deadcabinet", ...DEAD, r: 11, h: 40 },
    ...COINS.map(([x, z, y], i) => ({ id: "coin", x, z, y: y + 1, n: i })),
    ...BUTTONS.map((b) => ({ id: `bouncer${b.hue}`, x: b.x, z: b.z })),
    ...spare("livecabinet"),
  ];
  return {
    ...makePlace({
      start: { x: -76, z: 0, yaw: 0 },
      shape: () => 0,
      half: 260,
      cell: 20,
      edge: EDGE,
      tune: "trench",
      things,
      movers,
      arches: ARCHES,
      doors: [{ to: "middle", x: -128, z: 0, yaw: Math.PI }],
      plinth: { x: 10, z: 52 },
      ramps: [
        { x: 50, z: -30, yaw: 1.35, long: 22, wide: 14, high: 8 },
        { x: -26, z: -50, yaw: 0, long: 20, wide: 13, high: 6.5 },
        { x: -70, z: 86, yaw: 0.05, long: 22, wide: 14, high: 8 },
      ],
      tramps: BUTTONS.map((b) => ({ x: b.x, z: b.z, high: 3.4, r: 8.6 })),
      sets: [
        { set: set("cratewall"), x: 42, z: 34, yaw: 0.6 },
        { set: set("dominoes"), x: -84, z: 56, yaw: 0.7 },
        { set: set("jellies"), x: 76, z: -34 },
      ],
    }),
    show: "place",
    boxes: [],
    mats: [],
  };
}

const nBouncers = BUTTONS.length;
export function placeStep(r: LandRun): void {
  const { q, d, world: w, input } = r;
  const { n } = q;
  const [stick, dead, ...rest] = w.movers;
  const coins = rest.slice(0, COINS.length);
  const buttons = rest.slice(COINS.length, COINS.length + nBouncers);
  n.clock = (n.clock ?? 0) + STEP;
  // It goes the way the thumb goes.
  const push = input.gas * 0.4;
  const k = 1 - Math.exp(-9 * STEP);
  n.sx = (n.sx ?? 0) + (Math.cos(input.yaw) * push - (n.sx ?? 0)) * k;
  n.sz = (n.sz ?? 0) + (Math.sin(input.yaw) * push - (n.sz ?? 0)) * k;
  stick.pitch = -n.sx;
  stick.roll = n.sz;
  if (Math.hypot(d.x - stick.x, d.z - stick.z) < 38 && input.gas > 0.2)
    r.say(PLACE.stick);

  coins.forEach((o, i) => {
    o.yaw = n.clock * 3 + i * 0.5;
    o.v = Math.max(0, (o.v ?? 0) - STEP);
    o.isHidden = o.v > 0;
    if (o.isHidden) return;
    if (Math.hypot(o.x - d.x, o.z - d.z) > 6.4 || Math.abs(o.y - d.y) > 8)
      return;
    o.v = COIN_BACK;
    n.rowT = 2;
    n.row = Math.min(12, (n.row ?? 0) + 1);
    r.noise("pearl", n.row);
    r.puff("star", o.x, o.y + 3, o.z, 9);
  });
  n.rowT = Math.max(0, (n.rowT ?? 0) - STEP);
  if (n.rowT <= 0) n.row = 0;

  buttons.forEach((o) => {
    const isOn = Math.hypot(o.x - d.x, o.z - d.z) < 9 && d.y < 7;
    o.v = isOn ? 1 : Math.max(0, (o.v ?? 0) - STEP * 3);
    o.up = 1 - 0.45 * o.v;
  });

  // Thump it.
  n.bumpT = Math.max(0, (n.bumpT ?? 0) - STEP);
  const isBump = r.driven.some((e) => e.kind === "bump");
  if (isBump && n.bumpT <= 0 && Math.hypot(d.x - DEAD.x, d.z - DEAD.z) < 21) {
    n.bumpT = 1;
    if (!n.lit) {
      n.lit = n.clock;
      r.say(PLACE.thump);
      r.yell("Free play!");
      r.noise("open");
    }
    n.showerT = 1.6;
  }
  dead.id = n.lit ? "livecabinet" : "deadcabinet";
  dead.roll = 0.09 * Math.sin(n.clock * 40) * (n.bumpT ?? 0);
  n.showerT = Math.max(0, (n.showerT ?? 0) - STEP);
  if (n.showerT > 0 && Math.floor(n.clock * 9) !== n.drop) {
    n.drop = Math.floor(n.clock * 9);
    r.noise("gold");
    r.puff("party", DEAD.x + 6, 14, DEAD.z - 5, 18);
    r.puff("star", DEAD.x + 8, 10, DEAD.z - 7, 10);
  }
}
