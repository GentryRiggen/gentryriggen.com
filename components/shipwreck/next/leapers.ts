import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PartUniforms } from "./shipLight";
import {
  LIES_AT,
  planClimbs,
  waitsOut,
  type Climb,
  type Net,
} from "./carpathia";
import { lightByShip } from "./shipLight";
import { clamp01, mix, seeded, sheerAt, smooth } from "./shared";
import type { SharedUniforms } from "./shared";

/**
 * The film's crowd (1.82): hundreds of people run aft, jump from her rails,
 * slide down her stern as it stands up, and bob about in their lifebelts
 * until the Carpathia comes for every one of them. Who, where and when is
 * worked out once from her track; everyone's place follows from the night's
 * time alone, so the film can be scrubbed.
 *
 * World: three's, the sea at y = 0. Ship frame: x to her bow, y up, z to
 * starboard.
 */

/** Falls and runs go at the shots' own pace (night s per film s, about). */
const PACE = 1.9;
const G = 9.81;
const HIPS_M = 0.9;
/** Feet this far under when they float: the water at their chest. */
const FLOAT_M = 1.16;

/** The stretches of the night the film shows, and how many go in each. */
const WAVES: readonly (readonly [from: number, to: number, n: number])[] = [
  [8932, 8947, 24],
  [9064, 9085, 44],
  [9088, 9111, 84],
  [9166, 9191, 280],
  [9196, 9232, 80],
  [9243, 9254, 40],
  [9256, 9295, 150],
  [9296, 9316, 110],
  [9317, 9344, 100],
];
/** Everybody runs aft in this one: from further off. */
const RUSH_T0 = 9088;
const JUMP_T0 = 9166;
/** The Carpathia comes for them (night s): the film's own ending. */
export const RESCUE = { from: 9359, to: 9369 } as const;
/** Of a boat's people, those in it before it comes back. (Boats fetch them
 *  only where there is no big ship.) */
export const RESCUE_CREW = 6;

export type LeapKind = "star" | "tumble" | "ball" | "straight" | "dive";

export interface Leaper {
  /** Along the rail (or down the deck) to where they go off (ship frame). */
  from: Vector3;
  edge: Vector3;
  isSlide: boolean;
  leadT: number;
  jumpT: number;
  hitT: number;
  p0: Vector3;
  v0: Vector3;
  /** Where they bob about (world x, z), and from when. */
  hold: { x: number; z: number };
  holdT: number;
  yaw: number;
  kind: LeapKind;
  turns: number;
  size: number;
  phase: number;
  /** The small boat beside them (with no big ship: when it has them). */
  boat: number;
  reach: number;
  /** With a big ship there: up her nets instead (1.85). */
  climb: Climb | null;
}

export interface RescueBoat {
  x: number;
  z: number;
  /** Where it comes in from (unit). */
  ux: number;
  uz: number;
}

export interface LeapPlan {
  people: Leaper[];
  boats: RescueBoat[];
  /** The big ship's nets, and where she lies (world x, z of her middle). */
  nets: Net[];
  berth: { x: number; z: number };
}

/** Half her breadth at a deck edge. */
export function edgeAt(x: number): number {
  return (
    14.1 * Math.pow(clamp01(1 - Math.pow(Math.abs(x + 4) / 136, 3.4)), 0.6)
  );
}

/** The decks they go from: x from, to, floor, and the rail's z there. */
const DECKS = [
  { x0: -133, x1: -108, y: 22.4, out: 0.5, weight: 5 },
  { x0: -105, x1: -92, y: 19.66, out: 0.5, weight: 2 },
  { x0: -78, x1: 20, y: 28.19, out: 0.9, weight: 4 },
] as const;

/** Where she lies: a ship-frame point's place in the world then. */
export type PlaceAt = (t: number, p: Vector3) => Vector3;

