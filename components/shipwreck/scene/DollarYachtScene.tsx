"use client";

import { useMemo } from "react";
import { useStore } from "zustand";
import { dollarPeoplePlan } from "@/lib/shipwreck/leaky/people";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { lakeScaleFor } from "@/lib/shipwreck/ships/quarry";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import DollarPeople from "./DollarPeople";
import QuarryLake from "./QuarryLake";
import type { SceneRuntime } from "./runtime";

/**
 * The $1 Yacht's morning (README "The $1 Yacht's quarry"): the quarry
 * lake, the crane that puts her in, her five people and the motorboat. A
 * bigger ship in her story gets the lake alone, grown to fit her.
 */

interface DollarYachtSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /** The ship on the stage. */
  spec: ShipSpec;
  reducedMotion: boolean;
}

export default function DollarYachtScene({
  store,
  runtime,
  spec,
  reducedMotion,
}: DollarYachtSceneProps) {
  const track = useStore(store, (s) => s.track);
  const done = useStore(store, (s) => s.done);
  const isHers = spec.id === winterhaven.id;
  const plan = useMemo(
    () => (done ? dollarPeoplePlan(track, spec) : null),
    [track, done, spec]
  );
  return (
    <>
      <QuarryLake
        store={store}
        runtime={runtime}
        scale={lakeScaleFor(spec, winterhaven)}
        isHers={isHers}
        plan={plan}
        reducedMotion={reducedMotion}
      />
      {isHers && (
        <DollarPeople
          store={store}
          runtime={runtime}
          plan={plan}
          reducedMotion={reducedMotion}
        />
      )}
    </>
  );
}
