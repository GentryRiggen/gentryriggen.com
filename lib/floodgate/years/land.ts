/**
 * A valley nobody has seen, made from a number: the same number always gives
 * the same one. Its parts are always these, and where and how is rolled:
 * - a meadow at the top with hills round it, and narrows below: room for a dam;
 * - a river that winds down a plain it comes over when it is high;
 * - an old channel beside it, choked with sand at its mouth;
 * - a hollow for a pond, and places for houses, low ones and high ones.
 */
import { HALF } from "../grid";
import { KINDS } from "../things";
import {
  STUFF,
  type Ground,
  type Look,
  type ThingId,
  type ThingPut,
  type Valley,
} from "../types";
import { dice, noise, rolls } from "../valleys/noise";
import {
  banked,
  blendMax,
  carve,
  ease,
  grove,
  inside,
  mix,
  mound,
  path,
  steps,
  type Stop,
} from "../valleys/shaping";

/** Everything is this much smaller than in the four old valleys. */
export const SCALE = 0.72;

/** A place somebody may build on. */
export interface Plot {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  /** How far over the river's floor it stands. */
  readonly high: number;
}

export interface YearsLand {
  readonly valley: Valley;
  /** Lowest first: the first ones get wet first. */
  readonly plots: readonly Plot[];
  readonly pond: { readonly x: number; readonly z: number; readonly r: number };
  /** Where it stands if somebody asks for one, until it is put elsewhere. */
  readonly bridge: ThingPut;
  /** Where the river is at this z. */
  readonly riverX: (z: number) => number;
  readonly floorAt: (z: number) => number;
  /** Where the old channel is, below its mouth. */
  readonly oldX: (z: number) => number;
  /** Where the old channel leaves the river, and where it is open again. */
  readonly mouth: readonly [x: number, z: number][];
  readonly narrows: { readonly x: number; readonly z: number };
}

const GREEN: Look = {
  grass: 0x5f9438,
  dry: 0x9fa056,
  earth: 0x6b4a2f,
  rock: 0x8b857a,
  sand: 0xcdb27f,
  shallow: 0x7fc4b8,
  deep: 0x16505c,
  skyTop: 0x5d7f98,
  skyLow: 0xf0d3a2,
  sun: 0xffdca0,
  sunYaw: 3.47,
  sunHigh: 0.6,
};
const AUTUMN: Look = {
  ...GREEN,
  grass: 0x93892f,
  dry: 0xb98f45,
  earth: 0x5f3d2a,
  rock: 0x8c7f78,
  sand: 0xd3ad78,
  skyTop: 0x6a7593,
  skyLow: 0xf2c089,
  sun: 0xffcf92,
};
const MOOR: Look = {
  ...GREEN,
  grass: 0x4f8050,
  dry: 0x8b9468,
  earth: 0x4d3d34,
  rock: 0x6f7780,
  sand: 0xb9ab8c,
  shallow: 0x86bcc0,
  deep: 0x1b4357,
  skyTop: 0x4f6c86,
  skyLow: 0xdcd6c4,
  sun: 0xfff0d2,
};
/** Under snow, until the river has been. */
const WINTER: Look = {
  ...GREEN,
  grass: 0x8ea77a,
  dry: 0xf0f5fa,
  earth: 0x54443b,
  rock: 0x7f8b96,
  sand: 0xc4c6c2,
  shallow: 0x8cc3cf,
  deep: 0x1d4a63,
  skyTop: 0x6b86a0,
  skyLow: 0xe6dcd6,
  sun: 0xffead2,
};
const DESERT: Look = {
  ...GREEN,
  grass: 0x6f9a45,
  dry: 0xd09a5c,
  earth: 0x8a4a2c,
  rock: 0xa8593a,
  sand: 0xe2bd84,
  shallow: 0x7fc9b4,
  deep: 0x17586a,
  skyTop: 0x5f86a0,
  skyLow: 0xf6cf9a,
  sun: 0xffe2a8,
};
/** What a valley is dressed in, and what grows there. */
interface Dress {
  readonly look: Look;
  readonly pine: ThingId;
  readonly oak: ThingId;
}
const DRESSES: readonly Dress[] = [
  { look: GREEN, pine: "pine", oak: "oak" },
  { look: WINTER, pine: "pine", oak: "pine" },
  { look: DESERT, pine: "cactus", oak: "palm" },
  { look: AUTUMN, pine: "pine", oak: "oak" },
  { look: MOOR, pine: "pine", oak: "oak" },
];