export function planLeap(
  place: PlaceAt,
  brokeAtT: number,
  breakX: number,
  boatCount: number,
  share = 1,
  nets: Net[] = []
): LeapPlan {
  const rand = seeded(1912);
  const people: Leaper[] = [];
  const taken: { t: number; x: number; s: number; y: number }[] = [];
  const v = new Vector3();
  const total = DECKS.reduce((a, d) => a + d.weight, 0);
  for (const [t0, t1, n] of WAVES)
    for (let i = 0; i < Math.round(n * share); i += 1)
      for (let tries = 0; tries < 60; tries += 1) {
        const jumpT = mix(t0, t1, (i + rand()) / (n * share));
        let w = rand() * total;
        const deck = DECKS.find((d) => (w -= d.weight) < 0) ?? DECKS[0];
        const x = mix(deck.x0, deck.x1, rand());
        if (jumpT > brokeAtT - 4 && x > breakX - 6) continue;
        // The big jump: all along what its shot shows.
        if (t0 === JUMP_T0 && (x < -114 || x > -16)) continue;
        const side = rand() < 0.74 ? 1 : -1;
        const y = deck.y + sheerAt(x);
        const edge = new Vector3(x, y, side * (edgeAt(x) - deck.out + 0.7));
        const p0 = place(jumpT, v.copy(edge)).clone();
        if (p0.y < 2.2 || p0.y > 34) continue;
        if (
          taken.some(
            (q) =>
              q.s === side &&
              q.y === deck.y &&
              Math.abs(q.x - x) < 0.9 &&
              Math.abs(q.t - jumpT) < 9
          )
        )
          continue;
        // How steep her deck is there (its fall for each metre forward).
        const fore = place(jumpT, v.set(x + 10, y, 0)).y;
        const aft = place(jumpT, v.set(x, y, 0)).y;
        const slope = (aft - fore) / 10;
        const isSlide = slope > 0.42 && deck.x0 < -100;
        const lead = isSlide
          ? 7 + rand() * 6
          : t0 === RUSH_T0
            ? 8 + rand() * 34
            : 5 + rand() * 9;
        const foremost =
          jumpT > brokeAtT - 4 ? Math.min(deck.x1, breakX - 3) : deck.x1;
        const start = Math.min(foremost, x + lead);
        // Down her deck and out to the rail; or along the rail, aft.
        const from = isSlide
          ? new Vector3(
              Math.max(-134, x - lead),
              deck.y + sheerAt(x - lead),
              side * Math.min(Math.abs(edge.z) - 1, 1.5 + rand() * 4)
            )
          : new Vector3(
              start,
              deck.y + sheerAt(start),
              side * (edgeAt(start) - deck.out - 0.9 - rand() * 0.8)
            );
        const up = isSlide ? 0.8 : 3.2 + rand() * 1.4;
        const flight = (up + Math.sqrt(up * up + 2 * G * p0.y)) / G;
        const middle = place(jumpT, v.set(x, y, 0)).z;
        // Out far enough to clear her side, which widens below them.
        const out = Math.max(
          2.6 + rand() * 2.4,
          (17.5 - Math.abs(p0.z - middle)) / flight
        );
        const v0 = new Vector3((rand() - 0.5) * 2.4, up, side * out);
        const hitT = jumpT + flight * PACE;
        const hx = p0.x + v0.x * flight;
        const hz = p0.z + v0.z * flight;
        let hold = { x: hx, z: hz };
        for (let k = 0; k < 14; k += 1) {
          const far = 6 + 62 * Math.pow(rand(), 1.5);
          hold = { x: hx + (rand() - 0.5) * 46, z: hz + side * far };
          if (
            people.every(
              (q) => Math.hypot(q.hold.x - hold.x, q.hold.z - hold.z) > 2.2
            )
          )
            break;
        }
        const kinds: LeapKind[] = isSlide
          ? ["tumble", "ball", "star"]
          : ["star", "tumble", "ball", "straight", "straight", "dive"];
        const kind = kinds[Math.floor(rand() * kinds.length)];
        taken.push({ t: jumpT, x, s: side, y: deck.y });
        people.push({
          from,
          edge,
          isSlide,
          leadT: jumpT - (isSlide ? 1.7 : lead / 4) * PACE,
          jumpT,
          hitT,
          p0,
          v0,
          hold,
          holdT: hitT + 3 + Math.hypot(hold.x - hx, hold.z - hz) / (1.7 * PACE),
          yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2,
          kind,
          turns: kind === "tumble" ? Math.max(1, Math.round(flight * 0.55)) : 0,
          size: 1.1 + rand() * 0.18,
          phase: rand() * 10,
          boat: 0,
          reach: 0,
          climb: null,
        });
        break;
      }
  const boats = fetch(people, boatCount);
  const mean = (of: (p: Leaper) => number) =>
    people.reduce((a, p) => a + of(p), 0) / Math.max(1, people.length);
  const berth = {
    x: mean((p) => p.hold.x),
    z: mean((p) => p.hold.z) - 30,
  };
  // Shuffled, so no net has all of one kind; always the same way.
  const order = people.map((p) => ({ p, k: rand() }));
  order.sort((a, b) => a.k - b.k);
  const climbs = planClimbs(people.length, nets.length);
  order.forEach(({ p }, i) => {
    p.climb = climbs[i] ?? null;
  });
  return { people, boats, nets, berth };
}

