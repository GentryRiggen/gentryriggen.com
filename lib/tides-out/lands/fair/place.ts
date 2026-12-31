import { paceOf, STEP } from "../../drive";
import { clamp, dice, TURN } from "../../math";
import { makeRide } from "../../rides";
import { wall, type Solid } from "../../shapes";
import { SETS } from "../../toysets";
import type { LandRun, LevelArch, Put } from "../types";
import { makeFair, showOf, type FairWorld } from "./kit";
import { carry } from "./rings";
import type { PlaceShow } from "./shows";
import { PLACE as WORDS } from "./words";

/** The funfair itself, at night, just after the rain. */
export const FAIR_EDGE = 150;
export const CAROUSEL = {
  x: 14,
  z: 2,
  r: 30,
  y: 1.4,
  at: 20,
  horses: 8,
} as const;
export const HELTER = { x: -84, z: -84, r: 6.5, high: 52 } as const;
export const BIG_WHEEL = { x: 106, z: -106, r: 56, y: 66 } as const;
export const HOUSE = { x: 138, z: 30 } as const;
export const MACHINE = { x: 78, z: 104 } as const;
export const PAVILION = { x: 18, z: -122 } as const;
export const STRIKER = { x: 124, z: -34 } as const;
export const HAMMER_PAD = { x: 109, z: -34, r: 7 } as const;
export const CASTLE = { x: -96, z: 40, r: 11, high: 2.6 } as const;
/** Somebody left it where anybody could find it. */
export const SWITCH = { x: 100, z: 122 } as const;
/** Dark this long; and this long while it all comes back on. */
export const DARK = { out: 2.6, back: 2.2 } as const;
/** Round the carousel, and down to the way out: with bulbs strung between. */
export const LAMPS: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TURN + 0.31;
    return [
      Math.round(CAROUSEL.x + Math.cos(a) * 47),
      Math.round(CAROUSEL.z + Math.sin(a) * 47),
    ] as const;
  }),
];
export const AVENUE: readonly (readonly [number, number])[] = [
  [-112, -13],
  [-86, -13],
  [-60, -13],
  [-112, 13],
  [-86, 13],
  [-60, 13],
];
export const STALLS = [
  { id: "stall", x: -66, z: -122, yaw: 1.1 },
  { id: "candystall", x: 60, z: 40, yaw: 3.6 },
  { id: "stall", x: -62, z: 72, yaw: -0.9 },
] as const;
export const PUFFER = { x: -36, z: 36 } as const;

type V = readonly [number, number, number];
const round = (
  cx: number,
  cz: number,
  from: number,
  turns: number,
  n: number,
  r: (u: number) => number,
  y: (u: number) => number
): V[] =>
  Array.from({ length: n }, (_, i) => {
    const u = (i + 1) / n;
    const a = from + turns * TURN * u;
    return [cx + Math.cos(a) * r(u), y(u), cz + Math.sin(a) * r(u)];
  });

/** Up the outside, and down the inside. */
const A0 = 0.55;
const slideRide = () => {
  const { x, z } = HELTER;
  const a = A0 + TURN * 3.62;
  return makeRide(
    "slide",
    [
      x + Math.cos(A0) * 24 + Math.sin(A0) * 14,
      0.4,
      z + Math.sin(A0) * 24 - Math.cos(A0) * 14,
    ],
    A0 + Math.PI / 2,
    [
      {
        to: [
          [x + Math.cos(A0) * 24, 1.5, z + Math.sin(A0) * 24],
          ...round(
            x,
            z,
            A0,
            1.5,
            14,
            () => 24,
            (u) => 1.5 + 38.5 * u
          ),
          ...round(
            x,
            z,
            A0 + TURN * 1.5,
            2,
            18,
            (u) => 24 - 11 * clamp(u * 5, 0, 1),
            (u) => 40 - 37 * clamp((u - 0.08) / 0.92, 0, 1)
          ),
          [x + Math.cos(a) * 24, 1.4, z + Math.sin(a) * 24],
          [x + Math.cos(a + 0.12) * 38, 0.4, z + Math.sin(a + 0.12) * 38],
        ],
      },
    ],
    { wide: 9, pace: 46, isNight: true }
  );
};

