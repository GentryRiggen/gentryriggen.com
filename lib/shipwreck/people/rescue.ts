import type { ShipId, WreckId } from "../ships/types";
import { hullHalfBreadth } from "../sim/geometry";
import type { V3 } from "../walk/slope";
import type { SplashShape } from "./splashShape";

/**
 * The big ship that comes for everybody (1.84), pure: at the end of the
 * story (or, off a ship that stays up, once they have all jumped) she steams
 * in beside the crowd, lets her nets down, and every one of them swims over,
 * climbs up and waves from her deck. She lies still from `alongT`, so
 * everyone's way to her is in the earth frame (x, y level, z up).
 */

/** A ship that could come: her solid shape, and how deep she floats (m). */
export interface Rescuer {
  ship: ShipId;
  shape: SplashShape;
  draughtM: number;
}

export interface Rescue {
  ship: ShipId;
  /** Shown seconds: she comes into sight, lies still, and it is over. */
  from: number;
  alongT: number;
  to: number;
  /** Where she lies (her own origin on the water), and her heading. */
  x: number;
  y: number;
  yaw: number;
  draughtM: number;
  /** From her toward the crowd (unit). */
  ux: number;
  uy: number;
  /** The nets: the foot in the water, the rail over it (earth), and how many
   *  can stand one behind another there. */
  nets: { foot: V3; top: V3; rows: number }[];
  /** The middle of the crowd, and how far it spreads (m). */
  crowd: { x: number; y: number; wide: number };
  /** The busiest stretch of her side, along her from her middle (m). */
  busyM: number;
  /** Open water from her side to the nearest hull still up (m). */
  roomM: number;
}

/** One person's way up a net. */
export interface NetWay {
  foot: V3;
  top: V3;
  /** Where they end up standing, on her deck. */
  stand: V3;
  /** No room at the rail: they go on inside. */
  goesIn: boolean;
}

/** She takes this long to come in, from this far (s, m). */
export const COMES_S = 27;
const COMES_M = 330;
/** Clear water between her side and the nearest swimmer (m). */
const OFF_CROWD_M = 7;
const CLEAR_M = 5;
const ROOM_M = 260;
/** Up a net (m/s), one after another (s). */
const CLIMB_MS = 1.7;
const NEXT_S = 1.5;
/** From the top of the net to their place (s). */
export const STEP_OVER_S = 1.4;
/** The slowest and the fastest anybody swims to her (m/s). */
const SWIMS_MS = [1.5, 3.1] as const;
/** The longest swim (s), if the fastest allows it. */
const LONGEST_SWIM_S = 34;
/** Everybody waves this long at the end (s). */
const WAVES_S = 9;

/** The real one where there was one; else a ship that would do. */
const FIRST: Partial<Record<WreckId, readonly ShipId[]>> = {
  titanic: ["carpathia"],
  britannic: ["olympic"],
  carpathia: ["olympic"],
  lusitania: ["carpathia"],
  empress: ["carpathia"],
  olympic: ["carpathia"],
  doria: ["mary"],
  concordia: ["triumph"],
  triumph: ["concordia"],
  poseidon: ["mary"],
  felicity: ["concordia"],
  heritage: ["asphalt"],
  mary: ["elizabeth"],
  tokio: ["concordia"],
};
const ANY: readonly ShipId[] = ["carpathia", "olympic", "concordia"];

/** No big ship gets in here (1.86): a slip between two piers, a harbour's
 *  moorings, a flooded quarry, the pack ice. Small boats fetch everybody. */
const SMALL_BOATS: readonly WreckId[] = [
  "normandie",
  "arizona",
  "winterhaven",
  "endurance",
  // Shallow water off a sandy shore: her own boats and little ones.
  "revenge",
  // A river 4.7 m deep, the bank close by.
  "arabia",
  // Only banana boats out here.
  "icecream",
];

