import type { FunId } from "./cars";
import type { Pad, Spout, Tramp } from "./drive";
import { FAR, FAR_IDS, type FarId } from "./far/places";
import { hidePieces, type PiecePut } from "./far/pieces";
import { makeGround } from "./ground";
import { SEA_IDS, type SeaId, type SecretId } from "./ids";
import { FOOTPRINTS } from "./landmarks";
import {
  clamp,
  dice,
  lerp,
  noise,
  shuffled,
  smooth,
  TURN,
  type Dice,
} from "./math";
import {
  BOWL,
  middleOf,
  OPEN_EDGE,
  openShape,
  PEAK,
  REGION_IDS,
  regionAt,
  isFar,
  roundOf,
  VOLCANO,
  WHOOPS,
  type RegionId,
} from "./regions";
import { makeRide, type Ride } from "./rides";
import {
  bakeRoad,
  nearRoad,
  curveAt,
  evened,
  ROAD,
  theRoad,
  wayAt,
  type Road,
  type RoadMap,
} from "./road";
import { HOLE_R, HOME, SEAS, type Mark, type PropLot } from "./seas";
import type { Ramp, Solid } from "./shapes";
import { dockSolids, layDock, ringOf, YARD, type Dock } from "./titanic/dock";
import type { ToySet } from "./toybox";
import { PINS, SET_IDS, SETS } from "./toysets";
import {
  breakable,
  DRIFT,
  KICKER,
  reachOf,
  squares,
  stand,
  type PlacedMark,
  type PlacedProp,
  type World,
} from "./world";

/**
 * The open sea bed: six places joined up, with open sand between one thing
 * and the next. The big things are always where they were; the small ones are
 * somewhere else every time. There used to be three times as many ("way too
 * chaotic"): what is dealt here is scarce, and stands well apart (`ROOM`), so
 * whatever she sees she can pick out, aim for and get to.
 */