/** Over the top of everything, once round, with a loop in it. */
const coasterRide = () =>
  makeRide(
    "loop",
    [-52, 0.4, 124],
    Math.PI,
    [
      {
        to: [
          [-76, 5, 121],
          [-102, 18, 108],
          [-124, 32, 78],
          [-130, 41, 40],
          [-126, 45, 0],
          [-112, 47, -34],
          [-86, 50, -46],
          [-56, 46, -38],
          [-34, 38, -34],
          [-14, 34, -33],
        ],
      },
      { loop: 14, side: 12 },
      {
        to: [
          [14, 34, -22],
          [48, 38, -24],
          [84, 36, -12],
          [104, 32, 14],
          [106, 29, 42],
          [96, 27, 66],
          [68, 25, 76],
          [38, 22, 84],
          [14, 14, 98],
          [-8, 4, 108],
          [-24, 0.4, 110],
        ],
      },
    ],
    { wide: 9, pace: 74, isNight: true }
  );

const arch = (n: LevelArch["n"], x: number, z: number): LevelArch => ({
  n,
  x,
  z,
  yaw: Math.atan2(z, x),
});
export const FAIR_ARCHES: readonly LevelArch[] = [
  arch(1, -40, -44),
  arch(2, 18, -72),
  arch(3, 76, -56),
  arch(4, 96, 22),
  arch(5, 54, 78),
  arch(6, -16, 84),
];

function solids(): Solid[] {
  const { x: wx, z: wz } = BIG_WHEEL;
  const post = (x: number, z: number, r = 1.4, h = 26) => ({ x, z, r, h });
  const { x: hx, z: hz } = HOUSE;
  const { x: mx, z: mz } = MACHINE;
  const { x: px, z: pz } = PAVILION;
  // The feet of the wheel: it faces the middle.
  const s = Math.SQRT1_2;
  return [
    { x: HELTER.x, z: HELTER.z, r: HELTER.r, h: HELTER.high },
    { x: CAROUSEL.x, z: CAROUSEL.z, r: 7, h: 30 },
    ...[-24, 24].flatMap((k) =>
      [-9, 9].map((o) => post(wx + s * k + s * o, wz + s * k - s * o, 3, 40))
    ),
    ...wall(hx, hz - 24, hx, hz + 24, 11, 40),
    ...wall(mx - 9, mz + 2, mx + 9, mz - 4, 9, 46),
    ...wall(px - 22, pz - 6, px + 22, pz - 6, 9, 22),
    { x: STRIKER.x, z: STRIKER.z, r: 5, h: 50 },
    ...LAMPS.map(([x, z]) => post(x, z)),
    ...AVENUE.map(([x, z]) => post(x, z)),
    ...[
      [-14, -5],
      [-14, 5],
    ].map(([a, b]) => post(CASTLE.x + a, CASTLE.z + b * 1.6, 3.4, 12)),
  ];
}

export function fairWorld(seed: number): FairWorld {
  const roll = dice(seed);
  const horses: Put[] = Array.from({ length: CAROUSEL.horses }, (_, i) => ({
    id: ["horse", "horse2", "goldhorse"][i === 0 ? 2 : i % 2],
    x: 0,
    z: 0,
    y: CAROUSEL.y,
    r: 2.4,
    h: 10,
    n: (i / CAROUSEL.horses) * TURN,
  }));
  return makeFair({
    show: { kind: "place", turn: 0, puck: 0, puckV: 0, dark: -1 },
    start: { x: -76, z: 0, yaw: 0 },
    shape: () => 0,
    half: 240,
    cell: 12,
    edge: FAIR_EDGE,
    decks: [
      {
        x: CAROUSEL.x,
        z: CAROUSEL.z,
        long: CAROUSEL.r * 2,
        wide: 0,
        y: CAROUSEL.y,
        isRound: true,
        kind: "carousel",
      },
    ],
    solids: solids(),
    ramps: [
      { x: -10, z: 56, yaw: 0.5, long: 20, wide: 12, high: 6 },
      { x: 62, z: -28, yaw: -2.5, long: 20, wide: 12, high: 7 },
    ],
    tramps: [{ x: CASTLE.x, z: CASTLE.z, r: CASTLE.r, high: CASTLE.high }],
    rides: [coasterRide(), slideRide()],
    things: STALLS.map((o) => ({ ...o, r: 7, h: 14 })),
    movers: horses,
    sets: [
      { set: SETS.ducks(roll), x: 66, z: 8, yaw: 0 },
      { set: SETS.barrels(roll), x: -34, z: -108, yaw: -1.2 },
    ],
    arches: FAIR_ARCHES,
    doors: [{ to: "middle", x: -130, z: 0, yaw: Math.PI }],
    plinth: PUFFER,
    tune: "coral",
  });
}