/** A boat in the middle of each cluster of them, everyone fetched. */
function fetch(people: Leaper[], count: number): RescueBoat[] {
  if (count === 0 || people.length === 0) return [];
  const boats: RescueBoat[] = [];
  const middle =
    people.reduce((a, p) => a + p.p0.z, 0) / Math.max(1, people.length);
  const sides = [
    people.filter((p) => p.v0.z > 0),
    people.filter((p) => p.v0.z <= 0),
  ];
  // Boats by the share of people on each side.
  const first = Math.min(
    count - 1,
    Math.max(1, Math.round((count * sides[0].length) / people.length))
  );
  sides.forEach((all, s) => {
    const n = s === 0 ? first : count - first;
    all.sort((a, b) => a.hold.x - b.hold.x);
    for (let i = 0; i < n; i += 1) {
      const mine = all.slice(
        Math.round((i * all.length) / n),
        Math.round(((i + 1) * all.length) / n)
      );
      if (mine.length === 0) continue;
      const x = mine.reduce((a, p) => a + p.hold.x, 0) / mine.length;
      // Next door's boat is a little further in or out.
      const z =
        mine.reduce((a, p) => a + p.hold.z, 0) / mine.length + (i % 2 ? 7 : -7);
      const uz = z > middle ? 1 : -1;
      const b = boats.length;
      boats.push({ x, z, ux: 0.35 * (i % 2 ? 1 : -1), uz: uz * 0.94 });
      mine
        .map((p) => ({ p, d: Math.hypot(p.hold.x - x, p.hold.z - z) }))
        .sort((a, c) => a.d - c.d)
        .forEach(({ p }, k) => {
          p.boat = b;
          p.reach = 0.34 + (0.58 * (k + 0.5)) / mine.length;
        });
    }
  });
  return boats;
}

export interface BoatThen {
  x: number;
  z: number;
  /** Its heading (about y). */
  yaw: number;
  /** How many are in it. */
  aboard: number;
  isRowing: boolean;
}

/** Boat `i` as it comes back, or null outside the rescue. */
export function rescueBoatAt(
  plan: LeapPlan,
  i: number,
  t: number
): BoatThen | null {
  const b = plan.boats[i];
  if (!b || t < RESCUE.from) return null;
  const u = clamp01((t - RESCUE.from) / (RESCUE.to - RESCUE.from));
  const come = 1 - Math.pow(1 - clamp01(u / 0.36), 2);
  const d = 46 * (1 - come);
  let aboard = RESCUE_CREW;
  for (const p of plan.people) if (p.boat === i && u >= p.reach) aboard += 1;
  return {
    x: b.x + b.ux * d,
    z: b.z + b.uz * d,
    yaw: Math.atan2(b.uz, -b.ux),
    aboard,
    isRowing: come < 0.98,
  };
}

export type LeapWhere =
  | "none"
  | "deck"
  | "lead"
  | "air"
  | "dunk"
  | "swim"
  | "float"
  | "climb"
  | "aboard";

/** One of them now. */
export interface LeapState {
  where: LeapWhere;
  p: Vector3;
  yaw: number;
  /** Head over heels, about their hips. */
  pitch: number;
  /** Arms: 0 down, 1 straight out, 2 up. */
  arms: number;
  /** Legs apart, and running (rad). */
  legs: number;
  run: number;
}