/** Who could come for a ship's people, best first (never herself). */
export function rescuersFor(ship: ShipId, story: WreckId): ShipId[] {
  if (SMALL_BOATS.includes(story)) return [];
  const all = [...(FIRST[story] ?? []), ...ANY];
  return all.filter((id, i) => id !== ship && all.indexOf(id) === i);
}

/** Her paint, when hers in the game is another year's. */
export function rescueLivery(ship: ShipId, story: WreckId): string | null {
  if (ship === "carpathia") return "cunard-1912";
  if (ship === "mary") return "cunard-1936";
  if (ship === "elizabeth") return "cunard-1946";
  if (ship === "olympic" && (story === "carpathia" || story === "britannic"))
    return "dazzle-1918";
  return null;
}

/** The rescue as the timeline knows it: a last part of the run (1.84). */
export interface RescueTime {
  ship: ShipId;
  /** Shown seconds: she comes, and it is over. */
  from: number;
  to: number;
  /** It goes on past the run's last frame, by this much on the clock (s);
   *  null when it is all inside the run (a ship that stays up). */
  clockS: number | null;
}

/** What the story's clock is ahead of the run's last frame in a rescue. */
export function rescueRealS(r: RescueTime | null, t: number): number {
  if (!r || r.clockS === null || t <= r.from) return 0;
  return t - r.from + r.clockS * smooth((t - r.from) / 9);
}

/**
 * The timeline bar: a rescue after a long night would be a sliver at its
 * end, so it always has this much of the bar.
 */
export const RESCUE_BAR = 0.2;

export function barOf(
  t: number,
  start: number,
  end: number,
  r: RescueTime | null
): number {
  if (!r || r.clockS === null || r.from <= start || r.to < end)
    return (t - start) / Math.max(1, end - start);
  return t <= r.from
    ? ((t - start) / (r.from - start)) * (1 - RESCUE_BAR)
    : 1 - RESCUE_BAR + ((t - r.from) / (r.to - r.from)) * RESCUE_BAR;
}

/** The shown time at a fraction of the bar (`barOf` back again). */
export function timeOfBar(
  f: number,
  start: number,
  end: number,
  r: RescueTime | null
): number {
  if (!r || r.clockS === null || r.from <= start || r.to < end)
    return start + f * Math.max(1, end - start);
  const main = 1 - RESCUE_BAR;
  return f <= main
    ? start + (f / main) * (r.from - start)
    : r.from + ((f - main) / RESCUE_BAR) * (r.to - r.from);
}

/** How far on the clock runs before she comes (s): the Carpathia was there
 *  at four in the morning. Nothing is said of the others' hours. */
export function rescueClockS(story: WreckId, isLapse: boolean): number {
  if (isLapse) return 0;
  return story === "titanic" ? 6000 : 1800;
}

interface InWater {
  /** Where they wait (earth). */
  at: V3;
}

export type IsClear = (
  x: number,
  y: number,
  z: number,
  margin: number
) => boolean;