export interface FunPut {
  id: FunId;
  x: number;
  /** Over the ground there. */
  up: number;
  z: number;
  yaw: number;
}
export interface Hoop {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export interface Board {
  sea: SeaId;
  x: number;
  z: number;
  yaw: number;
}
export interface OpenBits {
  rides: readonly Ride[];
  tramps: readonly Tramp[];
  funs: readonly FunPut[];
  sets: readonly ToySet[];
  hoops: readonly Hoop[];
  /** Mystery boxes turn up at some of these. */
  spots: readonly { x: number; z: number }[];
  boards: readonly Board[];
  /** A door, on its own: the way to the lands. */
  door: { x: number; z: number; yaw: number };
  /** Over the ways in, with a name on. */
  arches: readonly { region: RegionId; x: number; z: number; yaw: number }[];
  pools: readonly { x: number; z: number; r: number }[];
  /** The very big ramps. */
  megas: readonly Ramp[];
  /** Where the Titanic is mended (titanic/). */
  dock: Dock;
  /** Up here is where the map puts her down. */
  doors: Readonly<Record<RegionId, { x: number; z: number; yaw: number }>>;
  /** The sand road (road.ts), how it lies on the ground's own grid, and
   *  the pearls along it. */
  road: Road;
  roadMap: RoadMap;
  roadPearls: readonly { x: number; z: number }[];
  /** The cars that are earned, in pieces (far/pieces.ts). */
  pieces: readonly PiecePut[];
}

/** Near the start, off to the side: a door and nothing else. */
const LAND_DOOR = { x: 238, z: 46, yaw: 2.5 } as const;

/** From one thing worth driving to, to the next that is dealt. */
const ROOM = 125;
/** How many of each are dealt, in the first ring and then in the far one. */
const DEALT = {
  /** Ramps, with the ones that never move and the road's. */
  ramps: [34, 34],
  lanes: [1, 1],
  goals: [1, 1],
  tramps: [5, 7],
  pads: [6, 6],
  spots: [24, 30],
} as const;
/** The first ring, and all that is further out: from where to where. */
const BANDS = [
  [60, 935],
  [1010, OPEN_EDGE - 95],
] as const;
/** Rocks and plants grow in gardens: how many a place has, and how wide. */
const GARDENS = 6;
const GARDEN_R = 62;
/** How much of what a sea's own list says: what bursts is worth more here
 *  than what only stands about. */
const GROWN = { smash: 0.75, soft: 0.25 } as const;

const CELL = 5;
const HALF = 1690;
const GRID = {
  nx: (HALF * 2) / CELL + 1,
  nz: (HALF * 2) / CELL + 1,
  cell: CELL,
  x0: -HALF,
  z0: -HALF,
} as const;

/** The road never moves: laid on the ground's grid once. */
let laid: RoadMap | null = null;
/** How far to the side of the road's middle a ramp or a pad lies: each in
 *  the right-hand lane of whoever it is for, and room to pass on the left. */
const LANE = 8.5;

/** `far` out from the middle of the ring's place, `side` along the ring. */
const place = (id: RegionId, far: number, side: number) => {
  const m = middleOf(id);
  const a = roundOf(id);
  return {
    x: m.x + far * Math.cos(a) - side * Math.sin(a),
    z: m.z + far * Math.sin(a) + side * Math.cos(a),
  };
};
type P3 = [x: number, y: number, z: number];

interface Flat extends Claim {
  y?: number;
}
/** The tracks: where they start, and the shape of them. */
function layRides(): { rides: Ride[]; flats: Flat[] } {
  const flats: Flat[] = [];
  const at = (x: number, z: number, up = 0): P3 => [x, openShape(x, z) + up, z];
  const rides: Ride[] = [];

  /** Loops in a row, on a floor made flat for them. */
  const loops = (
    x: number,
    z: number,
    yaw: number,
    sizes: readonly number[],
    side: number,
    isNight = false
  ) => {
    const y = openShape(x, z);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const p = (u: number, w: number): P3 => [
      x + c * u - s * w,
      y,
      z + s * u + c * w,
    ];
    let u = 0;
    let w = 0;
    const pieces: Parameters<typeof makeRide>[3][number][] = [];
    for (const r of sizes) {
      u += r + 5;
      pieces.push({ to: [p(u, w)] }, { loop: r, side });
      w += side;
    }
    u += 26;
    pieces.push({ to: [p(u, w)] });
    rides.push(
      makeRide("loop", [x, y, z], yaw, pieces, { pace: 66, wide: 12, isNight })
    );
    for (let k = -10; k < u + 20; k += 22) {
      const [fx, , fz] = p(k, w / 2);
      flats.push({ x: fx, z: fz, r: 24 + Math.abs(w) / 2, y });
    }
  };
  loops(178, 8, Math.PI, [20], 13);
  const st = middleOf("stunt");
  loops(st.x - 190, -96, 0, [20, 27, 20], 13);
  const lake = place("ice", -70, -60);
  loops(lake.x, lake.z, roundOf("ice") + 1.2, [24], 14);
  const deep = place("trench", -60, 20);
  loops(deep.x, deep.z, roundOf("trench") + 0.5, [18, 24], 13, true);

  const slide = (
    x: number,
    z: number,
    yaw: number,
    pieces: Parameters<typeof makeRide>[3],
    more: Parameters<typeof makeRide>[4] = {},
    flat = 26
  ) => {
    rides.push(makeRide("slide", at(x, z), yaw, pieces, more));
    flats.push({ x, z, r: flat });
  };
  // Round the stunt park the long way, over on its back once.
  {
    const o = (dx: number, dz: number, up: number) =>
      at(st.x + dx, st.z + dz, up);
    slide(st.x - 200, 92, 0, [
      { to: [o(-150, 92, 10), o(-95, 92, 26)] },
      { screw: 120, r: 13 },
      { to: [o(80, 92, 34), o(150, 80, 30), o(196, 20, 26), o(170, -40, 14)] },
      { screw: 90, r: 10 },
      { to: [o(20, -44, 8), o(-20, -44, 2.5)] },
    ]);
  }
  // From the lip of the volcano down to Coral Bay.
  {
    const a = roundOf("smokers") + Math.PI;
    const v = (far: number, side: number): [number, number] => [
      VOLCANO.x + Math.cos(a) * far - Math.sin(a) * side,
      VOLCANO.z + Math.sin(a) * far + Math.cos(a) * side,
    ];
    const drop = (far: number, side: number, y: number): P3 => {
      const [x, z] = v(far, side);
      return [x, Math.max(y, openShape(x, z) + 7), z];
    };
    // Where the road comes out on top; once round the lip, and away.
    const rim = (deg: number, r: number, y: number): P3 => {
      const t = (deg * Math.PI) / 180;
      return [VOLCANO.x + Math.cos(t) * r, y, VOLCANO.z + Math.sin(t) * r];
    };
    const [x0, , z0] = rim(98, VOLCANO.rim + 5, 0);
    const y0 = openShape(x0, z0);
    slide(
      x0,
      z0,
      (188 * Math.PI) / 180,
      [
        {
          to: [
            rim(135, 40, y0 + 3),
            rim(172, 44, y0 + 7),
            rim(212, 46, y0 + 8),
            rim(252, 48, y0 + 5),
            rim(290, 56, y0 - 1),
            drop(92, 12, y0 - 11),
            drop(140, 30, 70),
            drop(190, 8, 60),
            drop(240, -34, 50),
            drop(290, -16, 41),
            drop(335, 24, 35),
            drop(375, 20, 30),
          ],
        },
      ],
      {},
      9
    );
  }
  // Down the snowy hill in a bobsleigh run.
  {
    const a = roundOf("ice") + Math.PI;
    const v = (far: number, side: number): [number, number] => [
      PEAK.x + Math.cos(a) * far - Math.sin(a) * side,
      PEAK.z + Math.sin(a) * far + Math.cos(a) * side,
    ];
    const y0 = openShape(...v(6, -8));
    const drop = (far: number, side: number, y: number): P3 => {
      const [x, z] = v(far, side);
      return [x, Math.max(y, openShape(x, z) + 6), z];
    };
    slide(
      ...v(6, -8),
      a - 1.1,
      [
        {
          to: [
            drop(26, -50, y0 - 7),
            drop(70, -78, 66),
            drop(112, -52, 54),
            drop(138, -92, 44),
            drop(180, -104, 34),
            drop(215, -66, 24),
            drop(250, -78, 17),
          ],
        },
      ],
      { pace: 70 },
      12
    );
  }
  // Over the ship graveyard, up where the gulls would be.
  {
    const w = (far: number, side: number, up: number): P3 => {
      const p = place("wrecks", far, side);
      return at(p.x, p.z, up);
    };
    const m = place("wrecks", -215, -70);
    slide(m.x, m.z, roundOf("wrecks"), [
      {
        to: [
          w(-170, -70, 9),
          w(-110, -62, 26),
          w(-50, -30, 40),
          w(10, -14, 32),
        ],
      },
      { screw: 120, r: 12 },
      {
        to: [
          w(180, 0, 36),
          w(222, 50, 30),
          w(200, 120, 20),
          w(130, 150, 8),
          w(80, 152, 2.5),
        ],
      },
    ]);
  }
  // A shining road through the dark, down into the trench and out of it.
  {
    const w = (far: number, side: number, up: number): P3 => {
      const p = place("trench", far, side);
      return at(p.x, p.z, up);
    };
    const m = place("trench", -285, 84);
    slide(
      m.x,
      m.z,
      roundOf("trench"),
      [
        {
          to: [
            w(-245, 86, 7),
            w(-190, 92, 14),
            w(-110, 110, 22),
            w(-50, 150, 26),
            w(20, 175, 34),
            w(90, 150, 40),
          ],
        },
        { loop: 17, side: -13 },
        {
          to: [
            w(150, 100, 30),
            w(180, 40, 22),
            w(170, -30, 14),
            w(140, -80, 2.5),
          ],
        },
      ],
      { isNight: true }
    );
  }

  const cannon = (x: number, z: number, yaw: number, shot = 96) => {
    const y = openShape(x, z);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const p = (u: number, h: number): P3 => [x + c * u, y + h, z + s * u];
    rides.push(
      makeRide(
        "cannon",
        p(-16, 0),
        yaw,
        [{ to: [p(-6, 1.6), p(0, 5.6), p(6, 11.6), p(14, 19.6)] }],
        { shot, wide: 10 }
      )
    );
    flats.push({ x, z, r: 30 });
  };
  cannon(st.x + 215, -160, 2.65, 100);
  // Off the hill and right across the bay.
  cannon(215, -120, 2.75, 124);
  for (const [id, far, side, turn, shot] of [
    ["wrecks", 250, -120, 2.7, 118],
    ["smokers", -235, 130, 0.35, 108],
    ["ice", -240, 120, -0.2, 112],
    ["trench", 235, 110, 3.6, 118],
  ] as const) {
    const p = place(id, far, side);
    cannon(p.x, p.z, roundOf(id) + turn, shot);
  }
  for (const id of FAR_IDS) {
    const { loops: row, cannon: gun } = FAR[id];
    const a = roundOf(id);
    if (row) {
      const p = place(id, row.at[0], row.at[1]);
      loops(p.x, p.z, a + row.at[2], row.sizes, 13);
    }
    if (gun) {
      const p = place(id, gun[0], gun[1]);
      cannon(p.x, p.z, a + gun[2], 116);
    }
  }
  return { rides, flats };
}

type Based<T> = T & { foot: number };
interface Claim {
  x: number;
  z: number;
  r: number;
}

/** What is taken already, in squares so that asking is quick. */
function claims() {
  const S = 80;
  const map = new Map<string, Claim[]>();
  const add = (x: number, z: number, r: number) => {
    const c = { x, z, r };
    const d = r + 60;
    for (let i = Math.floor((x - d) / S); i <= (x + d) / S; i += 1)
      for (let j = Math.floor((z - d) / S); j <= (z + d) / S; j += 1) {
        const key = `${i},${j}`;
        const list = map.get(key);
        if (list) list.push(c);
        else map.set(key, [c]);
      }
  };
  /** Nothing within `d` (60 at most) of there. */
  const isFree = (x: number, z: number, d: number) =>
    Math.hypot(x, z) < OPEN_EDGE - 75 - Math.min(50, d) &&
    (map.get(`${Math.floor(x / S)},${Math.floor(z / S)}`) ?? []).every(
      (c) => Math.hypot(x - c.x, z - c.z) > c.r + d
    );
  /** A run up to a ramp, or where it lets go of her. */
  const line = (
    x: number,
    z: number,
    yaw: number,
    a: number,
    b: number,
    r: number
  ) => {
    for (let u = a; u <= b; u += r)
      add(x + Math.cos(yaw) * u, z + Math.sin(yaw) * u, r);
  };
  return { add, isFree, line };
}

/** Which props grow where: each place has its own, the park a few of each. */
const PARK_LOTS: readonly PropLot[] = [
  { id: "crate", n: 26, size: [0.8, 1.4], solid: 1.3 },
  { id: "barrel", n: 26, size: [0.8, 1.2], solid: 1.1 },
  { id: "tubesponge", n: 40, size: [0.8, 1.6] },
  { id: "starfish", n: 50, size: [0.8, 1.6] },
  { id: "shells", n: 40, size: [0.8, 1.6] },
];

export function makeOpen(seed: number): World {
  const roll = dice(seed);
  const taken = claims();
  const { rides, flats } = layRides();
  // The rides' own ground stays as high as their tracks were laid for,
  // however near the sand road comes.
  const levels: (Claim & { y?: number })[] = flats.map((f) => ({
    ...f,
    y: f.y ?? openShape(f.x, f.z),
  }));
  taken.add(0, 0, HOLE_R + 26);
  taken.add(HOME.x, HOME.z, FOOTPRINTS.lighthouse.r + 4);
  taken.line(HOME.x, HOME.z, Math.PI, 40, 150, 16);
  taken.add(VOLCANO.x, VOLCANO.z, VOLCANO.r - 6);
  taken.add(PEAK.x, PEAK.z, 66);
  taken.add(BOWL.x, BOWL.z, BOWL.r + 4);
  for (let u = -WHOOPS.long / 2 - 30; u <= WHOOPS.long / 2 + 40; u += 24)
    taken.add(WHOOPS.x + u, WHOOPS.z, WHOOPS.wide / 2 + 4);
  for (const f of flats) taken.add(f.x, f.z, f.r * 0.8);
  for (const r of rides) {
    taken.line(r.mouth.x, r.mouth.z, r.mouth.yaw, -48, 0, 11);
    const { path: p } = r;
    for (let i = 0; i < p.n; i += 7) {
      const x = p.at[i * 3];
      const z = p.at[i * 3 + 2];
      if (p.at[i * 3 + 1] - openShape(x, z) < 34) taken.add(x, z, 11);
    }
    if (r.shot) continue;
    const e = (p.n - 1) * 3;
    taken.line(
      p.at[e],
      p.at[e + 2],
      Math.atan2(p.way[e + 2], p.way[e]),
      0,
      70,
      13
    );
  }

  // ---- The big things

  const marks: Mark[] = [];
  const firstOf: Partial<Record<SeaId, number>> = {};
  const doors = {} as Record<RegionId, { x: number; z: number; yaw: number }>;
  const arches: OpenBits["arches"][number][] = [];
  const boards: Board[] = [];
  for (const id of REGION_IDS) {
    if (id === "coral") {
      doors.coral = { x: HOME.x - 34, z: 0, yaw: Math.PI };
      boards.push({ sea: "coral", x: 262, z: -48, yaw: 2.6 });
      taken.add(262, -48, 16);
      taken.add(LAND_DOOR.x, LAND_DOOR.z, 24);
      levels.push({ x: LAND_DOOR.x, z: LAND_DOOR.z, r: 18 });
      continue;
    }
    const a = roundOf(id);
    const door = place(id, isFar(id) ? -200 : -262, 0);
    doors[id] = { ...door, yaw: a };
    // The way in stays open.
    taken.line(door.x, door.z, a, -60, 60, 24);
    if (id !== "stunt" && !isFar(id)) {
      const b = place(id, -238, 40);
      boards.push({ sea: id, ...b, yaw: a + Math.PI });
      taken.add(b.x, b.z, 16);
    }
    const gate = place(id, isFar(id) ? -125 : id === "stunt" ? -205 : -246, 0);
    arches.push({ region: id, ...gate, yaw: a });
    // The sand road goes through most of them, and is level enough across.
    if (!nearRoad(theRoad(), gate.x, gate.z, 30))
      levels.push({ ...gate, r: 24 });
  }
  marks.push({ id: "lighthouse", x: HOME.x, z: HOME.z, yaw: Math.PI });
  const stands = (id: FarId): Mark[] =>
    FAR[id].marks.map(([mark, far, side, yaw]) => {
      const p = place(id, far, side);
      const m = middleOf(id);
      return {
        id: mark,
        x: p.x - m.x,
        z: p.z - m.z,
        yaw: roundOf(id) + yaw,
      };
    });
  for (const id of [...SEA_IDS, ...FAR_IDS]) {
    if (!isFar(id)) firstOf[id] = marks.length;
    const m = middleOf(id);
    for (const k of isFar(id) ? stands(id) : SEAS[id].marks) {
      const r = reachOf(k);
      let best = { x: m.x + k.x, z: m.z + k.z };
      // As near its own place as there is room.
      search: for (let far = 0; far < 260; far += 14)
        for (let i = 0; i < (far ? 14 : 1); i += 1) {
          const t = (i / 14) * TURN + far;
          const x = m.x + k.x + Math.cos(t) * far;
          const z = m.z + k.z + Math.sin(t) * far;
          if (regionAt(x, z) !== id || !taken.isFree(x, z, r + 4)) continue;
          best = { x, z };
          break search;
        }
      marks.push({ ...k, ...best });
      taken.add(best.x, best.z, r + 3);
      levels.push({ ...best, r });
    }
  }
  levels.push({ x: HOME.x, z: HOME.z, r: FOOTPRINTS.lighthouse.r });
  // The shipyard, between the liner's two old halves.
  const dock = layDock(
    marks.find((m) => m.id === "linerstern")!,
    marks.find((m) => m.id === "linerbow")!,
    taken.isFree
  );
  {
    const ring = ringOf(dock);
    const y = openShape(dock.x, dock.z);
    taken.add(dock.x, dock.z, YARD.r);
    taken.add(ring.x, ring.z, YARD.clear);
    levels.push({ ...dock, r: YARD.r, y }, { ...ring, r: YARD.clear, y });
  }

  for (const id of FAR_IDS) {
    for (const [far, side, yaw] of FAR[id].pads) {
      const p = place(id, far, side);
      taken.line(p.x, p.z, roundOf(id) + yaw, -40, 60, 18);
    }
    for (const w of FAR[id].rows ?? [])
      for (let u = 0; u <= 1; u += 0.05) {
        const p = place(
          id,
          lerp(w.from[0], w.to[0], u),
          lerp(w.from[1], w.to[1], u)
        );
        taken.add(p.x, p.z, 8);
      }
  }

  /** Everything worth driving to, so far. */
  const standing: { x: number; z: number }[] = [
    ...marks,
    ...boards,
    ...rides.map((r) => r.mouth),
    LAND_DOOR,
    BOWL,
    dock,
  ];
  const hasRoom = (x: number, z: number, room: number) =>
    standing.every((s) => Math.hypot(s.x - x, s.z - z) > room);

  // ---- Jumps

  const kickers: World["kickers"][number][] = [];
  const addKicker = (x: number, z: number, yaw: number, isSteep: boolean) => {
    kickers.push({ x, z, yaw, isSteep });
    standing.push({ x, z });
    levels.push({ x, z, r: 13 });
    taken.line(x, z, yaw, -40, 72, 10);
  };
  const isLineFree = (x: number, z: number, yaw: number) => {
    for (let u = -40; u <= 72; u += 14)
      if (!taken.isFree(x + Math.cos(yaw) * u, z + Math.sin(yaw) * u, 9))
        return false;
    return true;
  };
  for (const id of SEA_IDS) {
    const m = middleOf(id);
    for (const [x, z, yaw, isSteep] of SEAS[id].ramps)
      if (hasRoom(m.x + x, m.z + z, 100) && isLineFree(m.x + x, m.z + z, yaw))
        addKicker(m.x + x, m.z + z, yaw, !!isSteep);
  }
  /** The very big ones: [x, z, yaw, long, wide, high]. */
  const mega: Ramp[] = [];
  const addMega = (
    x: number,
    z: number,
    yaw: number,
    long: number,
    wide: number,
    high: number
  ) => {
    mega.push({ x, z, yaw, long, wide, high });
    standing.push({ x, z });
    for (let u = -long / 2 - 10; u <= long / 2 + 10; u += 16)
      levels.push({
        x: x + Math.cos(yaw) * u,
        z: z + Math.sin(yaw) * u,
        r: wide / 2 + 7,
        y: openShape(x, z),
      });
    taken.line(x, z, yaw, -90, 210, wide / 2 + 6);
  };
  const st = middleOf("stunt");
  addMega(st.x - 96, -4, 0, 62, 24, 30);
  {
    // Off the snowy hill, out over the lake.
    const a = roundOf("ice") + Math.PI;
    const p = { x: PEAK.x + Math.cos(a) * 150, z: PEAK.z + Math.sin(a) * 150 };
    addMega(p.x, p.z, a, 40, 22, 17);
    const q = place("trench", -120, -70);
    addMega(q.x, q.z, roundOf("trench") - 0.15, 50, 20, 22);
    const w = place("wrecks", 40, -190);
    addMega(w.x, w.z, roundOf("wrecks") + 0.4, 50, 20, 22);
    addMega(-238, -381, 0.9, 50, 20, 22);
    for (const id of FAR_IDS)
      for (const [far, side, yaw, long, wide, high] of FAR[id].megas) {
        const m = place(id, far, side);
        addMega(m.x, m.z, roundOf(id) + yaw, long, wide, high);
      }
  }

  /** Somewhere free, and well away from everything else, or null. */
  let band: readonly [from: number, to: number] = BANDS[0];
  const find = (d: number, room: number = ROOM, least = 0) => {
    const [first, to] = band;
    const from = Math.max(first, least);
    for (let k = 0; k < 260; k += 1) {
      const a = roll() * TURN;
      const r = Math.sqrt(lerp(from * from, to * to, roll()));
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (taken.isFree(x, z, d) && hasRoom(x, z, room)) return { x, z };
    }
    return null;
  };
  /** The same, where it is level enough too. */
  const findLevel = (
    d: number,
    r: number,
    most: number,
    from?: number,
    room: number = ROOM
  ) => {
    for (let k = 0; k < 8; k += 1) {
      const p = find(d, room, from);
      if (p && isLevel(p.x, p.z, r, most)) return p;
    }
    return null;
  };
  const isLevel = (x: number, z: number, r: number, most: number) => {
    const y = openShape(x, z);
    return [0, 1, 2, 3, 4, 5].every((i) => {
      const a = (i / 6) * TURN;
      return (
        Math.abs(openShape(x + Math.cos(a) * r, z + Math.sin(a) * r) - y) < most
      );
    });
  };

  const funs: FunPut[] = [];
  const sets: ToySet[] = [];
  const addSet = (name: string, x: number, z: number, yaw: number) => {
    const p = SETS[name](roll);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const toys = p.toys.map((t) => ({
      ...t,
      x: x + t.x * c - t.z * s,
      z: z + t.x * s + t.z * c,
      yaw: t.yaw + yaw,
    }));
    // A big set reaches further than the room it asked for: never out onto
    // the sand road.
    if (toys.some((t) => roadFar(t.x, t.z) < ROAD.wide / 2 + 5)) return;
    sets.push({ kind: p.kind, x, z, r: p.r, yaw, toys });
    standing.push({ x, z });
    taken.add(x, z, p.r + 4);
    levels.push({ x, z, r: p.r + 2 });
  };
  const addLane = (x: number, z: number, yaw: number) => {
    funs.push({ id: "lanes", x, z, up: 0, yaw });
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    standing.push({ x, z }, { x: x + 22 * c, z: z + 22 * s });
    sets.push({
      kind: "lanes",
      x: x + 22 * c,
      z: z + 22 * s,
      r: 12,
      yaw,
      toys: PINS.map((t) => ({
        ...t,
        x: x + t.x * c - t.z * s,
        z: z + t.x * s + t.z * c,
        yaw: t.yaw + yaw,
      })),
    });
    taken.line(x, z, yaw, -70, 60, 13);
    levels.push({ x, z, r: 38 });
  };
  const addGoal = (x: number, z: number, yaw: number) => {
    funs.push({ id: "goal", x, z, up: 0, yaw });
    standing.push({ x, z });
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    sets.push({
      kind: "goal",
      x,
      z,
      r: 60,
      yaw,
      toys: [{ toy: "ball", x: x + 46 * c, z: z + 46 * s, up: 0, yaw }],
    });
    taken.line(x, z, yaw, -14, 100, 22);
    for (const u of [0, 30, 60])
      levels.push({ x: x + u * c, z: z + u * s, r: 28 });
  };
  addLane(st.x + 60, -160, 0.15);
  addGoal(st.x + 215, 100, Math.PI);

  // ---- The sand road: its ramps and pads are chosen while only what never
  // moves is there, then all of it is taken, so nothing else lands on it.
  const road = theRoad();
  /** Every flat patch so far is in a fixed place; the ones after are dealt. */
  const fixed = levels.length;
  // It runs level through whatever is flat already: the arches, mostly.
  const flat = levels.map((l) => ({ ...l, y: l.y ?? openShape(l.x, l.z) }));
  laid ??= bakeRoad(road, GRID, (x, z) => {
    let y = openShape(x, z);
    for (const p of flat) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r * 1.6 + 10)
        y = lerp(p.y, y, smooth(p.r * 1.02, p.r * 1.6 + 10, d));
    }
    return y;
  });
  const roadMap = laid;
  const cellAt = (x: number, z: number) =>
    clamp(Math.round((z + HALF) / CELL), 0, GRID.nz - 1) * GRID.nx +
    clamp(Math.round((x + HALF) / CELL), 0, GRID.nx - 1);
  /** The ground with the road evened along it, at the grid's nearest point. */
  const bare = (x: number, z: number) =>
    evened(roadMap, cellAt(x, z), openShape(x, z));
  /** How far the middle of the road is, to within a grid square. */
  const roadFar = (x: number, z: number) => roadMap.far[cellAt(x, z)];
  const onRoad = roadThings(road, roll, taken.isFree, kickers, bare);
  for (const w of road.ways)
    for (let i = 0; i < w.n; i += 3)
      taken.add(w.at[i * 2], w.at[i * 2 + 1], ROAD.clear);
  for (const k of onRoad.ramps) addKicker(k.x, k.z, k.yaw, false);
  // The tall end of a ramp is a wall to whoever comes the other way: each
  // one on the road has another back to back with it, a jump from both sides.
  for (const k of [...kickers]) {
    const on = nearRoad(road, k.x, k.z, LANE + 2);
    if (!on) continue;
    const along = wayAt(road.ways[on.way], on.i).yaw;
    if (Math.abs(Math.sin(k.yaw - along)) > 0.25) continue;
    const { long } = k.isSteep ? KICKER : DRIFT;
    addKicker(
      k.x + Math.cos(k.yaw) * long,
      k.z + Math.sin(k.yaw) * long,
      k.yaw + Math.PI,
      k.isSteep
    );
  }
  /** So many in the first ring, then so many in the far one. */
  const deal = (many: readonly [number, number], put: () => boolean) =>
    BANDS.forEach((b, k) => {
      band = b;
      for (let i = 0; i < many[k]; i += 1) if (!put()) break;
    });
  deal(DEALT.lanes, () => {
    // The pins stand a little way down it.
    const p = findLevel(46, 40, 7, 120, ROOM + 22);
    if (p) addLane(p.x, p.z, roll() * TURN);
    return true;
  });
  deal(DEALT.goals, () => {
    const p = findLevel(50, 45, 7, 120);
    if (p) addGoal(p.x, p.z, roll() * TURN);
    return true;
  });
  // A lorry-load to fly over from the biggest ramp.
  addSet("cows", st.x + 26, -4, Math.PI / 2);

  const tramps: Tramp[] = [];
  const addTramp = (x: number, z: number) => {
    tramps.push({ x, z, high: 4, r: 9 });
    standing.push({ x, z });
    funs.push({ id: "trampoline", x, z, up: 0, yaw: roll() * TURN });
    taken.add(x, z, 20);
    levels.push({ x, z, r: 12 });
  };
  for (const [dx, dz] of [
    [-120, 210],
    [-90, 232],
    [-92, 192],
    [-62, 214],
  ])
    addTramp(st.x + dx, dz);

  // In each ring one of everything to knock over, and nothing twice.
  for (const b of BANDS) {
    band = b;
    for (const name of shuffled(SET_IDS, roll)) {
      const p = findLevel(name === "dominoes" ? 60 : 28, 20, 8);
      if (p) addSet(name, p.x, p.z, roll() * TURN);
    }
  }
  deal(DEALT.tramps, () => {
    const p = find(24);
    if (p) addTramp(p.x, p.z);
    return true;
  });
  const inFirst = kickers.filter(
    (k) => Math.hypot(k.x, k.z) < BANDS[1][0]
  ).length;
  for (const [k, most] of [
    DEALT.ramps[0] - inFirst,
    DEALT.ramps[1] - (kickers.length - inFirst),
  ].entries()) {
    band = BANDS[k];
    let left = most;
    for (let i = 0; i < 120 && left > 0; i += 1) {
      const p = find(14);
      if (!p) break;
      const yaw = roll() * TURN;
      if (!isLineFree(p.x, p.z, yaw)) continue;
      addKicker(p.x, p.z, yaw, roll() < 0.45);
      left -= 1;
    }
  }
  const pads: Pad[] = [
    { x: st.x - 168, z: -4, yaw: 0 },
    { x: st.x - 168, z: WHOOPS.z, yaw: 0 },
    ...onRoad.pads,
    ...FAR_IDS.flatMap((id) =>
      FAR[id].pads.map(([far, side, yaw]) => ({
        ...place(id, far, side),
        yaw: roundOf(id) + yaw,
      }))
    ),
  ];
  deal(DEALT.pads, () => {
    const p = find(16, 90);
    if (!p) return false;
    const yaw = roll() * TURN;
    pads.push({ ...p, yaw });
    standing.push(p);
    taken.line(p.x, p.z, yaw, -10, 40, 11);
    return true;
  });
  for (const p of pads) levels.push({ x: p.x, z: p.z, r: 8 });
  const spouts: Spout[] = [
    { x: VOLCANO.x, z: VOLCANO.z, r: 10, up: 92 },
    ...SEA_IDS.flatMap((id, k) =>
      SEAS[id].spouts.slice(0, 1).map(([x, z]) => ({
        x: middleOf(id).x + x,
        z: middleOf(id).z + z,
        r: 8,
        up: k === 2 ? 60 : 50,
      }))
    ).filter((s) => taken.isFree(s.x, s.z, 10)),
  ];
  // The hot ones stand on their landmark.
  for (const m of marks)
    if (m.id === "geyser") spouts.push({ x: m.x, z: m.z, r: 8, up: 62 });
  for (const s of spouts) taken.add(s.x, s.z, 12);
  const spots: { x: number; z: number }[] = [];
  deal(DEALT.spots, () => {
    const p = find(12, 80);
    if (!p) return false;
    spots.push(p);
    standing.push(p);
    taken.add(p.x, p.z, 9);
    return true;
  });
  for (const b of boards)
    funs.push({ id: "jobboard", x: b.x, z: b.z, up: 0, yaw: b.yaw });
  for (const b of boards) levels.push({ x: b.x, z: b.z, r: 10 });
  for (const r of rides) {
    const { mouth: m } = r;
    if (r.shot) {
      const c = Math.cos(m.yaw);
      const s = Math.sin(m.yaw);
      funs.push({
        id: "cannon",
        x: m.x + 16 * c,
        z: m.z + 16 * s,
        up: 0,
        yaw: m.yaw,
      });
    } else {
      const c = Math.cos(m.yaw);
      const s = Math.sin(m.yaw);
      // By the way in, to the side of it.
      funs.push({
        id: "sign",
        x: m.x - 18 * c - 11 * s,
        z: m.z - 18 * s + 11 * c,
        up: 0,
        yaw: m.yaw,
      });
    }
  }

  // ---- The ground

  const buckets = new Map<number, (Claim & { y: number })[]>();
  const B = 50;
  const key = (i: number, j: number) => (i + 500) * 1000 + j + 500;
  // What is dealt goes down first, so the ground a ride's track was laid
  // for is never buried by a toy set that happened to land beside it.
  for (const l of [...levels.slice(fixed), ...levels.slice(0, fixed)]) {
    const p = { ...l, y: l.y ?? bare(l.x, l.z) };
    const d = l.r * 1.6 + 10;
    for (let i = Math.floor((l.x - d) / B); i <= (l.x + d) / B; i += 1)
      for (let j = Math.floor((l.z - d) / B); j <= (l.z + d) / B; j += 1) {
        const list = buckets.get(key(i, j));
        if (list) list.push(p);
        else buckets.set(key(i, j), [p]);
      }
  }
  let at = -1;
  const land = makeGround(GRID, (x, z) => {
    at += 1;
    const r = Math.hypot(x, z);
    if (r > OPEN_EDGE + 40) return 75 + 45 * noise(x / 50, z / 50);
    let y = evened(roadMap, at, openShape(x, z));
    for (const p of buckets.get(key(Math.floor(x / B), Math.floor(z / B))) ??
      []) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r * 1.6 + 10)
        y = lerp(p.y, y, smooth(p.r * 1.02, p.r * 1.6 + 10, d));
    }
    if (r < HOLE_R + 3) return Math.min(y, 0) - 70 * smooth(17.5, 12.5, r);
    return y;
  });

  const ramps: Based<Ramp>[] = [];
  const solids: Based<Solid>[] = [];
  const placed: PlacedMark[] = marks.map((m) => {
    const foot = land.height(m.x, m.z);
    const f = stand(m, foot);
    ramps.push(...f.ramps);
    solids.push(...f.solids);
    return { ...m, foot, r: reachOf(m) };
  });
  for (const k of kickers)
    ramps.push({
      x: k.x,
      z: k.z,
      yaw: k.yaw,
      ...(k.isSteep ? KICKER : DRIFT),
      foot: land.height(k.x, k.z),
    });
  for (const m of mega) ramps.push({ ...m, foot: land.height(m.x, m.z) });
  for (const a of arches)
    for (const side of [-19, 19])
      solids.push({
        x: a.x - Math.sin(a.yaw) * side,
        z: a.z + Math.cos(a.yaw) * side,
        r: 2.6,
        h: 14,
        foot: land.height(a.x, a.z),
      });
  for (const side of [-8.4, 8.4])
    solids.push({
      x: LAND_DOOR.x - Math.sin(LAND_DOOR.yaw) * side,
      z: LAND_DOOR.z + Math.cos(LAND_DOOR.yaw) * side,
      r: 1.3,
      h: 18,
      foot: land.height(LAND_DOOR.x, LAND_DOOR.z),
    });
  for (const b of boards)
    solids.push({ x: b.x, z: b.z, r: 3, h: 9, foot: land.height(b.x, b.z) });

  solids.push(...dockSolids(dock, land.height(dock.x, dock.z)));

  const props: PlacedProp[] = [];
  const sprinkle = (id: RegionId, lots: readonly PropLot[]) => {
    const m = middleOf(id);
    const reach = isFar(id) ? 520 : id === "coral" ? 430 : 400;
    const gardens: { x: number; z: number }[] = [];
    for (let i = 0; i < 90 && gardens.length < GARDENS; i += 1) {
      const a = roll() * TURN;
      const r = reach * Math.sqrt(roll());
      const x = m.x + Math.cos(a) * r;
      const z = m.z + Math.sin(a) * r;
      if (regionAt(x, z) !== id || !taken.isFree(x, z, 14)) continue;
      if (gardens.some((g) => Math.hypot(g.x - x, g.z - z) < GARDEN_R * 2.4))
        continue;
      gardens.push({ x, z });
    }
    for (const lot of lots) {
      const n = lot.n * (lot.solid ? GROWN.smash : GROWN.soft);
      for (let i = 0; i < n; i += 1) {
        const size = lerp(lot.size[0], lot.size[1], roll() ** 2);
        const wide = lot.solid ? lot.solid * size : 1;
        for (let k = 0; k < 14; k += 1) {
          // One in ten has wandered off on its own.
          const g = roll() < 0.9 ? gardens[i % gardens.length] : undefined;
          const a = roll() * TURN;
          const r = (g ? GARDEN_R : reach) * Math.sqrt(roll());
          const x = (g ?? m).x + Math.cos(a) * r;
          const z = (g ?? m).z + Math.sin(a) * r;
          if (regionAt(x, z) !== id || !taken.isFree(x, z, wide + 2)) continue;
          const prop: PlacedProp = {
            id: lot.id,
            x,
            z,
            yaw: roll() * TURN,
            size,
          };
          props.push(prop);
          if (lot.solid) {
            solids.push({
              loose: prop,
              x,
              z,
              r: wide,
              h: wide * 1.3,
              foot: land.height(x, z),
            });
            // Room to get through between any two.
            taken.add(x, z, wide + 8);
          }
          break;
        }
      }
    }
  };
  for (const id of SEA_IDS) sprinkle(id, SEAS[id].lots);
  sprinkle("stunt", PARK_LOTS);
  for (const id of FAR_IDS) {
    sprinkle(id, FAR[id].lots);
    for (const w of FAR[id].rows ?? [])
      for (let i = 0; i < w.n; i += 1) {
        const u = i / (w.n - 1);
        const p = place(
          id,
          lerp(w.from[0], w.to[0], u),
          lerp(w.from[1], w.to[1], u)
        );
        props.push({ id: w.id, ...p, yaw: roundOf(id), size: 1.3 });
      }
  }

  const near = squares(solids);
  const rampsNear = squares(ramps.map((r) => ({ ...r, r: r.long * 0.75 })));
  const isFree = (x: number, z: number, d: number) =>
    taken.isFree(x, z, d) &&
    near(x, z).every((s) => Math.hypot(x - s.x, z - s.z) > s.r + d);

  const secrets = SEA_IDS.flatMap((id) =>
    SEAS[id].secrets.map((h) =>
      hide(h.id, placed[firstOf[id]! + h.by], roll, near)
    )
  );

  return {
    sea: SEAS.coral,
    isCanyon: false,
    land,
    ground: land.height,
    slope: land.slope,
    ice(x, z) {
      const m = middleOf("ice");
      const r = Math.hypot(x - m.x, z - m.z);
      if (r > 330) return 0;
      return (
        SEAS.ice.ice(x - m.x, z - m.z) *
        smooth(PEAK.r - 60, PEAK.r - 20, Math.hypot(x - PEAK.x, z - PEAK.z))
      );
    },
    ramps,
    rampsNear,
    ...breakable(near),
    pads,
    spouts,
    rides,
    tramps,
    maxUp: 58,
    hole: { x: 0, z: 0, r: HOLE_R },
    edge(x, z) {
      const r = Math.hypot(x, z);
      return r > OPEN_EDGE
        ? { x: (x * OPEN_EDGE) / r, z: (z * OPEN_EDGE) / r }
        : null;
    },
    marks: placed,
    props,
    kickers,
    posts: [],
    secrets,
    home: { x: HOME.x - 14, z: HOME.z, r: 34 },
    pool: null,
    start: { x: HOME.x - 34, z: HOME.z, yaw: Math.PI },
    isFree,
    open: {
      rides,
      tramps,
      funs,
      sets,
      hoops: hang(ramps.slice(-(kickers.length + mega.length)), roll),
      spots,
      boards,
      door: LAND_DOOR,
      arches,
      pools: placed
        .filter((m) => m.id === "deeppool")
        .map((m) => ({ x: m.x, z: m.z, r: 15 })),
      doors,
      megas: mega,
      dock,
      road,
      roadMap,
      roadPearls: onRoad.pearls,
      pieces: hidePieces(placed, roll, isFree),
    },
  };
}

