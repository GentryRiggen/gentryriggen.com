import { shownAtClock, storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import { DORIA_CLOCK_LAPSE } from "@/lib/shipwreck/ships/doria";
import type { BodyPose } from "@/lib/shipwreck/sim/track";

/**
 * The Andrea Doria's night around her (spec R10; README "The Andrea
 * Doria's night"), pure of three.js: where the Île de France stands off
 * with every light on, the box-and-light plan of her stand-in, and the
 * small plane circling in the morning (the photographers). She steams away
 * for New York at dawn, as she did, long before the Doria rolls over.
 * `DoriaScene`
 * draws them; her shots (`doriaShots.ts`) frame them.
 *
 * Times are her clock's (seconds after 11:10 PM) put on the shown clock
 * by her lapse (`shownAtClock`): what was there at 2 AM is there at the
 * shown second her clock reads 2 AM.
 */

/** Seconds after 11:10 PM of a time on her night or the next morning. */
export function doriaClockS(h: number, m = 0): number {
  const s = h * 3600 + m * 60;
  const start = 23 * 3600 + 10 * 60;
  return s >= start ? s - start : s + 86400 - start;
}

/** The shown second her clock reads `h:m`. */
export function doriaShownAt(h: number, m = 0): number {
  return shownAtClock({ clockLapse: DORIA_CLOCK_LAPSE }, doriaClockS(h, m));
}

// ---------------------------------------------------------------------------
// The Île de France.

/**
 * The French Line's Île de France (1927; her two funnels from her 1949
 * refit): 241 m overall, 28 m beam [GOL]. Ours, a look from a kilometre
 * off: a black hull, two tiers of white upperworks, two red funnels with
 * black tops (the French Line's colours; no logo), two masts.
 */
export const ILE = {
  lengthM: 241,
  beamM: 28,
  /** Her hull's top over the sea (m, ours). */
  freeboardM: 14,
  /** Her two funnels' x (m from her middle, forward +) and top (m). */
  funnelX: [16, -22] as const,
  funnelTopM: 46,
} as const;

/** She came up from astern of the Doria at about 1:45 AM (ours). */
export const ILE_COMES_S = doriaShownAt(1, 45);
/** Stopped and standing off at about 2 AM [WP-AD], all her lights on. */
export const ILE_STANDS_S = doriaShownAt(2, 0);
/**
 * Where she stood off (ours: no account gives it): abaft the Doria's
 * starboard beam, her low side, where the boats came down, about 1.2 km
 * off, heading as the Doria did; her port side and her lights toward her.
 * In the Doria's level frame (x along her heading, y to port), m.
 */
export const ILE_STATION: readonly [number, number] = [-250, -1150];
/** Where she came from: astern, out of what was left of the fog. */
const ILE_FROM: readonly [number, number] = [-4500, -1500];

/**
 * She steamed away for New York at dawn with the people she had rescued
 * (about 5:45 AM, ours; she docked there that day [WP-AD]): long gone
 * when the Doria rolled over. Ahead along her heading, working up to
 * `ILE_LEAVE_MS` over `ILE_LEAVE_RAMP_S` of the clock (ours), fading out
 * from `ILE_FADE_FROM_M` to `ILE_GONE_M` away (the morning haze).
 */
export const ILE_LEAVES_S = doriaShownAt(5, 45);
export const ILE_LEAVE_MS = 10;
export const ILE_LEAVE_RAMP_S = 600;
export const ILE_FADE_FROM_M = 8000;
export const ILE_GONE_M = 14000;

/** How far ahead of her station she has steamed at shown time t (m). */
export function ileLeftM(t: number): number {
  if (t <= ILE_LEAVES_S) return 0;
  const c =
    storyClockS({ clockLapse: DORIA_CLOCK_LAPSE }, t) - doriaClockS(5, 45);
  const ramp = ILE_LEAVE_RAMP_S;
  return c < ramp
    ? (0.5 * ILE_LEAVE_MS * c * c) / ramp
    : 0.5 * ILE_LEAVE_MS * ramp + ILE_LEAVE_MS * (c - ramp);
}

/** Her place and heading on the sea (scene axes: x, and earth y = −z). */
export interface IlePose {
  x: number;
  y: number;
  yaw: number;
  /** 0 not yet come (or gone), 1 there; between, fading as she leaves. */
  shown: number;
}

/**
 * The Île de France at shown time `t` round the Doria's level pose `b`
 * (her place now; the liner keeps station on her through the night),
 * written into `out`. Not shown before `ILE_COMES_S`; from `ILE_LEAVES_S`
 * she steams away ahead and fades, gone past `ILE_GONE_M`.
 */
export function ilePoseInto(
  b: Pick<BodyPose, "x" | "y" | "yaw">,
  t: number,
  out: IlePose
): IlePose {
  const u = Math.min(
    1,
    Math.max(0, (t - ILE_COMES_S) / Math.max(1, ILE_STANDS_S - ILE_COMES_S))
  );
  // Slowing as she comes up (ease out).
  const e = 1 - (1 - u) * (1 - u);
  const left = ileLeftM(t);
  const lx = ILE_FROM[0] + (ILE_STATION[0] - ILE_FROM[0]) * e + left;
  const ly = ILE_FROM[1] + (ILE_STATION[1] - ILE_FROM[1]) * e;
  const c = Math.cos(b.yaw);
  const s = Math.sin(b.yaw);
  out.x = b.x + c * lx - s * ly;
  out.y = b.y + s * lx + c * ly;
  out.yaw = b.yaw;
  const fade = Math.min(
    1,
    Math.max(0, (left - ILE_FADE_FROM_M) / (ILE_GONE_M - ILE_FADE_FROM_M))
  );
  out.shown = t >= ILE_COMES_S ? 1 - fade : 0;
  return out;
}

/** A box of her stand-in: centre, size (her frame, three axes), colour. */
export interface IleBox {
  c: readonly [number, number, number];
  s: readonly [number, number, number];
  color: number;
  /** How much her own floodlights light it at night (0–1). */
  glow: number;
}

const WHITE = 0xe6e3da;
const RED = 0xc23a22;
const FUNNEL_BLACK = 0x0c0c0d;
const MAST = 0xb8b2a4;

/** Her hull's half-breadth at x (m): full amidships, a fine bow, a round stern. */
export function ileHalfBreadth(x: number): number {
  const half = ILE.lengthM / 2;
  const hb = ILE.beamM / 2;
  if (x > 60) {
    const u = Math.min(1, (x - 60) / (half - 60));
    return hb * Math.sqrt(Math.max(0, 1 - u * u * u));
  }
  if (x < -95) {
    const u = Math.min(1, (-95 - x) / (half - 95));
    return hb * Math.sqrt(Math.max(0, 1 - u * u)) * 0.85 + hb * 0.15 * (1 - u);
  }
  return hb;
}

/** Her upperworks, funnels and masts (the hull is lofted apart). */
export function ileBoxes(): IleBox[] {
  const f = ILE.freeboardM;
  const boxes: IleBox[] = [
    // The long promenade tier and the shorter tier over it.
    { c: [-12, f + 4, 0], s: [150, 8, 24], color: WHITE, glow: 0.35 },
    { c: [-6, f + 11, 0], s: [104, 6, 20], color: WHITE, glow: 0.3 },
    // Her bridge front over the tiers.
    { c: [44, f + 16, 0], s: [8, 4, 18], color: WHITE, glow: 0.3 },
    // Forecastle and poop houses.
    { c: [92, f + 1.5, 0], s: [18, 3, 12], color: WHITE, glow: 0.15 },
    { c: [-100, f + 1.5, 0], s: [16, 3, 14], color: WHITE, glow: 0.15 },
    // Masts.
    { c: [70, f + 20, 0], s: [0.8, 40, 0.8], color: MAST, glow: 0.1 },
    { c: [-70, f + 18, 0], s: [0.8, 36, 0.8], color: MAST, glow: 0.1 },
  ];
  for (const fx of ILE.funnelX) {
    const base = f + 14;
    const top = ILE.funnelTopM;
    const black = 4.5;
    boxes.push(
      {
        c: [fx, (base + top - black) / 2, 0],
        s: [13, top - black - base, 8],
        color: RED,
        glow: 0.4,
      },
      {
        c: [fx, top - black / 2, 0],
        s: [13, black, 8],
        color: FUNNEL_BLACK,
        glow: 0,
      }
    );
  }
  return boxes;
}

/**
 * Her lights (her frame, three axes): portholes in two rows along her
 * hull, the windows of both tiers, the lamps along her boat deck's edge,
 * on both sides; each with its brightness (linear, over 1 to bloom).
 */
export function ileLights(): { p: [number, number, number]; k: number }[] {
  const out: { p: [number, number, number]; k: number }[] = [];
  const f = ILE.freeboardM;
  const half = ILE.lengthM / 2;
  for (const side of [1, -1]) {
    for (const y of [f - 8, f - 4.5])
      for (let x = -half + 14; x < half - 18; x += 3.2)
        out.push({ p: [x, y, side * (ileHalfBreadth(x) + 0.2)], k: 1.6 });
    for (const y of [f + 2.5, f + 5.5])
      for (let x = -86; x <= 62; x += 2.6)
        out.push({ p: [x, y, side * 12.2], k: 2.2 });
    for (let x = -57; x <= 45; x += 3)
      out.push({ p: [x, f + 11.5, side * 10.2], k: 2.2 });
    // Her boat deck's floodlights, brighter, along her edge.
    for (let x = -80; x <= 56; x += 9)
      out.push({ p: [x, f + 8.6, side * 12.6], k: 4.5 });
  }
  // Her masthead and her funnels' floods.
  out.push({ p: [70, f + 40, 0], k: 5 });
  out.push({ p: [-70, f + 36, 0], k: 4 });
  return out;
}

// ---------------------------------------------------------------------------
// The plane over her in the morning.

/** From about 8 AM: the photographers' small plane (Harry Trask's, [PUL]). */
export const PLANE_FROM_S = doriaShownAt(8, 0);
/** Its circle round her (m) and its height (m), ours. */
export const PLANE_CIRCLE_M = 420;
export const PLANE_HEIGHT_M = 230;
/** One circle in shown seconds (about 90 real seconds at ×3, ours). */
export const PLANE_LAP_S = 32;

/** Its place (scene axes) and yaw at shown time t, circling `centre`. */
export function planePoseInto(
  centre: Pick<BodyPose, "x" | "y">,
  t: number,
  out: { x: number; y: number; z: number; yaw: number; shown: boolean }
): typeof out {
  const a = ((t - PLANE_FROM_S) / PLANE_LAP_S) * Math.PI * 2;
  out.x = centre.x + Math.cos(a) * PLANE_CIRCLE_M;
  out.y = centre.y + Math.sin(a) * PLANE_CIRCLE_M;
  out.z = PLANE_HEIGHT_M + Math.sin(a * 0.5) * 15;
  // Counter-clockwise seen from above: heading along the circle.
  out.yaw = a + Math.PI / 2;
  out.shown = t >= PLANE_FROM_S;
  return out;
}