export function fairStep(r: LandRun): void {
  const { q, d, world } = r;
  const s = showOf(world, "place");
  const { n } = q;
  // ---- The carousel, with her on it or not.
  const spin = 0.55 * STEP;
  s.turn += spin;
  const off = Math.hypot(d.x - CAROUSEL.x, d.z - CAROUSEL.z);
  if (!d.isAir && !d.ride && off < CAROUSEL.r) {
    carry(d, CAROUSEL.x, CAROUSEL.z, spin);
    n.on = (n.on ?? 0) + STEP;
    if (n.on > 1) r.say(WORDS.dizzy);
  } else n.on = 0;
  world.movers.forEach((o, i) => {
    const a = (o.n ?? 0) + s.turn;
    o.x = CAROUSEL.x + Math.cos(a) * CAROUSEL.at;
    o.z = CAROUSEL.z + Math.sin(a) * CAROUSEL.at;
    o.yaw = a + Math.PI / 2;
    o.y = CAROUSEL.y + 1.1 + Math.sin(q.t * 1.9 + i * 1.6);
  });
  striker(r, s);
  plug(r, s);
}

/** Try your strength: how hard she lands on it, or how fast she comes. */
function striker(r: LandRun, s: PlaceShow): void {
  const { q, d } = r;
  const { n } = q;
  const isOn =
    Math.hypot(d.x - HAMMER_PAD.x, d.z - HAMMER_PAD.z) < HAMMER_PAD.r &&
    d.y < 3;
  if (isOn && !n.pad && s.puck <= 0) {
    const hard = paceOf(d) / 78 + (d.isTurbo ? 0.3 : 0) + (n.fell ?? 0) / 60;
    s.puckV = Math.sqrt(clamp(hard, 0.25, 1.3) * 2 * 1.5);
    r.noise("bonk");
    n.rang = 0;
  }
  n.pad = isOn ? 1 : 0;
  n.fell = d.isAir ? Math.max(0, -d.vy) : (n.fell ?? 0) * 0.8;
  if (s.puckV === 0 && s.puck === 0) return;
  s.puckV -= 1.5 * STEP;
  s.puck += s.puckV * STEP;
  if (s.puck >= 1 && s.puckV > 0) {
    s.puck = 1;
    s.puckV = -0.2;
    n.rang = 1;
    r.noise("k-ding");
    r.yell("Ding!");
    r.say(WORDS.bell);
    r.puff("party", STRIKER.x, 48, STRIKER.z, 50);
  }
  if (s.puckV < 0 && !n.rang && s.puck > 0.05) {
    n.rang = 1;
    r.noise("nope");
    r.say(WORDS.puny);
  }
  if (s.puck <= 0) s.puck = s.puckV = 0;
}

/** Behind the claw machine, somebody left the switch. */
function plug(r: LandRun, s: PlaceShow): void {
  const { d, q } = r;
  const far = Math.hypot(d.x - SWITCH.x, d.z - SWITCH.z);
  if (s.dark < 0) {
    if (far > 20) q.n.off = 0;
    if (far > 9.5 || q.n.off) return;
    q.n.off = 1;
    s.dark = 0;
    r.noise("k-click");
    r.noise("backfire");
    r.say(WORDS.dark);
    return;
  }
  const was = s.dark;
  s.dark += STEP;
  if (was < DARK.out && s.dark >= DARK.out) {
    r.noise("k-tada");
    r.noise("fireworks");
    r.say(WORDS.light);
    r.yell("Ta-da!");
  }
  // Up they go, one after another.
  const beat = Math.floor((s.dark - DARK.out) * 4);
  if (s.dark > DARK.out && beat !== q.n.bang) {
    q.n.bang = beat;
    const a = beat * 1.9 + 0.6;
    r.puff(
      "party",
      20 + Math.cos(a) * 60,
      50 + 8 * (beat % 3),
      Math.sin(a) * 60,
      50
    );
  }
  if (s.dark > DARK.out + DARK.back) s.dark = -1;
}