/**
 * What lies on the road, somewhere else every time: loose ramps in line with
 * it, pads that push the way it goes, rows of pearls. A ramp or a pad is for
 * whoever drives the way it points, and lies in their right-hand lane.
 */
function roadThings(
  road: Road,
  roll: Dice,
  isFree: (x: number, z: number, d: number) => boolean,
  /** The ramps that were there already: some stand in the road's lanes. */
  kickers: readonly { x: number; z: number }[],
  /** How high the road is. */
  high: (x: number, z: number) => number
) {
  const ramps: { x: number; z: number; yaw: number }[] = [];
  const pads: Pad[] = [];
  const pearls: { x: number; z: number }[] = [];
  const lane = (w: (typeof road.ways)[number], i: number, dir: number) => {
    const p = wayAt(w, i);
    const yaw = dir > 0 ? p.yaw : p.yaw + Math.PI;
    return {
      x: p.x - Math.sin(yaw) * LANE,
      z: p.z + Math.cos(yaw) * LANE,
      yaw,
    };
  };
  /**
   * Room for something in the lane of whoever drives `dir` along way `k` at
   * its point `i`: from `back` behind it to `on` ahead no bend tighter than
   * `least`, no hill (what lies on it lies flat) and no fork. A ramp wants
   * more: hardly a bend away from its side (she flies straight on, and comes
   * down on the road), and no other way parting on its side.
   */
  const fits = (
    k: number,
    i: number,
    dir: number,
    back: number,
    on: number,
    least: number,
    isRamp: boolean
  ) => {
    const w = road.ways[k];
    const a = i - Math.round((dir > 0 ? back : on) / ROAD.gap);
    const b = i + Math.round((dir > 0 ? on : back) / ROAD.gap);
    if (!w.isLoop && (a < 0 || b >= w.n)) return false;
    for (const far of isRamp ? [-6, -3, 3, 6] : [-3, 3]) {
      const here = wayAt(w, i);
      const there = wayAt(w, i + far);
      const run = Math.abs(far) * ROAD.gap;
      if (Math.abs(high(there.x, there.z) - high(here.x, here.z)) > 0.07 * run)
        return false;
    }
    for (let q = a; q <= b; q += 3) {
      const curve = curveAt(w, q) * dir;
      if (Math.abs(curve) > 1 / least) return false;
      if (isRamp && curve < -1 / 280) return false;
    }
    const p = lane(w, i, dir);
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    return road.ways.every((o, j) => {
      if (j === k) return true;
      for (let q = 0; q < o.n; q += 2) {
        const dx = o.at[q * 2] - p.x;
        const dz = o.at[q * 2 + 1] - p.z;
        const along = dx * c + dz * s;
        const side = dz * c - dx * s;
        // A pad only keeps out of the forks, where it would push her down
        // the way she didn't choose.
        if (!isRamp && Math.abs(side) < 18 && along > -18 && along < 26)
          return false;
        if (
          isRamp &&
          along > -back &&
          along < on &&
          side > -LANE - 2 &&
          side < 26
        )
          return false;
      }
      return true;
    });
  };
  const spots = shuffled(
    road.ways.flatMap((w, k) =>
      Array.from({ length: Math.floor(w.n / 3) }, (_, q) => [k, q * 3] as const)
    ),
    roll
  );
  const apart =
    (list: readonly { x: number; z: number }[], d: number) =>
    (p: { x: number; z: number }) =>
      list.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > d);
  for (const [k, i] of spots) {
    if (ramps.length >= 9) break;
    const dir = roll() < 0.5 ? 1 : -1;
    // Room for the one that will stand back to back with it, too.
    if (!fits(k, i, dir, 70, 92, 160, true)) continue;
    const at = lane(road.ways[k], i, dir);
    if (!apart(ramps, 200)(at) || !apart(kickers, 150)(at)) continue;
    // Its run-up and where she comes down: clear of what never moves.
    let isClear = true;
    for (let u = -86; u <= 110; u += 14)
      isClear &&= isFree(
        at.x + Math.cos(at.yaw) * u,
        at.z + Math.sin(at.yaw) * u,
        9
      );
    if (!isClear) continue;
    ramps.push(at);
    // More often than not a pad on the way up to it.
    if (roll() < 0.6)
      pads.push({
        x: at.x - Math.cos(at.yaw) * 44,
        z: at.z - Math.sin(at.yaw) * 44,
        yaw: at.yaw,
      });
  }
  const jumps = [...ramps, ...kickers];
  for (const [k, i] of spots) {
    if (pads.length >= 16) break;
    const dir = roll() < 0.5 ? 1 : -1;
    if (!fits(k, i, dir, 16, 50, 100, false)) continue;
    const at = lane(road.ways[k], i, dir);
    if (!apart(pads, 140)(at) || !apart(jumps, 90)(at)) continue;
    if (isFree(at.x, at.z, 8)) pads.push(at);
  }
  // Pearls in a row down the middle of a lane, round the bends too.
  const rows: { x: number; z: number }[] = [];
  for (const [k, i] of spots) {
    if (rows.length >= 28) break;
    const w = road.ways[k];
    if (!w.isLoop && i + 14 >= w.n) continue;
    const first = wayAt(w, i);
    if (!apart(rows, 200)(first) || !apart(jumps, 40)(first)) continue;
    rows.push(first);
    const side = roll() < 0.5 ? 1 : -1;
    for (let q = 0; q < 6; q += 1) {
      const p = lane(w, i + q * 2, side);
      pearls.push({
        x: p.x + Math.sin(p.yaw) * (LANE - 4.5),
        z: p.z - Math.cos(p.yaw) * (LANE - 4.5),
      });
    }
  }
  return { ramps, pads, pearls };
}