export function createLeapState(): LeapState {
  return {
    where: "none",
    p: new Vector3(),
    yaw: 0,
    pitch: 0,
    arms: 0,
    legs: 0,
    run: 0,
  };
}

/** What `o` is doing at night time `t`; `ship`: her matrix then. */
export function leaperAt(
  plan: LeapPlan,
  o: Leaper,
  t: number,
  wall: number,
  ship: Matrix4,
  out: LeapState
): LeapState {
  const s = out;
  s.pitch = 0;
  s.legs = 0.08;
  s.run = 0;
  s.arms = 0.15;
  s.yaw = o.yaw;
  if (t < o.jumpT) {
    const u = clamp01((t - o.leadT) / (o.jumpT - o.leadT));
    const m = o.isSlide ? u * u : u;
    s.p.copy(o.from).lerp(o.edge, m).applyMatrix4(ship);
    if (s.p.y < 0.4) {
      s.where = "none";
      return s;
    }
    // Which way is down her deck, and how steep.
    const steep = Math.asin(clamp01(Math.abs(ship.elements[1])));
    if (u <= 0) {
      s.where = "deck";
      // Holding on: turned uphill, leaning into it, arms out to the rail.
      const hold = smooth(0.25, 0.7, steep);
      s.yaw = mix(o.yaw + Math.sin(wall * 0.4 + o.phase) * 0.6, Math.PI, hold);
      s.pitch = hold * 0.75;
      s.arms = mix(0.25, 1.75, hold) + 0.12 * Math.sin(wall * 2 + o.phase);
      s.legs = 0.12 + 0.2 * hold;
      return s;
    }
    s.where = "lead";
    if (o.isSlide) {
      // On their backs, feet first, arms up.
      s.yaw = o.v0.z > 0 ? -0.5 : 0.5;
      s.pitch = -(Math.PI / 2 - steep * 0.9) * smooth(0, 0.25, u);
      s.arms = 1.5 + 0.4 * Math.sin(wall * 9 + o.phase);
      s.legs = 0.35;
    } else {
      s.yaw = mix(Math.PI, o.yaw, smooth(0.75, 1, u));
      s.pitch = 0.16;
      s.run = Math.sin(wall * 11 + o.phase) * 0.8;
      s.arms = 0.5;
    }
    return s;
  }
  if (t < o.hitT) {
    const a = (t - o.jumpT) / PACE;
    const flight = (o.hitT - o.jumpT) / PACE;
    const u = a / flight;
    const on = smooth(0, 0.35, a);
    s.where = "air";
    s.p.copy(o.p0).addScaledVector(o.v0, a);
    s.p.y -= (G / 2) * a * a;
    const flail = Math.sin(a * 13 + o.phase);
    if (o.kind === "star") {
      s.arms = (1.15 + 0.35 * flail) * on;
      s.legs = 0.6 * on;
      s.pitch = 0.2 * Math.sin(a * 4 + o.phase);
    } else if (o.kind === "tumble") {
      s.arms = (1.3 + 0.4 * flail) * on;
      s.legs = 0.3;
      s.run = 0.6 * flail;
      s.pitch = Math.PI * 2 * o.turns * u;
    } else if (o.kind === "ball") {
      s.arms = 0.9 * on;
      s.run = 1.5 * on;
      s.pitch = -0.4 * on;
    } else if (o.kind === "dive") {
      s.arms = 2 * on;
      s.pitch = 2.6 * smooth(0.05, 0.85, u);
    } else {
      s.arms = (1.85 + 0.1 * flail) * on;
      s.run = 0.7 * flail;
    }
    return s;
  }
  const since = (t - o.hitT) / PACE;
  const hx = o.p0.x + (o.v0.x * (o.hitT - o.jumpT)) / PACE;
  const hz = o.p0.z + (o.v0.z * (o.hitT - o.jumpT)) / PACE;
  const bob = Math.sin(wall * 1.7 + o.phase) * 0.07;
  const swum = clamp01((t - o.hitT - 3) / (o.holdT - o.hitT - 3));
  s.p.set(mix(hx, o.hold.x, swum), -FLOAT_M + bob, mix(hz, o.hold.z, swum));
  s.yaw = Math.atan2(-(o.hold.z - hz), o.hold.x - hx);
  if (since < 1.6) {
    // Under, and up again like a cork.
    s.where = "dunk";
    s.p.y -=
      2.1 * smooth(0, 0.3, since) * (1 - smooth(0.55, 1.5, since)) -
      0.35 * Math.sin(Math.PI * smooth(1, 1.6, since));
    s.arms = 1.8;
    return s;
  }
  if (t >= RESCUE.from && o.climb)
    return climbing(plan, o, o.climb, t, wall, bob, s);
  if (t >= RESCUE.from && plan.boats.length > 0) {
    const u = clamp01((t - RESCUE.from) / (RESCUE.to - RESCUE.from));
    if (u >= o.reach) {
      s.where = "aboard";
      return s;
    }
    const b = plan.boats[o.boat];
    const go = smooth(o.reach - 0.3, o.reach, u);
    const dx = b.x - o.hold.x;
    const dz = b.z - o.hold.z;
    const d = Math.hypot(dx, dz) || 1;
    const k = (go * Math.max(0, d - 1.7)) / d;
    s.p.x = o.hold.x + dx * k;
    s.p.z = o.hold.z + dz * k;
    s.yaw = Math.atan2(-dz, dx);
    // Up over the side at the last of it.
    s.p.y += 1.5 * smooth(o.reach - 0.03, o.reach, u);
    if (go > 0.02 && go < 0.9) {
      swimming(s, wall, o.phase);
      return s;
    }
    s.where = "float";
    s.arms = 1.55 + 0.45 * Math.sin(wall * 5 + o.phase);
    return s;
  }
  if (swum < 1) {
    swimming(s, wall, o.phase);
    return s;
  }
  s.where = "float";
  s.yaw += Math.PI + 0.5 * Math.sin(wall * 0.3 + o.phase);
  s.p.x += 0.4 * Math.sin(wall * 0.35 + o.phase);
  // Paddling; now and then somebody waves.
  const waves = smooth(0.5, 0.8, Math.sin(wall * 0.45 + o.phase * 3));
  s.arms = mix(
    0.95 + 0.12 * Math.sin(wall * 3 + o.phase),
    1.75 + 0.2 * Math.sin(wall * 7),
    waves
  );
  return s;
}

