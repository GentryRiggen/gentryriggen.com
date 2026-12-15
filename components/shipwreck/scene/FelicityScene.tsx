"use client";

import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { hasCarFire } from "@/lib/shipwreck/felicity/fireState";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { useStore } from "zustand";
import FelicityCars from "./FelicityCars";
import FelicityFire from "./FelicityFire";
import type { SceneRuntime } from "./runtime";
import { towTimesFor } from "./towMotion";
import Tugs from "./Tugs";

/**
 * The Felicity Ace's two weeks (her spec's R4, R8, R9; README "The
 * Felicity Ace's burning cars"), for any ship in her story: the fire, the
 * smoke and the comic alarms, the salvors' tugs spraying and then towing
 * her, and (her own hull only) the scorch on her paint and her cars in
 * the see-through view. Her What if "The fire never starts" has none of it.
 */

interface FelicitySceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function FelicityScene({
  store,
  runtime,
  spec,
}: FelicitySceneProps) {
  const calmTow = useStore(store, (s) => s.towRun?.calmTow ?? false);
  const times = towTimesFor(spec, calmTow);
  const hers = spec.id === "felicity";
  return (
    <>
      {hers && <FelicityCars store={store} runtime={runtime} spec={spec} />}
      {hasCarFire(spec) && (
        <>
          <FelicityFire
            store={store}
            runtime={runtime}
            spec={spec}
            times={times}
          />
          <Tugs store={store} runtime={runtime} spec={spec} times={times} />
        </>
      )}
    </>
  );
}
