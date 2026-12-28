import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";

/**
 * When the Tokio Express's containers go (pure, from the run's own frames):
 * they break loose as she rolls past `LOOSE_DEG`, in her own storm or in any
 * other story she is put in, never on a timer. The real boxes went at up to
 * 60 degrees [BBC]; the angle they let go at is ours (chains and corner
 * locks of her day were built for rolls of 30 degrees or so).
 */
export const LOOSE_DEG = 38;
/** Shown seconds from the first box moving: the toy box bursts, the last
 *  box goes over the side. */
export const BURST_AFTER_S = 3.4;
export const LAST_BOX_S = 6.5;

export interface Spill {
  /** Shown s the first box breaks loose. */
  t: number;
  /** Shown s the toy box bursts open. */
  burstT: number;
  /** Which way they fall (her lean then): + to port (ship y). */
  side: 1 | -1;
}

type Hers = Pick<ShipSpec, "id"> & Partial<Pick<ShipSpec, "lashed">>;

const spills = new WeakMap<SimTrack, { n: number; spill: Spill | null }>();

/** The run's spill, or null: no such roll (yet), lashed, or another ship. */
export function spillOf(track: SimTrack | null, ship: Hers): Spill | null {
  if (!track || ship.id !== "tokio" || ship.lashed) return null;
  const known = spills.get(track);
  if (known && (known.spill || known.n === track.frames.length))
    return known.spill;
  const f = track.frames.find((x) => Math.abs(x.listDeg) >= LOOSE_DEG);
  const spill: Spill | null = f
    ? { t: f.t, burstT: f.t + BURST_AFTER_S, side: f.listDeg < 0 ? 1 : -1 }
    : null;
  spills.set(track, { n: track.frames.length, spill });
  return spill;
}

/** Her furthest lean each way within `untilT` shown s of the wave. */
export function rollPeaks(
  track: SimTrack,
  untilT = 60
): { first: SimFrame; back: SimFrame | null } | null {
  let first: SimFrame | null = null;
  for (const f of track.frames)
    if (f.t >= 0 && f.t <= untilT)
      if (!first || Math.abs(f.listDeg) > Math.abs(first.listDeg)) first = f;
  if (!first) return null;
  let back: SimFrame | null = null;
  const sign = Math.sign(first.listDeg);
  for (const f of track.frames)
    if (f.t > first.t && f.t <= untilT && Math.sign(f.listDeg) === -sign)
      if (!back || Math.abs(f.listDeg) > Math.abs(back.listDeg)) back = f;
  return { first, back };
}
