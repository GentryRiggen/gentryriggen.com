import type { ShipId } from "../ships/types";
import type { SimTrack } from "../sim/track";

/**
 * What falls off her and is laid on the floor beside her wreck: the one
 * rule the scene draws by (components/shipwreck/scene/funnelWreck.ts,
 * mastWreck.ts, Effects.tsx) and the dive places its finds by
 * (`FindWhere` "fallen", lie.ts), so a find is on the floor exactly when
 * the scene draws that piece there. Pure.
 *
 * - A funnel (the Britannic's only: `laysFunnelsOnFloor`) topples at its
 *   `funnel-falls` event over FUNNEL_TOPPLE_S, then sinks to the floor
 *   over FUNNEL_SINK_S.
 * - The foremast comes down at her first landing, over MAST_LAY_S, only
 *   when she ends whole, sunk and on her side (listed 60° or more).
 */

/** Seconds the topple takes before a funnel sinks (Effects: 4.5 s). */
export const FUNNEL_TOPPLE_S = 4.5;
/** Seconds from a funnel's fall to lying on the floor (about 3 m/s down). */
export const FUNNEL_SINK_S = 40;
/** Seconds from the bow's landing to the mast lying on the floor. */
export const MAST_LAY_S = 30;
/** Lying on her side: her final list at least this (radians, 60°). */
const ON_SIDE_RAD = Math.PI / 3;

/** A piece the scene can lay on the floor: her foremast, or funnel i. */
export type FallenPiece = "foremast" | `funnel-${number}`;

/** Where a piece is at a moment: still on her, coming down, or down. */
export type FallenState = "standing" | "falling" | "floor";

/** Whether the scene lays this ship's toppled funnels on the floor. */
export function laysFunnelsOnFloor(ship: ShipId): boolean {
  return ship === "britannic";
}

/** When funnel `i` falls (its first `funnel-falls`), or null. */
export function funnelFallsAt(
  track: Pick<SimTrack, "events">,
  i: number
): number | null {
  for (const e of track.events)
    if (e.kind === "funnel-falls" && e.index === i) return e.t;
  return null;
}

const laysAt = new WeakMap<object, number | null>();

/**
 * When the foremast starts to come down: the first landing of her bow
 * (or stern), if she ends whole, sunk and on her side; else null.
 */
export function foremastLaysAt(
  track: Pick<SimTrack, "events" | "outcome" | "brokeAtT" | "frames">
): number | null {
  const known = laysAt.get(track);
  if (known !== undefined) return known;
  let t: number | null = null;
  const rest = track.frames[track.frames.length - 1]?.bodies[0];
  if (
    track.outcome === "sank" &&
    track.brokeAtT === null &&
    rest?.part === "whole" &&
    Math.abs(rest.roll) >= ON_SIDE_RAD
  ) {
    const land = track.events.find(
      (e) => e.kind === "bow-lands" || e.kind === "stern-lands"
    );
    t = land ? land.t : null;
  }
  laysAt.set(track, t);
  return t;
}

/** Where `piece` of `ship` is at shown time `t` in this run. */
export function fallenState(
  track: Pick<SimTrack, "events" | "outcome" | "brokeAtT" | "frames">,
  ship: ShipId,
  piece: FallenPiece,
  t: number
): FallenState {
  let from: number | null;
  let takes: number;
  if (piece === "foremast") {
    from = foremastLaysAt(track);
    takes = MAST_LAY_S;
  } else {
    if (!laysFunnelsOnFloor(ship)) return "standing";
    // It topples on her deck first, then sinks.
    from = funnelFallsAt(track, Number(piece.slice("funnel-".length)));
    takes = FUNNEL_TOPPLE_S + FUNNEL_SINK_S;
  }
  if (from === null || t <= from) return "standing";
  return t >= from + takes ? "floor" : "falling";
}