/** Waiting for the big ship, over to her nets, up, and waving at her rail. */
function climbing(
  plan: LeapPlan,
  o: Leaper,
  c: Climb,
  t: number,
  wall: number,
  bob: number,
  s: LeapState
): LeapState {
  const u = clamp01((t - RESCUE.from) / (RESCUE.to - RESCUE.from));
  const net = plan.nets[c.net];
  const x = plan.berth.x + net.x;
  const side = plan.berth.z + net.z;
  if (u < c.footAt) {
    // Not in rows: a crowd.
    const go = smooth(Math.min(LIES_AT, c.footAt - 0.12), c.footAt, u);
    const wx = x + 1.6 * Math.sin(o.phase * 5) * (1 - go);
    const out = waitsOut(c.row) + 1.1 * Math.sin(o.phase * 9);
    s.p.set(wx, -FLOAT_M + bob, side + mix(out, 0.4, go));
    s.yaw = Math.PI / 2;
    if (go > 0.02) {
      swimming(s, wall, o.phase);
      return s;
    }
    s.where = "float";
    s.arms = 1.55 + 0.45 * Math.sin(wall * 5 + o.phase);
    return s;
  }
  if (u < c.topAt) {
    const k = (u - c.footAt) / (c.topAt - c.footAt);
    s.where = "climb";
    // Not one straight over another.
    s.p.set(
      x + 0.45 * Math.sin(o.phase * 7) * smooth(0, 0.1, k),
      mix(-FLOAT_M, net.y, k),
      side + 0.35
    );
    s.yaw = Math.PI / 2;
    s.pitch = -0.08;
    s.arms = 1.75 + 0.22 * Math.sin(wall * 7 + o.phase);
    s.legs = 0.12;
    s.run = 0.45 * Math.sin(wall * 7 + o.phase);
    return s;
  }
  const over = smooth(c.topAt, c.topAt + 0.035, u);
  if (c.rail === null && over >= 1) {
    s.where = "aboard";
    return s;
  }
  const inTo = c.rail === null ? 2.2 : 0.75 + 0.7 * (1 - c.rail);
  s.where = "deck";
  s.p.set(
    x + 0.45 * Math.sin(o.phase * 7),
    net.y,
    side + mix(0.35, -inTo, over)
  );
  if (c.rail === null || over < 1) {
    s.yaw = Math.PI / 2;
    s.run = 0.6 * Math.sin(wall * 9 + o.phase);
    return s;
  }
  // Safe, and waving.
  s.yaw = -Math.PI / 2 + 0.3 * Math.sin(o.phase * 3);
  s.arms = 1.6 + 0.35 * Math.sin(wall * 6 + o.phase);
  return s;
}

