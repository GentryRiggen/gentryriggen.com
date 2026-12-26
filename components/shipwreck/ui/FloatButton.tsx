"use client";

import { useStore } from "zustand";
import { floatFieldNow } from "@/components/shipwreck/scene/float/field";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import RoundFace from "./RoundFace";
import { ROUND } from "./styles";

/** Whether there is wreckage on the water to climb onto right now. */
export function useCanFloat(store: PlaybackStore): boolean {
  return useStore(store, (s) => floatFieldNow(s) !== null);
}

/**
 * Climb onto the wreckage (1.79), on the rail from just before she goes
 * under: one tap and the player is on the water on a big carved door.
 */
export default function FloatButton({ onFloat }: { onFloat: () => void }) {
  return (
    <button
      type="button"
      aria-label="Float on the wreckage"
      data-testid="shipwreck-float-rail"
      onClick={onFloat}
      className={ROUND}
    >
      <RoundFace icon="raft" word="Float" />
    </button>
  );
}
