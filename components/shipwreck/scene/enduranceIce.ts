import { halfBreadthAt } from "@/lib/shipwreck/dive/scatter";
import {
  ENDURANCE_LEAD_TIMES,
  ENDURANCE_TIMES,
} from "@/lib/shipwreck/ships/endurance";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";

/**
 * The Endurance's month in the pack ice, laid out (spec R9; README "The
 * Endurance's month in the ice"), pure of three.js: where the pressure
 * ridges and the ice heaped against her lie and when each heap comes, the
 * camp on the floe, the eight emperor penguins, the lead that opens round
 * her at the release and closes after her, her masts' fall, and how hard
 * the floes squeeze her (the sounds). Every place is in the scene's axes
 * (three.js: x along her heading at the first event, y up, z to
 * starboard), her midships at the origin where she lies in the pool (the
 * ice holds her there: she never moves off it until she goes). Every size
 * and place is ours unless it says otherwise; times are her story's
 * (`ENDURANCE_TIMES`, shown seconds), the same for any ship in it.
 */

const T = ENDURANCE_TIMES;

/**
 * The ice's top: the sea's surface, where the sea draws the floe
 * (`Sea.tsx`, `ICE`). A floe's few tens of centimetres of freeboard are
 * left out (they would fight the sea's surface for depth far off).
 */
export const ICE_TOP_M = 0;