function swimming(s: LeapState, wall: number, phase: number): void {
  s.where = "swim";
  s.pitch = 0.95;
  s.p.y += 0.15;
  s.arms = 1.45 + 0.5 * Math.sin(wall * 4.5 + phase);
  s.run = 0.4 * Math.sin(wall * 9 + phase);
}

// ------------------------------------------------------------- drawing them

/** Body 0, arms 1 and 2, legs 3 and 4 (the shader turns them). */
function limb(g: BufferGeometry, which: number, c: number): BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  const n = flat.attributes.position.count;
  const col = new Color(c);
  const colour = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) col.toArray(colour, i * 3);
  flat.setAttribute("color", new BufferAttribute(colour, 3));
  flat.setAttribute(
    "aLimb",
    new BufferAttribute(new Float32Array(n).fill(which), 1)
  );
  // Only their clothes take the coat's colour (plain grey ones here).
  const isCloth = col.r === col.g && col.g === col.b;
  flat.setAttribute(
    "aCloth",
    new BufferAttribute(new Float32Array(n).fill(isCloth ? 1 : 0), 1)
  );
  flat.deleteAttribute("uv");
  return flat;
}

/** Facing +x, feet at 0: coat, white cork belt, head, arms and legs. */
function figure(): BufferGeometry {
  const parts = [
    limb(
      new CapsuleGeometry(0.19, 0.42, 2, 7).translate(0, 1.15, 0),
      0,
      0xffffff
    ),
    limb(new BoxGeometry(0.42, 0.27, 0.45).translate(0, 1.16, 0), 0, 0xfff3d8),
    limb(new SphereGeometry(0.135, 7, 6).translate(0, 1.64, 0), 0, 0xe0b092),
    limb(
      new BoxGeometry(0.15, 0.09, 0.26).translate(-0.03, 1.76, 0),
      0,
      0x2a1c14
    ),
  ];
  for (const s of [1, -1]) {
    const arm = s > 0 ? 1 : 2;
    const leg = s > 0 ? 3 : 4;
    parts.push(
      limb(
        new BoxGeometry(0.12, 0.5, 0.12).translate(0, 1.16, s * 0.27),
        arm,
        0xffffff
      ),
      limb(
        new BoxGeometry(0.1, 0.14, 0.1).translate(0, 0.86, s * 0.27),
        arm,
        0xe0b092
      ),
      limb(
        new BoxGeometry(0.16, 0.8, 0.16).translate(0, 0.44, s * 0.11),
        leg,
        0x9a9a9a
      )
    );
  }
  return mergeGeometries(parts);
}

const LIMBS_PARS = /* glsl */ `
attribute float aLimb;
attribute float aCloth;
attribute vec3 iPose;
vec3 aboutX(vec3 p, float y, float z, float a) {
  float c = cos(a); float s = sin(a);
  vec2 q = p.yz - vec2(y, z);
  return vec3(p.x, y + q.x * c - q.y * s, z + q.x * s + q.y * c);
}
vec3 aboutZ(vec3 p, float y, float a) {
  float c = cos(a); float s = sin(a);
  vec2 q = vec2(p.x, p.y - y);
  return vec3(q.x * c - q.y * s, y + q.x * s + q.y * c, p.z);
}
`;
const LIMBS = /* glsl */ `
if (aLimb > 0.5) {
  float sd = (aLimb < 1.5 || (aLimb > 2.5 && aLimb < 3.5)) ? 1.0 : -1.0;
  if (aLimb < 2.5) transformed = aboutX(transformed, 1.38, sd * 0.24, -sd * iPose.x * 1.5);
  else {
    transformed = aboutZ(transformed, 0.84, sd * iPose.z);
    transformed = aboutX(transformed, 0.84, sd * 0.11, -sd * iPose.y);
  }
}
`;

