import type { EntryContext } from "@/lib/shipwreck/interior";
import { roomWaterTargets } from "@/lib/shipwreck/interior";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { sampleTrack } from "@/lib/shipwreck/sim/track";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { walkMapFor } from "@/lib/shipwreck/walk";

/**
 * What the camera picker's rooms and the walk's Places panel both need to
 * decide what you can stand in right now: the walk map, the ship, the
 * sampled frame at the shown time and the rooms' water. Null for a ship you
 * cannot walk on or before the night has a frame.
 */
export function entryContextNow(
  store: PlaybackStore,
  spec: ShipSpec,
  target: ReturnType<typeof roomWaterTargets>
): EntryContext | null {
  const s = store.getState();
  const map = walkMapFor(spec.id);
  if (!map || !s.track || s.track.frames.length === 0) return null;
  return {
    map,
    spec,
    frame: sampleTrack(s.track, s.t),
    target,
    breakX: s.track.breakX,
  };
}