/** A deterministic hash in [0, 1). */
export function hash01(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------
// Her footprint in the pool.

/** Her hull at her waterline: bow and stern x and her half-beam. */
export interface Footprint {
  bow: number;
  stern: number;
  half: number;
  /** Her half-breadth at her waterline at x (0 off her ends). */
  hb(x: number): number;
}

export function footprintOf(
  spec: Pick<ShipSpec, "stations" | "draught" | "beam">
): Footprint {
  const xs = spec.stations.map((s) => s.x);
  const bow = Math.max(...xs);
  const stern = Math.min(...xs);
  const z = spec.draught;
  return {
    bow,
    stern,
    half: spec.beam / 2,
    hb: (x: number) =>
      x <= stern || x >= bow ? 0 : halfBreadthAt(spec as ShipSpec, x, z),
  };
}

// ---------------------------------------------------------------------------
// Ice blocks: the pressure ridges and the heaps against her.

/**
 * One block of ice: its centre, size (x along its yaw, y up, z across),
 * yaw and tumble (rad), its shade (0 white to 1 blue-grey), and when it is
 * there (shown s, `[from, to)`).
 */
export interface IceBlock {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  yaw: number;
  tilt: number;
  roll: number;
  shade: number;
  from: number;
  to: number;
}

/** The lead opens round her this long before the release (shown s). */
export const LEAD_OPENS_S = 6;
/** ...and is wide open this long after it. */
export const LEAD_OPEN_S = 8;
/** The ice closes over her from this long after she is under... */
export const LEAD_CLOSE_AFTER_S = 2;
/** ...over this long (shown s). */
export const LEAD_CLOSE_S = 16;

/** When the ice has closed over her (`sankAtT`: she is under). */
export function iceClosedAt(sankAtT: number | null): number {
  return (sankAtT ?? T.release + 46) + LEAD_CLOSE_AFTER_S + LEAD_CLOSE_S;
}

/** Ridges: a few long lines of tumbled blocks across the field. */
interface Ridge {
  x0: number;
  z0: number;
  dirDeg: number;
  len: number;
  /** Blocks per metre. */
  dense: number;
  /** Its blocks' biggest size (m). */
  big: number;
}

/**
 * The ridges (ours, from Hurley's photographs and South's "hedgerows"
 * marking the pressure lines): two close to her that the pressure has
 * driven toward her (60–120 m), more out to a kilometre and a half,
 * thinning with distance (the haze takes the far ones).
 */
const RIDGES: readonly Ridge[] = [
  { x0: -30, z0: -72, dirDeg: 8, len: 260, dense: 0.9, big: 3.2 },
  { x0: 40, z0: 95, dirDeg: -15, len: 300, dense: 0.8, big: 3.4 },
  { x0: -150, z0: 20, dirDeg: 80, len: 260, dense: 0.6, big: 3 },
  { x0: 240, z0: -40, dirDeg: 70, len: 320, dense: 0.55, big: 3.2 },
  { x0: 60, z0: -330, dirDeg: -5, len: 600, dense: 0.4, big: 4 },
  { x0: -60, z0: 380, dirDeg: 12, len: 650, dense: 0.4, big: 4 },
  { x0: -520, z0: -160, dirDeg: 60, len: 700, dense: 0.3, big: 4.5 },
  { x0: 600, z0: 260, dirDeg: 110, len: 700, dense: 0.3, big: 4.5 },
  { x0: 200, z0: 900, dirDeg: -25, len: 1200, dense: 0.18, big: 5 },
  { x0: -300, z0: -900, dirDeg: 20, len: 1200, dense: 0.18, big: 5 },
  { x0: 1300, z0: -200, dirDeg: 95, len: 1500, dense: 0.12, big: 6 },
  { x0: -1300, z0: 300, dirDeg: 85, len: 1500, dense: 0.12, big: 6 },
];

/** Keep the field clear here (the camp's floe, the penguins' crack). */
function clearOf(x: number, z: number): boolean {
  const near = (cx: number, cz: number, r: number) =>
    (x - cx) ** 2 + (z - cz) ** 2 < r * r;
  return (
    !near(CAMP.x, CAMP.z, 55) &&
    !near(CRACK.x, CRACK.z, 22) &&
    // Her pool and the flat ice the boats were dragged over.
    !(Math.abs(x) < 50 && Math.abs(z) < 45)
  );
}

function ridgeBlocks(): IceBlock[] {
  const out: IceBlock[] = [];
  RIDGES.forEach((r, ri) => {
    const a = (r.dirDeg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    const n = Math.round(r.len * r.dense * 1.6);
    for (let k = 0; k < n; k += 1) {
      const h = (j: number) => hash01(ri * 1000 + k, j);
      const s = (k / n - 0.5) * r.len;
      // A ridge wanders a little and is highest along its middle.
      const wander = Math.sin(s * 0.013 + ri) * 9 + Math.sin(s * 0.041) * 3;
      const off = (h(1) - 0.5) * 9;
      const x = r.x0 + ux * s - uz * (wander + off);
      const z = r.z0 + uz * s + ux * (wander + off);
      if (!clearOf(x, z)) continue;
      const crest = 1 - Math.min(1, Math.abs(off) / 4.5);
      const size = r.big * (0.4 + 0.6 * h(2)) * (0.5 + 0.5 * crest);
      out.push({
        x,
        // Piled up along its crest: the blocks there stand on others.
        y: ICE_TOP_M + size * (0.1 + 0.35 * crest * h(10)),
        z,
        sx: size * (0.8 + 0.6 * h(3)),
        sy: size * (0.3 + 0.3 * h(4)),
        sz: size * (0.6 + 0.5 * h(5)),
        yaw: a + (h(6) - 0.5) * 1.4,
        tilt: (h(7) - 0.5) * 1.3,
        roll: (h(8) - 0.5) * 0.9,
        shade: h(9),
        from: -Infinity,
        to: Infinity,
      });
    }
  });
  return out;
}

/**
 * The heaps of ice the floes drove against her, each from its moment
 * (ours, placed from South and the photographs): along her starboard side
 * when they heel her (18 Oct 16:45); her starboard quarter at the squeeze
 * that twisted her sternpost (24 Oct); her starboard side when her
 * planking opened (26 Oct); round her stern at the climax (27 Oct 16:00);
 * over her forecastle in the night ("The ice had driven over the
 * forecastle" [S], 28 Oct, ours by the time her light went out); and more
 * over her bows by Ocean Camp ("her bows overridden and buried" [S]).
 * Gone as the lead opens round her; a jumble lies where she was once the
 * ice has closed over her.
 */
interface Heap {
  from: number;
  /** Ship x range, side (+1 starboard, -1 port, 0 over her), blocks. */
  x0: number;
  x1: number;
  side: 1 | -1 | 0;
  n: number;
  /** The tallest a block stands over the ice (m). */
  high: number;
}

function heapsOf(fp: Footprint): Heap[] {
  const L = fp.bow - fp.stern;
  const at = (u: number) => fp.stern + L * u;
  return [
    { from: T.heel, x0: at(0.2), x1: at(0.85), side: 1, n: 26, high: 1.6 },
    { from: T.heel, x0: at(0.1), x1: at(0.4), side: -1, n: 8, high: 0.9 },
    { from: T.squeeze, x0: at(0.02), x1: at(0.3), side: 1, n: 22, high: 2.4 },
    { from: T.squeeze, x0: at(0.02), x1: at(0.2), side: -1, n: 10, high: 1.6 },
    { from: T.planks, x0: at(0.3), x1: at(0.85), side: 1, n: 26, high: 2.6 },
    { from: T.planks, x0: at(0.4), x1: at(0.9), side: -1, n: 14, high: 1.8 },
    { from: T.climax, x0: at(-0.06), x1: at(0.12), side: 1, n: 16, high: 3 },
    { from: T.climax, x0: at(-0.06), x1: at(0.12), side: -1, n: 14, high: 2.6 },
    { from: T.lightCut, x0: at(0.78), x1: at(1.06), side: 0, n: 30, high: 2.6 },
    { from: T.lightCut, x0: at(0.7), x1: at(1), side: 1, n: 12, high: 2.8 },
    { from: T.oceanCamp, x0: at(0.6), x1: at(1.08), side: 0, n: 34, high: 3 },
    {
      from: T.oceanCamp,
      x0: at(0.5),
      x1: at(0.95),
      side: -1,
      n: 16,
      high: 2.6,
    },
  ];
}

/**
 * Abreast her waist the heaps lie low (shares of her length from her
 * stern; ours): where her sides split widest (`enduranceCracks.ts`), so
 * the camera sees it.
 */
const LOW_HEAP: readonly [number, number] = [0.24, 0.6];

function heapBlocks(
  fp: Footprint,
  leadFrom: number,
  closedAt: number
): IceBlock[] {
  const out: IceBlock[] = [];
  heapsOf(fp).forEach((hp, hi) => {
    for (let k = 0; k < hp.n; k += 1) {
      const h = (j: number) => hash01(5000 + hi * 100 + k, j);
      const x = hp.x0 + (hp.x1 - hp.x0) * h(1);
      const hb = Math.max(fp.hb(x), 0.6);
      const u = (x - fp.stern) / (fp.bow - fp.stern);
      const low = hp.side !== 0 && u > LOW_HEAP[0] && u < LOW_HEAP[1];
      const size = (0.7 + 1.5 * h(2)) * (low ? 0.6 : 1);
      let z: number;
      let y: number;
      if (hp.side === 0) {
        // Over her forecastle: across her, piled up from the ice.
        z = (h(3) - 0.5) * 2 * (hb + 1.5);
        y = ICE_TOP_M + hp.high * h(4) * 0.8;
      } else {
        // Against her side, leaning in, piled higher close to her and
        // lying on the floe further out.
        const out0 = h(3) * 4.5;
        const near = 1 - out0 / 4.5;
        z = hp.side * (hb + 0.3 + out0);
        y =
          ICE_TOP_M +
          0.25 +
          hp.high * near * near * (0.3 + 0.7 * h(4)) * (low ? 0.15 : 1);
      }
      out.push({
        x,
        y,
        z,
        sx: size * (1 + 0.8 * h(5)),
        sy: size * (0.35 + 0.3 * h(6)),
        sz: size * (0.7 + 0.5 * h(7)),
        yaw: (h(8) - 0.5) * 1.6,
        tilt: (h(9) - 0.5) * 1.2,
        roll: hp.side * (0.3 + 0.6 * h(10)),
        shade: 0.2 + 0.6 * h(11),
        from: hp.from + h(12) * 20,
        to: leadFrom,
      });
    }
  });
  // Where she was, once the ice has closed: a jumble of broken floe.
  for (let k = 0; k < 40; k += 1) {
    const h = (j: number) => hash01(9000 + k, j);
    const size = 0.8 + 1.8 * h(1);
    out.push({
      x: fp.stern + (fp.bow - fp.stern) * h(2),
      y: ICE_TOP_M + size * 0.1,
      z: (h(3) - 0.5) * 2 * (fp.half + 6),
      sx: size * (1 + 0.6 * h(4)),
      sy: size * 0.4,
      sz: size * (0.8 + 0.4 * h(5)),
      yaw: h(6) * 3.1,
      tilt: (h(7) - 0.5) * 0.8,
      roll: (h(8) - 0.5) * 0.8,
      shade: 0.3 + 0.5 * h(9),
      from: closedAt - LEAD_CLOSE_S * 0.5 + h(10) * LEAD_CLOSE_S * 0.5,
      to: Infinity,
    });
  }
  return out;
}

/**
 * Every block of ice in her story for a ship of footprint `fp`: the
 * ridges (always there) then the heaps (each from its time), so the heaps
 * come last. Her What if "The ice lets go" (`free`, R8): no squeeze, so
 * no heaps; the ridge blocks in the lead's way break up as it opens.
 */
export function iceBlocks(
  spec: Pick<ShipSpec, "stations" | "draught" | "beam">,
  sankAtT: number | null,
  free = false
): IceBlock[] {
  if (free) {
    const [a, b] = FREE_LEAD;
    return ridgeBlocks().map((k) =>
      (k.x / (a + 8)) ** 2 + (k.z / (b + 8)) ** 2 < 1
        ? { ...k, to: ENDURANCE_LEAD_TIMES.lead - 2 }
        : k
    );
  }
  const fp = footprintOf(spec);
  return [
    ...ridgeBlocks(),
    ...heapBlocks(fp, T.release - LEAD_OPENS_S, iceClosedAt(sankAtT)),
  ];
}

// ---------------------------------------------------------------------------
// The lead that opens round her (R9): her last dive and the ice closing.

/**
 * How open the lead round her is at `t` (0 closed, 1 wide open): opening
 * over the floe letting her go (`release`), wide while she goes, closing
 * over her once she is under (`sankAtT`).
 */
export function leadOpenAt(t: number, sankAtT: number | null): number {
  const smooth = (a: number, b: number, x: number) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const open = smooth(T.release - LEAD_OPENS_S, T.release + LEAD_OPEN_S, t);
  const under = (sankAtT ?? T.release + 46) + LEAD_CLOSE_AFTER_S;
  const close = smooth(under, under + LEAD_CLOSE_S, t);
  return open * (1 - close);
}

/**
 * Her What if's lead (R8, ours): a long lane of open water along her
 * heading, through her pool and out past her bow, its half-length and
 * half-width (m) when wide open; she steams about 320 m up it.
 */
export const FREE_LEAD: readonly [number, number] = [560, 46];

/** How open the What if's lead is at `t` (0 closed, 1 wide open). */
export function freeLeadOpenAt(t: number): number {
  const a = ENDURANCE_LEAD_TIMES.lead - 4;
  const b = ENDURANCE_LEAD_TIMES.lead + 14;
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** The lead's half-length and half-width when wide open (m). */
export function leadSizeOf(fp: Footprint): [number, number] {
  return [(fp.bow - fp.stern) / 2 + 12, fp.half + 10];
}

/** The pool of new grey ice round her (half-length, half-width, m). */
export function poolSizeOf(fp: Footprint): [number, number] {
  return [(fp.bow - fp.stern) / 2 + 22, fp.half + 16];
}

/**
 * Everybody jumps (1.86, just for fun): the ice opens into a wide pool off
 * her port side, away from the camp, for them and the boats that fetch them
 * (its middle, its half-length and half-width, m; `free`: beside the What
 * if's lead).
 */
export function jumpPoolOf(
  fp: Footprint,
  free = false
): { x: number; z: number; a: number; b: number } {
  const b = 135;
  const near = free ? FREE_LEAD[1] : fp.half + 16;
  const a = free ? FREE_LEAD[0] : Math.max(230, (fp.bow - fp.stern) / 2 + 120);
  return { x: (fp.bow + fp.stern) / 2, z: near - b, a, b };
}

/** The pool opens this long before the first of them jumps, over this long,
 *  and closes this long after the last, once their boats have gone. */
const JUMP_POOL_BEFORE_S = 40;
const JUMP_POOL_S = 18;
const JUMP_POOL_AFTER_S = 260;

/** How open that pool is at `t` (0 to 1), for these bursts of jumps. */
export function jumpPoolOpenAt(
  t: number,
  bursts: readonly { from: number; to: number }[]
): number {
  const ease = (x: number) => {
    const u = Math.min(1, Math.max(0, x / JUMP_POOL_S));
    return u * u * (3 - 2 * u);
  };
  let open = 0;
  for (const b of bursts)
    open = Math.max(
      open,
      ease(t - b.from + JUMP_POOL_BEFORE_S) *
        ease(b.to + JUMP_POOL_AFTER_S + JUMP_POOL_S - t)
    );
  return open;
}

// ---------------------------------------------------------------------------
// The penguins (26 October, 19:05 [S]).

/**
 * The crack they came out of, 100 yds off [S] (ours: off her port bow, so
 * the camera can hold them in front of her).
 */
export const CRACK = { x: 58, z: -78, yawDeg: 25, len: 16 } as const;
/** Eight emperor penguins [S]. */
export const PENGUINS = 8;
/** Out of the crack and walking (shown s from `T.penguins`). */
const WALK_S = 40;
/** They walk this far toward her [S]: "a little way" (m, ours). */
const WALK_M = 12;
/** Back into the crack after the boats are down (ours: they left). */
const LEAVE_T = T.boatsDown + 20;
const LEAVE_S = 15;

/** An emperor penguin's height (m): about 1.1 m standing. */
export const PENGUIN_H = 1.1;

export interface PenguinPose {
  x: number;
  y: number;
  z: number;
  /** Facing (rad about y, three.js: 0 faces +x). */
  yaw: number;
  /** 0 hidden to 1 there. */
  shown: number;
  /** Walking (waddles) or standing (calls, beak up). */
  walking: boolean;
}

/** Penguin `i`'s pose at shown `t` (into `out`). */
export function penguinPoseInto(
  i: number,
  t: number,
  out: PenguinPose
): PenguinPose {
  const start = T.penguins + i * 2.5;
  const h = (j: number) => hash01(700 + i, j);
  // Along the crack, then toward her.
  const a = (CRACK.yawDeg * Math.PI) / 180;
  const along = (i / (PENGUINS - 1) - 0.5) * CRACK.len * 0.7;
  const cx = CRACK.x + Math.cos(a) * along;
  const cz = CRACK.z + Math.sin(a) * along;
  const toShip = Math.atan2(-cz, -cx);
  const dirX = Math.cos(toShip);
  const dirZ = Math.sin(toShip);
  const walked =
    Math.min(1, Math.max(0, (t - start) / WALK_S)) *
    WALK_M *
    (0.7 + 0.5 * h(1));
  // Leaving: back to the crack and down into it.
  const back = Math.min(1, Math.max(0, (t - LEAVE_T - i) / LEAVE_S));
  const d = walked * (1 - back);
  out.x = cx + dirX * d + (h(2) - 0.5) * 2.5;
  out.z = cz + dirZ * d + (h(3) - 0.5) * 2.5;
  // Hopping out of the crack: up from the water over the first seconds.
  const rise = Math.min(1, Math.max(0, (t - start) / 2));
  const sink = Math.min(1, Math.max(0, (t - LEAVE_T - i - LEAVE_S) / 2));
  out.y = ICE_TOP_M - (1 - rise) * 1.2 - sink * 1.2;
  out.shown = t >= start && sink < 1 ? 1 : 0;
  out.walking = (t - start < WALK_S && back === 0) || (back > 0 && back < 1);
  // Walking toward her; standing, each turned its own way (looking about,
  // calling); going back, away from her.
  out.yaw =
    back > 0
      ? toShip + Math.PI + (h(4) - 0.5) * 0.4
      : out.walking
        ? toShip + (h(4) - 0.5) * 0.5
        : toShip + (h(5) - 0.5) * 3;
  return out;
}

// ---------------------------------------------------------------------------
// The camp on the floe and her boats on it.

/**
 * The camp's floe (three.js; ours): South's camp was 100 yds off, moved by
 * 20:00 on 27 October to a bigger floe "about 200 yds. away, just beyond
 * the bow"; Dump Camp the next day 200 yds off her starboard bow; Ocean
 * Camp from about 1 November a mile and a half off [S]. One camp here,
 * off her starboard bow about 130 m from her midships so it shares the
 * frame with her (a ruling: at a mile and a half she would be a speck).
 */
export const CAMP = { x: 112, z: 62 } as const;

/** Where her boats lay on the floe "a little way from the ship" [S] (26
 *  Oct 21:00), off her starboard side (ours), before the camp. */
export const BOATS_NEAR = { x: -8, z: 30 } as const;

/** The three boats' places on the ice (three.js, yaw), at shown `t`, or
 *  null while still aboard. Index as `ENDURANCE_BOATS`. */
export function iceBoatPlace(
  i: number,
  t: number
): { x: number; z: number; yaw: number } | null {
  if (t < T.boatsDown + i * 10) return null;
  if (t < T.abandon)
    return {
      x: BOATS_NEAR.x + (i - 1) * 9,
      z: BOATS_NEAR.z + i * 1.5,
      yaw: 0.1,
    };
  // At the camp: side by side on their sledges, bows toward her.
  return { x: CAMP.x + 6 + i * 4.5, z: CAMP.z - 18, yaw: Math.PI * 0.62 };
}

/** The boats' height over the ice: on their sledges (m). */
export const SLEDGE_H = 0.55;

/**
 * What is at the camp, with the times its parts are there (shown s): the
 * stores and sledges by the boats from 21:00 on 26 October; the tents,
 * the stores (and her crew, `StoryPeople`) at the camp from 17:00 on 27 October (the
 * tents pitched; ours, an hour before South's 20:00 on the second floe);
 * the look-out from Ocean Camp (planking on spars, the binnacle, a mast
 * with a flag [S]).
 */
export const CAMP_TIMES = {
  stores: T.boatsDown,
  camp: T.abandon,
  lookout: T.oceanCamp,
} as const;

/** The tents [S]: two pole tents and three hoop tents (place, yaw). */
export const TENTS: readonly {
  kind: "pole" | "hoop";
  x: number;
  z: number;
  yaw: number;
  size: number;
}[] = [
  { kind: "pole", x: CAMP.x - 8, z: CAMP.z - 4, yaw: 0.3, size: 1 },
  { kind: "pole", x: CAMP.x + 4, z: CAMP.z + 7, yaw: -0.2, size: 1.25 },
  { kind: "hoop", x: CAMP.x - 3, z: CAMP.z + 6, yaw: 0.4, size: 0.9 },
  { kind: "hoop", x: CAMP.x + 9, z: CAMP.z - 2, yaw: -0.5, size: 1.3 },
  { kind: "hoop", x: CAMP.x - 12, z: CAMP.z + 8, yaw: 1.2, size: 1 },
];

/** The look-out platform (Ocean Camp's): its place and the flag's height. */
export const LOOKOUT = { x: CAMP.x - 20, z: CAMP.z - 2, deck: 2.4, mast: 6 };

// ---------------------------------------------------------------------------
// Her rig falling (the Endurance only: her rig parts' handles).

/**
 * Her rig at shown `t` (spec R9, [S]): each part's turn about its pivot
 * (three.js axes, radians) and whether it is still there.
 *
 * - The rudder: split and torn out by the floe at the climax (27 Oct
 *   16:00 [S]).
 * - The jib-boom and bowsprit "snapped off during the night and now lay
 *   at right angles to the ship" [S] (ours: in the early-morning squeeze
 *   that cut her light): swung square to port and down onto the ice.
 * - The foretop and topgallant mast "came down with a run and hung in
 *   wreckage on the fore-mast, with the fore-yard vertical" [S] (28 Oct;
 *   ours 10:00): hanging down beside the lower mast to starboard.
 * - "The main-mast followed immediately, snapping off about 10 ft. above
 *   the main deck" [S]: over her starboard side onto the floe.
 * - Her mizzen and lower foremast stand.
 *
 * Each falls over `FALL_S` shown seconds, faster as it goes; reduced
 * motion: straight to where it ends.
 */
export interface RigTurn {
  /** About three.js x (her length), y (up) and z (across her). */
  x: number;
  y: number;
  z: number;
  shown: boolean;
  /** Its wires let go: snapped and tangled once it has started down. */
  wiresGone: boolean;
}

/** How long a mast takes to come down on screen (shown s, ours). */
export const FALL_S = 12;
/** The mainmast follows the foretop (shown s; "immediately" [S]). */
export const MAIN_AFTER_S = 5;

export const RIG_FALLS = {
  rudder: T.climax,
  bowsprit: T.lightCut,
  foreTop: T.mastsFall,
  foreYard: T.mastsFall + 1,
  mainUpper: T.mastsFall + MAIN_AFTER_S,
} as const;

/** 0 standing to 1 fallen, `t` after `from`. */
export function fallAt(t: number, from: number, still = false): number {
  if (t < from) return 0;
  if (still) return 1;
  const u = Math.min(1, (t - from) / FALL_S);
  return u * u;
}

export function rigTurnInto(
  part: string,
  t: number,
  still: boolean,
  out: RigTurn
): RigTurn {
  out.x = 0;
  out.y = 0;
  out.z = 0;
  out.shown = true;
  out.wiresGone = false;
  switch (part) {
    case "rudder":
      out.shown = t < RIG_FALLS.rudder;
      break;
    case "bowsprit": {
      const k = fallAt(t, RIG_FALLS.bowsprit, still);
      // Square to port (+y turns +x toward -z) and down to the ice.
      out.y = 1.45 * k;
      out.z = -0.28 * k;
      out.wiresGone = t >= RIG_FALLS.bowsprit;
      break;
    }
    case "fore-top":
      // Over to starboard and down: hanging beside the lower mast.
      out.x = 2.75 * fallAt(t, RIG_FALLS.foreTop, still);
      out.wiresGone = t >= RIG_FALLS.foreTop;
      break;
    case "fore-yard":
      // Its port arm down: the yard hanging vertical [S].
      out.x = -1.45 * fallAt(t, RIG_FALLS.foreYard, still);
      out.wiresGone = t >= RIG_FALLS.foreYard;
      break;
    case "main-upper":
      // Over her starboard side onto the floe.
      out.x = 1.72 * fallAt(t, RIG_FALLS.mainUpper, still);
      out.wiresGone = t >= RIG_FALLS.mainUpper;
      break;
  }
  return out;
}

// ---------------------------------------------------------------------------
// The squeeze (her sounds): how hard the floes press her.

/**
 * How hard the ice works on her at shown `t` (0 quiet to 1 at its worst,
 * ours from South's account): the heel; quiet days; the squeeze of 24
 * October and the night's pumping; the 26th's heavy pressure; the climax
 * and the night after; the masts; quiet in November; nothing once she is
 * gone.
 */
export function squeezeAt(t: number): number {
  const keys: readonly (readonly [number, number])[] = [
    [0, 0.1],
    [T.heel - 5, 0.15],
    [T.heel, 0.9],
    [T.upright - 10, 0.6],
    [T.upright, 0.7],
    [T.upright + 20, 0.15],
    [T.squeeze - 30, 0.2],
    [T.squeeze, 1],
    [T.pumps, 0.5],
    [T.cofferDam, 0.25],
    [T.planks - 30, 0.4],
    [T.planks, 1],
    [T.boatsDown + 30, 0.6],
    [T.climax - 30, 0.7],
    [T.climax, 1],
    [T.abandon, 0.9],
    [T.lightCut, 0.8],
    [T.mastsFall + 20, 0.7],
    [T.oceanCamp, 0.3],
    [T.release - 10, 0.3],
    [T.release, 0.8],
    [T.release + 46, 0],
  ];
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1)
    if (t <= keys[i][0]) {
      const [a, va] = keys[i - 1];
      const [b, vb] = keys[i];
      return va + ((vb - va) * (t - a)) / Math.max(1e-6, b - a);
    }
  return 0;
}

/**
 * Her ice's own sounds at her story's times (cue names, shown s): the
 * pistol-like cracks of the starting planks [S] on 24 October and from
 * the 26th's heavy pressure through the climax, a crash when the masts
 * come down, and the penguins' calls. Every run of her story has them.
 */
export const ENDURANCE_SCENE_CUES: readonly {
  t: number;
  cue: "crack" | "mastCrash" | "penguin";
}[] = [
  { t: T.heel, cue: "crack" },
  { t: T.squeeze, cue: "crack" },
  { t: T.squeeze + 6, cue: "crack" },
  { t: T.squeeze + 19, cue: "crack" },
  { t: T.planks, cue: "crack" },
  { t: T.planks + 2, cue: "crack" },
  { t: T.planks + 4, cue: "crack" },
  { t: T.penguins + 30, cue: "penguin" },
  { t: T.penguins + 55, cue: "penguin" },
  { t: T.penguins + 90, cue: "penguin" },
  { t: T.climax, cue: "crack" },
  { t: T.climax + 1.5, cue: "crack" },
  { t: T.climax + 4, cue: "crack" },
  { t: T.climax + 11, cue: "crack" },
  { t: T.lightCut, cue: "crack" },
  { t: RIG_FALLS.foreTop + FALL_S, cue: "mastCrash" },
  { t: RIG_FALLS.mainUpper + FALL_S, cue: "mastCrash" },
];