/** A place for her beside the crowd, or null if nowhere is clear. */
export function berthFor(
  who: Rescuer,
  crowd: readonly InWater[],
  /** The way out to her, if only one will do; else her heading then. */
  ways: readonly (readonly [number, number])[],
  isClear: IsClear,
  from: number
): Rescue | null {
  if (crowd.length === 0) return null;
  const { shape, draughtM } = who;
  const half = Math.max(4, shape.reach);
  for (const more of [0, 14, 30])
    for (const [ux, uy] of ways) {
      // Along her, and out to her.
      const vx = -uy;
      const vy = ux;
      let far = -Infinity;
      let sum = 0;
      let lo = Infinity;
      let hi = -Infinity;
      for (const { at } of crowd) {
        far = Math.max(far, at[0] * ux + at[1] * uy);
        const v = at[0] * vx + at[1] * vy;
        sum += v;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      const mid = sum / crowd.length;
      const d = far + OFF_CROWD_M + half + more;
      for (const slide of [0, 40, -40, 85, -85])
        for (const way of [1, -1]) {
          const hx = vx * way;
          const hy = vy * way;
          // (Her own middle by the crowd's.)
          const v = mid + slide - (way * (shape.x0 + shape.x1)) / 2;
          const x = ux * d + vx * v;
          const y = uy * d + vy * v;
          if (!isHerWayClear(who, x, y, hx, hy, half, isClear)) continue;
          const cx = crowd.reduce((a, c) => a + c.at[0], 0) / crowd.length;
          const cy = crowd.reduce((a, c) => a + c.at[1], 0) / crowd.length;
          const r: Rescue = {
            ship: who.ship,
            from,
            alongT: from + COMES_S,
            to: from + COMES_S + WAVES_S,
            x,
            y,
            yaw: Math.atan2(hy, hx),
            draughtM,
            ux: -ux,
            uy: -uy,
            nets: [],
            crowd: { x: cx, y: cy, wide: hi - lo },
            busyM: 0,
            roomM: roomBy(x, y, hx, hy, -ux, -uy, half, isClear),
          };
          netsInto(r, shape);
          if (r.nets.length >= 6) return r;
        }
    }
  return null;
}

function isHerWayClear(
  who: Rescuer,
  x: number,
  y: number,
  hx: number,
  hy: number,
  half: number,
  isClear: IsClear
): boolean {
  const { x0, x1 } = who.shape;
  // Where she lies, and all the way back along her course.
  for (let u = x1 + 8; u >= x0 - COMES_M; u -= 14)
    for (const w of [-half, 0, half])
      for (const z of [0.5, -1.5, -who.draughtM])
        if (!isClear(x + hx * u - hy * w, y + hy * u + hx * w, z, CLEAR_M))
          return false;
  return true;
}

/** How far out from her side it is clear, high and low, along all of her. */
function roomBy(
  x: number,
  y: number,
  hx: number,
  hy: number,
  ux: number,
  uy: number,
  half: number,
  isClear: IsClear
): number {
  let room = ROOM_M;
  for (let v = -150; v <= 150; v += 30)
    for (let d = half + 6; d < half + room; d += 6)
      if (
        [2, 14, 26].some(
          (z) => !isClear(x + hx * v + ux * d, y + hy * v + uy * d, z, 2)
        )
      )
        room = Math.min(room, d - half);
  return room;
}

/** Her nets, a couple of metres apart along the lowest rail facing them. */
function netsInto(r: Rescue, shape: SplashShape): void {
  const c = Math.cos(r.yaw);
  const s = Math.sin(r.yaw);
  // Port is +y of hers.
  const side = -s * r.ux + c * r.uy > 0 ? 1 : -1;
  const best = new Map<number, (typeof shape.spots)[number]>();
  for (const p of shape.spots) {
    if (p.y * side <= 0 || p.ny * side < 0.8 || p.room < 1.2) continue;
    if (p.z - r.draughtM < 2) continue;
    const k = Math.round(p.x / 2.2);
    const was = best.get(k);
    if (!was || p.z < was.z) best.set(k, p);
  }
  const earth = (x: number, y: number, z: number): V3 => [
    r.x + x * c - y * s,
    r.y + x * s + y * c,
    z,
  ];
  for (const p of [...best.values()].sort((a, b) => a.x - b.x)) {
    // Out past the widest she is on the way up.
    let out = Math.abs(p.y);
    for (let z = r.draughtM - 0.5; z <= p.z + 0.5; z += 0.8)
      out = Math.max(out, hullHalfBreadth(shape.hull, p.x, z));
    r.nets.push({
      foot: earth(p.x, side * (out + 0.5), 0),
      top: earth(p.x, side * (out + 0.35), p.z - r.draughtM),
      // Her deck's own edge may be in from her widest.
      rows: Math.max(
        1,
        Math.min(4, Math.floor((p.room - (out - Math.abs(p.y)) - 0.3) / 0.75))
      ),
    });
  }
}

/** Somebody's times from the water to her deck, filled in by `boardAll`. */
export interface Boarder extends InWater {
  swimT: number;
  reachT: number;
  climbT: number;
  safeT: number;
  net?: NetWay;
}

/**
 * Everybody to a net and up it; false for those with no clear way (they are
 * left out of the plan). Sets when the rescue is over.
 */
export function boardAll(
  r: Rescue,
  people: readonly Boarder[],
  /** Not off for her before this: they are still swimming out. */
  readyT: (i: number) => number,
  isWayClear: (a: V3, b: V3) => boolean
): boolean[] {
  const load = r.nets.map(() => ({ n: 0, lastT: -Infinity }));
  const perp = [-r.uy, r.ux];
  const nets = r.nets.map((n) => n.foot[0] * perp[0] + n.foot[1] * perp[1]);
  // The nearest first, so nobody waits for somebody further off.
  const order = people
    .map((p, i) => ({
      i,
      d: (p.at[0] - r.x) * r.ux + (p.at[1] - r.y) * r.uy,
    }))
    .sort((a, b) => a.d - b.d);
  const ok = people.map(() => false);
  let lastT = r.alongT;
  for (const { i } of order) {
    const p = people[i];
    const along = p.at[0] * perp[0] + p.at[1] * perp[1];
    let best = 0;
    let least = Infinity;
    for (let k = 0; k < nets.length; k += 1) {
      const cost = Math.abs(nets[k] - along) + load[k].n * 7;
      if (cost < least) {
        least = cost;
        best = k;
      }
    }
    const net = r.nets[best];
    if (!isWayClear(p.at, net.foot)) continue;
    const d = Math.hypot(net.foot[0] - p.at[0], net.foot[1] - p.at[1]);
    const ms = Math.max(SWIMS_MS[0], Math.min(SWIMS_MS[1], d / LONGEST_SWIM_S));
    const off = Math.max(readyT(i), r.from + 3 + ((i * 0.618) % 1) * 7);
    const reachT = Math.max(off + d / ms, r.alongT + 0.6 + ((i * 0.37) % 1));
    const l = load[best];
    p.swimT = reachT - d / ms;
    p.reachT = reachT;
    p.climbT = Math.max(reachT + 0.3, l.lastT + NEXT_S);
    l.lastT = p.climbT;
    p.safeT = p.climbT + (net.top[2] + 1.2) / CLIMB_MS + STEP_OVER_S;
    // Their place on deck: in rows at the rail, two abreast.
    const k = l.n;
    l.n += 1;
    const row = Math.floor(k / 2);
    const inM = 0.95 + row * 0.75;
    const sideways = (k % 2 ? 0.55 : -0.55) + (row % 2 ? 0.2 : 0);
    p.net = {
      foot: net.foot,
      top: net.top,
      stand: [
        net.top[0] - r.ux * inM + perp[0] * sideways,
        net.top[1] - r.uy * inM + perp[1] * sideways,
        net.top[2],
      ],
      goesIn: row >= net.rows,
    };
    lastT = Math.max(lastT, p.safeT);
    ok[i] = true;
  }
  r.to = lastT + WAVES_S;
  // Where most of them climb: the camera goes there.
  const c = Math.cos(r.yaw);
  const s = Math.sin(r.yaw);
  const at = r.nets.map((n) => (n.foot[0] - r.x) * c + (n.foot[1] - r.y) * s);
  let most = -1;
  at.forEach((a) => {
    const n = at.reduce(
      (sum, b, k) => sum + (Math.abs(b - a - 8) < 15 ? load[k].n : 0),
      0
    );
    if (n <= most) return;
    most = n;
    r.busyM = a + 8;
  });
  return ok;
}

export interface RescueShipState {
  /** How far back along her course she still is (m), and her speed (m/s). */
  back: number;
  way: number;
  x: number;
  y: number;
}

/** Where she is at `t`; null before she is in sight. */
export function rescueShipAt(
  r: Rescue,
  t: number,
  out: RescueShipState
): RescueShipState | null {
  if (t < r.from) return null;
  const left = Math.max(0, r.alongT - t) / COMES_S;
  out.back = COMES_M * left * left;
  out.way = (2 * COMES_M * left) / COMES_S;
  out.x = r.x - Math.cos(r.yaw) * out.back;
  out.y = r.y - Math.sin(r.yaw) * out.back;
  return out;
}

/** Whether she is there at a shown time (seen from the first moment). */
export function isRescueOn(r: Rescue | null | undefined, t: number): boolean {
  return !!r && t >= r.from;
}

/**
 * The movie camera on it (earth), 0..1 through: in with her over the heads
 * of the crowd, down to the nets, and up for everybody waving on deck.
 */
export function rescueShotAt(
  r: Rescue,
  t: number,
  aspect: number,
  out: { at: V3; look: V3 }
): boolean {
  if (t < r.from || t > r.to + 1e6) return false;
  const u = Math.max(0, Math.min(1, (t - r.from) / (r.to - r.from)));
  const vx = Math.cos(r.yaw);
  const vy = Math.sin(r.yaw);
  const back = Math.max(0, r.alongT - t) / COMES_S;
  const wide = Math.max(70, Math.min(130, r.crowd.wide));
  // A narrow screen stands further off.
  const far = aspect < 1 ? 1.5 : 1;
  const come = smooth(1 - back);
  const tall = Math.max(7, r.nets[0]?.top[2] ?? 7);
  // Down to the nets where most of them climb, then back for all of her.
  const near = smooth((u - 0.36) / 0.16) * (1 - smooth((u - 0.74) / 0.16));
  const last = smooth((u - 0.74) / 0.2);
  // From the far end of her; close in, when another hull is in the way.
  const side = r.busyM > 0 === r.roomM < 150 ? 1 : -1;
  const cx = r.x + r.ux * 12;
  const cy = r.y + r.uy * 12;
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  // Out from her side over the crowd, and along her.
  const wideOff = wide * (1.1 - 0.2 * come) + 22;
  const slide = 16 * ((u - 0.55) / 0.2);
  const wanted =
    far * mix(mix(wideOff, 24 + tall * 1.5, near), 52 + tall * 1.6, last);
  // Another hull there: between the two of them, and along instead.
  const most = r.roomM < ROOM_M ? Math.max(14, r.roomM * 0.55 - 12) : ROOM_M;
  const off = Math.min(wanted, most);
  const squeezed = Math.sqrt(Math.max(0, wanted * wanted - off * off));
  const along = mix(
    mix(-24 * (1 - come) + 45 * come * side, r.busyM + side * 20 + slide, near),
    r.busyM + side * 62,
    last
  );
  const by = along + side * squeezed;
  out.at[0] = cx + r.ux * off + vx * by;
  out.at[1] = cy + r.uy * off + vy * by;
  out.at[2] = mix(mix(22, 5.5 + tall * 0.35, near), tall + 14, last);
  // Toward her as she comes, then the nets, then along her rail.
  const look = mix(
    mix(-110 * Math.pow(back, 1.3), r.busyM + slide * 0.7, near),
    r.busyM * 0.6,
    last
  );
  const out_ = mix(8, 0, Math.max(near, last));
  out.look[0] = cx + vx * look + r.ux * out_;
  out.look[1] = cy + vy * look + r.uy * out_;
  out.look[2] = mix(mix(5, tall * 0.55, near), tall * 0.8, last);
  return true;
}

function smooth(u: number): number {
  const c = u < 0 ? 0 : u > 1 ? 1 : u;
  return c * c * (3 - 2 * c);
}