const FIRST = [
  "Alder",
  "Otter",
  "Bramble",
  "Heron",
  "Willow",
  "Pebble",
  "Kettle",
  "Mallow",
  "Duck",
  "Fern",
  "Copper",
  "Puddle",
  "Thistle",
  "Badger",
  "Clover",
  "Rook",
] as const;
const LAST = [
  "Bottom",
  "Bend",
  "Ford",
  "Hollow",
  "End",
  "Green",
  "Reach",
  "Mill",
  "Wash",
  "Side",
] as const;

/** From the seed alone, so the title needn't make the land to say it. */
export function nameOf(seed: number): string {
  const roll = dice(seed * 31 + 5);
  const first = FIRST[Math.floor(roll() * FIRST.length)];
  return `${first} ${LAST[Math.floor(roll() * LAST.length)]}`;
}

/** The river's floor, from the gate to the edge in front. */
function floorAt(z: number): number {
  if (z < -52) return 16.8;
  if (z < -24) return mix(16.8, 15.4, (z + 52) / 28);
  if (z < -8) return mix(15.4, 10.4, ease(-24, -8, z));
  return mix(10.4, 2.6, (z + 8) / (HALF + 8));
}

const NARROWS_Z = -21;

export function makeLand(seed: number): YearsLand {
  const roll = dice(seed * 17 + 3);
  const dress = DRESSES[seed % DRESSES.length];
  const between = (a: number, b: number) => mix(a, b, roll());
  const side = roll() < 0.5 ? -1 : 1;

  // ---- The river, and the old way beside it
  const swing = between(9, 15);
  const long = between(0.052, 0.075);
  const turn = between(0, Math.PI * 2);
  const gateX = between(-12, 12);
  const winding = (z: number): number =>
    Math.sin(turn + z * long) * swing +
    Math.sin(turn * 2.3 + z * long * 2.1) * swing * 0.25 -
    side * 5;
  const riverX = (z: number): number =>
    mix(gateX, winding(z), ease(-58, -30, z));
  const narrowsX = riverX(NARROWS_Z);

  const stops: Stop[] = [
    [gateX, -68, 24, 2.4, 3],
    [gateX, -60.5, 23, 2.4, 3],
    [gateX, -57.5, 16.9, 2.4, 3],
  ];
  for (let z = -50; z <= 68; z += 7) {
    const isNarrow = Math.abs(z - NARROWS_Z) < 5;
    stops.push([
      riverX(z),
      z,
      floorAt(z),
      isNarrow ? 1.5 : between(1.5, 2.1),
      isNarrow ? 1.6 : between(2, 2.8),
    ]);
  }
  const river = path(stops);

  const mouthZ = between(-9, -4);
  const reach = between(21, 27);
  const oldX = (z: number): number =>
    riverX(z) + side * reach * ease(mouthZ - 2, mouthZ + 20, z);
  const old: Stop[] = [];
  for (let z = mouthZ; z <= 68; z += 8)
    old.push([oldX(z), z, floorAt(z) + 0.75, 1.5, 2.6]);
  const channel = path(old);
  const plugAt: readonly [number, number] = [
    (riverX(mouthZ + 5) + oldX(mouthZ + 5)) / 2 + side * 2,
    mouthZ + 4.5,
  ];

  // The pond lies on the other side of the river, a little way off.
  const pondZ = between(8, 34);
  const pond = {
    x: riverX(pondZ) - side * between(13, 17),
    z: pondZ,
    r: 3.6,
  };
  const pondFloor = floorAt(pondZ) + 0.3;

  // ---- Where houses may stand
  const plots: Plot[] = [];
  const offRiver = (x: number, z: number) => river(x, z).d;
  const isFree = (x: number, z: number, room: number): boolean =>
    Math.abs(x) < 52 &&
    offRiver(x, z) > 5.6 &&
    channel(x, z).d > 5 &&
    Math.hypot(x - pond.x, z - pond.z) > pond.r + 5 &&
    plots.every((p) => Math.hypot(p.x - x, p.z - z) >= room);
  /** Over the river's floor: the lowest lie beside it. */
  const highOf = (off: number): number =>
    off < 10 ? 1.6 : off < 17 ? 2.3 : off < 25 ? 3.8 : 6.2;
  const bands = [
    [6.2, 9, 4],
    [10.5, 16, 5],
    [17.5, 24, 3],
    [26, 36, 2],
  ] as const;
  for (const [from, to, many] of bands) {
    let made = 0;
    for (let tries = 0; tries < 300 && made < many; tries++) {
      const z = between(0, 50);
      const off = between(from, to) * (roll() < 0.5 ? -1 : 1);
      const x = riverX(z) + off;
      if (!isFree(x, z, 7)) continue;
      made++;
      plots.push({
        x,
        z,
        yaw: Math.atan2(riverX(z) - x, 6) + between(-0.5, 0.5),
        high: highOf(offRiver(x, z)),
      });
    }
  }

  // ---- The ground
  const s1 = seed % 997;
  const hillsAt = [-1, 1].map((w) => ({
    x: w * between(46, 60),
    z: between(-30, 40),
    r: between(20, 30),
    high: between(5, 11),
  }));

  function shape(x: number, z: number): Ground {
    const soft = rolls(x, z, 30, 3, s1 + 11);
    const fine = rolls(x, z, 6, 3, s1 + 23);
    const wild = rolls(x, z, 13, 3, s1 + 31);
    const r = river(x, z);
    const c = channel(x, z);
    const off = Math.abs(x - riverX(z));
    const low = floorAt(z);

    // The plain, and broad terraces away from the river.
    let y = low + 1.4 + soft * 0.45;
    y += 2.6 * ease(15, 27, off + wild * 3);
    y += 4.5 * ease(30, 46, off + wild * 4);
    y = mix(y, steps(y + wild * 0.3, 1.6, 0.55), 0.55 * ease(12, 20, off));
    for (const h of hillsAt)
      y += h.high * ease(0, 0.9, mound(x, z, h.x, h.z, h.r));

    // The meadow at the top, walled in, and the narrows that let it out.
    const inMeadow = ease(-16, -24, z);
    const wx = x + wild * 3;
    const wz = z + wild * 2.4;
    const meadow = 17.3 + soft * 0.5;
    y = mix(y, meadow, inMeadow);
    let hill = 24.5 * ease(20, 31, Math.abs(wx - riverX(Math.min(z, -24))));
    hill = Math.max(hill * ease(-4, -16, wz), 0);
    const ridge = 1 - ease(3.4, 7.6, Math.abs(wz - NARROWS_Z));
    hill = Math.max(hill, mix(0, 22.6 + soft, ridge));
    hill = Math.max(hill, 25 * ease(-49, -55, wz));
    const foot = y;
    if (hill > y) {
      const over = hill - y;
      const ledge = y + steps(over + wild * 0.5, 2.3, 0.45);
      y = mix(hill, ledge, ease(0.5, 2, over) * 0.85);
    }
    const rise = y - foot;

    y = banked(y, r, z < -24 ? 1.5 : 1.25, 5);
    y = carve(y, c);
    const plug = ease(0.1, 0.6, mound(x, z, plugAt[0], plugAt[1], 9, 7));
    y = mix(y, Math.max(y, floorAt(mouthZ + 4) + 1.75), plug);
    const hollow = inside(x, z, pond.x, pond.z, pond.r * 0.7, 2.6);
    y = mix(y, pondFloor, hollow);
    for (const p of plots) {
      const near = Math.hypot(x - p.x, z - p.z);
      if (near > 7) continue;
      y = mix(y, floorAt(p.z) + p.high, 1 - ease(2.4, 6.2, near));
    }
    y = carve(y, r);

    const inBed = 1 - ease(r.wide * 0.8, r.wide + r.bank * 0.45, r.d);
    const inOld = c.d < c.wide * 1.25;
    const steep = ease(1.2, 3, rise);
    const isLow = inOld || inBed > 0.45 || hollow > 0.5;
    y += fine * mix(0.1, 0.5, steep) * (isLow ? 0.3 : 1);
    y = blendMax(y, low - 0.2, 0.3);

    const isTop = rise > 4 && noise(x / 7, z / 7, s1 + 41) > -0.2 && wild > 0;
    // The sill of the narrows is rock, so that no flood digs itself in there.
    const isSill = Math.abs(z - NARROWS_Z) < 5 && r.d < r.wide + 2.5;
    const isRock = isSill || (!isLow && steep > 0.55 && !isTop);
    const isSand = !isRock && isLow;
    return {
      ground: y,
      bed: Math.max(-11, y - 5),
      hard: isRock ? 0.93 : isSand ? 0.5 : 0.62,
      stuff: isRock ? STUFF.rock : isSand ? STUFF.sand : STUFF.grass,
    };
  }

  // ---- What stands about
  const bridgeZ = between(20, 30);
  const bridge: ThingPut = {
    kind: "bridge",
    x: riverX(bridgeZ),
    z: bridgeZ,
    yaw: -Math.atan((riverX(bridgeZ + 2) - riverX(bridgeZ - 2)) / 4),
    size: 0.95,
  };
  const { pine, oak } = dress;
  const isOff = ({ kind, x, z, size = 1 }: ThingPut): boolean => {
    const room = KINDS[kind].r * size;
    return (
      Math.abs(x) < 61 &&
      Math.abs(z) < 61 &&
      offRiver(x, z) > 4.4 + room &&
      channel(x, z).d > 3 + room &&
      Math.hypot(x - pond.x, z - pond.z) > pond.r + 2 + room &&
      plots.every((p) => Math.hypot(p.x - x, p.z - z) > 3.4 + room)
    );
  };
  const wood = (
    kinds: readonly ThingId[],
    x: number,
    z: number,
    spread: number,
    many: number
  ): ThingPut[] =>
    grove(kinds, x, z, spread, many, Math.floor(roll() * 9999), 2.6)
      .map((p) => ({ ...p, size: (p.size ?? 1) * 0.78 }))
      .filter(isOff);
  const things: ThingPut[] = [
    ...wood([pine], -48, -46, 13, 12),
    ...wood([pine], 48, -46, 13, 12),
    ...wood([pine, "bush"], narrowsX - 17, NARROWS_Z, 7, 6),
    ...wood([pine, "bush"], narrowsX + 17, NARROWS_Z, 7, 6),
    ...hillsAt.flatMap((h) =>
      wood([oak, pine, "bush"], h.x, h.z, h.r * 0.6, 9)
    ),
    ...wood([oak, "bush"], between(-40, 40), between(0, 20), 10, 5),
    ...wood([oak, "bush"], between(-40, 40), between(35, 55), 10, 6),
    ...wood(["bush", "boulder"], between(-30, 30), between(0, 50), 24, 8),
  ];

  const town = { x: riverX(24), z: 22, r: 14 };
  const valley: Valley = {
    id: "creek",
    name: nameOf(seed),
    shape,
    look: dress.look,
    sources: [{ kind: "water", x: gateX, z: -55.5, r: 2.4, rate: 42 }],
    sea: null,
    goals: [],
    finds: [],
    things,
    gate: { x: gateX, z: -58, yaw: 0 },
    view: { yaw: side * 0.16, pitch: 0.82, far: 172, x: 0, z: 4 },
    town,
    scale: SCALE,
  };
  return {
    valley,
    plots: [...plots].sort((a, b) => a.high - b.high || a.z - b.z),
    pond,
    bridge,
    riverX,
    floorAt,
    oldX,
    mouth: [
      [riverX(mouthZ + 1), mouthZ + 1],
      [oldX(mouthZ + 12), mouthZ + 12],
    ],
    narrows: { x: narrowsX, z: NARROWS_Z },
  };
}
