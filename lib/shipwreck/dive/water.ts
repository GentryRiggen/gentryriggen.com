import { ARRIVAL_OFF_SHARE, arrivalOffM } from "./lie";
import type { DiveSite, DiveWaterLook } from "./types";

/**
 * How the water looks at a depth on a site (rulings R13, R14): one pure
 * function the scene reads for its fog, ambient light, daylight and lamp.
 *
 * - Daylight's share falls from 1 at the top to 0 at the site's
 *   `lightGoneM`, as the square of the depth still to go (quick at first,
 *   then a long dim tail: sunlit near 30 m, a dim glow at 90–120 m in
 *   clear water, nothing past the site's limit).
 * - Ambient is that daylight plus a whisper of fill (`WHISPER`), so a
 *   child can still see the window rim and the lit wreck reads against
 *   black.
 * - The fog's colour runs from the site's surface colour to its deep
 *   colour as the daylight goes.
 * - Visibility is the site's own (we only know it at the wreck, so it
 *   holds at every depth), and the fog is 95% at it at the wreck's real
 *   depth (FogExp2: exp(−(d·v)²) = 0.05). Below the depth where daylight
 *   is gone the fog thickens a little the deeper it goes (`DEPTH_THIN`
 *   thinner where daylight ends than at the wreck), so sinking through
 *   the black still feels like going deeper.
 * - Water murkier than the arrival allows (R10: the sub arrives
 *   `arrivalOffM` off her, at least 6 m, which is past the Lusitania's
 *   5 m) is fogged as if it were just clear enough for the arrival to
 *   stand at its share of the visibility (95% at 6 / 0.6 = 10 m there),
 *   so the first view shows her plating, not a dark slab. The reported
 *   visibility still sets the finding range and the draw distance.
 * - The lamp works harder as the daylight goes (times the site's
 *   `lampScale`), and reaches a little past the visibility or the
 *   arrival (there is nothing to light beyond the fog).
 */

/** The fill light left in the black (0..1). */
export const WHISPER = 0.04;
/**
 * How much thinner the fog is where daylight ends than at the wreck's real
 * depth (0..1): the depth cue in the black, small so the site's visibility
 * still reads.
 */
export const DEPTH_THIN = 0.2;
/** FogExp2 density × visibility for 95% fog: √(−ln 0.05). */
const FOG_95 = Math.sqrt(-Math.log(0.05));

const clamp01 = (v: number) => (v > 1 ? 1 : v > 0 ? v : 0);

/** Per-channel sRGB mix of two hex colours (u 0 → a, 1 → b). */
function mixHex(a: number, b: number, u: number): number {
  let out = 0;
  for (let shift = 16; shift >= 0; shift -= 8) {
    const ca = (a >> shift) & 0xff;
    const cb = (b >> shift) & 0xff;
    out |= Math.round(ca + (cb - ca) * u) << shift;
  }
  return out;
}

/** Daylight's share (0..1) at a depth on a site. */
export function daylightAt(site: DiveSite, depthM: number): number {
  const d = Number.isFinite(depthM) ? Math.max(0, depthM) : 0;
  const left = clamp01(1 - d / Math.max(1, site.water.lightGoneM));
  return left * left;
}

/**
 * The fog's depth cue (0..1, R14): 1 − DEPTH_THIN down to where daylight
 * ends, rising to 1 at the wreck's real depth and held there. A site whose
 * wreck lies in daylight has none (1).
 */
export function depthCue(site: DiveSite, depthM: number): number {
  const gone = site.water.lightGoneM;
  const span = site.realDepthM - gone;
  if (!(span > 0)) return 1;
  const d = Number.isFinite(depthM) ? depthM : 0;
  return 1 - DEPTH_THIN * (1 - clamp01((d - gone) / span));
}

export function diveWater(site: DiveSite, depthM: number): DiveWaterLook {
  const sun = daylightAt(site, depthM);
  const visibilityM = Math.max(1, site.water.visibilityM);
  const offM = arrivalOffM(visibilityM);
  const fogM = Math.max(visibilityM, offM / ARRIVAL_OFF_SHARE);
  const scale = site.water.lampScale;
  const lampScale = scale !== undefined && scale > 0 ? scale : 1;
  return {
    fog: mixHex(site.water.deep, site.water.surface, sun),
    density: (FOG_95 / fogM) * depthCue(site, depthM),
    ambient: WHISPER + (0.6 - WHISPER) * sun,
    sun,
    lamp: (0.55 + 0.45 * (1 - sun)) * lampScale,
    lampRangeM: Math.max(10, visibilityM * 1.5, offM * 2),
    visibilityM,
  };
}