/** Never in the same place twice, but always by what the clue says. */
function hide(
  id: SecretId,
  m: PlacedMark,
  roll: Dice,
  near: World["solidsNear"]
) {
  for (let k = 0; k < 60; k += 1) {
    const a = roll() * TURN;
    const r = m.r + 7 + 14 * roll();
    const x = m.x + Math.cos(a) * r;
    const z = m.z + Math.sin(a) * r;
    if (near(x, z).every((s) => Math.hypot(x - s.x, z - s.z) > s.r + 5))
      return { id, x, z };
  }
  return { id, x: m.x + m.r + 12, z: m.z };
}

/** Rings in the air, where the jumps go. */
function hang(ramps: readonly Based<Ramp>[], roll: Dice): Hoop[] {
  const hoops: Hoop[] = [];
  for (const r of ramps) {
    const isMega = r.high > 10;
    if (!isMega && roll() < 0.6) continue;
    const c = Math.cos(r.yaw);
    const s = Math.sin(r.yaw);
    const v = isMega ? 74 : 62;
    const up = Math.min(58, ((1.55 * r.high) / r.long) * v);
    for (const share of isMega ? [0.55, 1, 1.45] : [0.95]) {
      const t = (share * up) / 52;
      const far = r.long / 2 + v * t;
      hoops.push({
        x: r.x + c * far,
        y: r.foot + r.high + up * t - 26 * t * t + 2,
        z: r.z + s * far,
        yaw: r.yaw,
      });
    }
  }
  return hoops;
}