export interface Leap {
  mesh: InstancedMesh;
  plan: LeapPlan;
  isOn: boolean;
  /** How much they stand out from the dark. */
  glow: { value: number };
  update(t: number, wall: number, ship: Matrix4): void;
  /** Calls back for everyone who hits the water in (from, to]. */
  hits(
    from: number,
    to: number,
    on: (o: Leaper, x: number, z: number) => void
  ): void;
  dispose(): void;
}

const COATS = [
  0x3a3f52, 0x5a3038, 0x6a5a44, 0x2f4a4a, 0x7a6a5a, 0x4a4a55, 0x8a5a3a,
  0x3a5a7a,
];

export function createLeap(
  shared: SharedUniforms,
  part: PartUniforms,
  plan: LeapPlan
): Leap {
  const { people } = plan;
  const g = figure();
  const pose = new InstancedBufferAttribute(
    new Float32Array(people.length * 3),
    3
  );
  g.setAttribute("iPose", pose);
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
  });
  const glow = { value: 0.03 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = glow;
    // A little of their own light, so a dark night never quite loses them;
    // and in the water only what is above it shows.
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uGlow;")
      .replace(
        "#include <opaque_fragment>",
        `if (vNW.y < -0.3 && cameraPosition.y > 0.0) discard;
outgoingLight += diffuseColor.rgb * uGlow;
#include <opaque_fragment>`
      );
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>${LIMBS_PARS}`)
      .replace(
        "#include <color_vertex>",
        "vColor.xyz = color * mix(vec3(1.0), instanceColor.xyz, aCloth);"
      )
      .replace("#include <begin_vertex>", `#include <begin_vertex>${LIMBS}`);
  };
  mat.customProgramCacheKey = () => "titanic-leapers";
  lightByShip(mat, shared, part, "leapers");
  const mesh = new InstancedMesh(g, mat, people.length);
  mesh.frustumCulled = false;
  const c = new Color();
  const rand = seeded(77);
  people.forEach((_, i) =>
    mesh.setColorAt(
      i,
      c.set(COATS[Math.floor(rand() * COATS.length)]).multiplyScalar(1.9)
    )
  );
  const s = createLeapState();
  const m = new Matrix4();
  const m2 = new Matrix4();
  const q = new Quaternion();
  const q2 = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const across = new Vector3(0, 0, 1);
  const size = new Vector3();
  const leap: Leap = {
    mesh,
    plan,
    isOn: true,
    glow,
    update(t, wall, ship) {
      mesh.visible = leap.isOn && t > 8200 && t < 9370;
      if (!mesh.visible) return;
      let n = 0;
      for (let i = 0; i < people.length; i += 1) {
        const o = people[i];
        leaperAt(plan, o, t, wall, ship, s);
        if (s.where === "none" || s.where === "aboard") continue;
        q.setFromAxisAngle(up, s.yaw);
        // (Forward is +x: over forwards is down about z.)
        q2.setFromAxisAngle(across, -s.pitch);
        m.compose(s.p, q, size.setScalar(o.size));
        m2.makeTranslation(0, HIPS_M, 0);
        m.multiply(m2);
        m.multiply(m2.makeRotationFromQuaternion(q2));
        m.multiply(m2.makeTranslation(0, -HIPS_M, 0));
        mesh.setMatrixAt(n, m);
        mesh.setColorAt(n, c.fromArray(tints, i * 3));
        pose.setXYZ(n, s.arms, s.legs, s.run);
        n += 1;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      pose.needsUpdate = true;
    },
    hits(from, to, on) {
      if (!leap.isOn) return;
      for (const o of people) {
        if (o.hitT <= from || o.hitT > to) continue;
        const a = (o.hitT - o.jumpT) / PACE;
        on(o, o.p0.x + o.v0.x * a, o.p0.z + o.v0.z * a);
      }
    },
    dispose() {
      g.dispose();
      mat.dispose();
      mesh.dispose();
    },
  };
  const tints = Array.from(mesh.instanceColor!.array);
  return leap;
}
