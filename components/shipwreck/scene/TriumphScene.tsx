"use client";

import { useMemo } from "react";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import {
  TRIUMPH_CALM_TIMES,
  TRIUMPH_PIER,
  TRIUMPH_TIMES,
} from "@/lib/shipwreck/ships/triumph";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import CruiseTerminal, { type TerminalPlace } from "./CruiseTerminal";
import type { SceneRuntime } from "./runtime";
import TriumphDeck from "./TriumphDeck";
import Tugs from "./Tugs";

/**
 * The Carnival Triumph's days adrift (spec R7–R10; README "The Carnival
 * Triumph's days"), for any ship in her story: her fire's smoke, glow and
 * mist and the silly bits on her decks (`TriumphDeck`), the tugs and the
 * tow (`Tugs`), and the Alabama Cruise Terminal in Mobile at night from
 * the approach (`CruiseTerminal`, with the city and its tower). The sky,
 * sea and light are the `"days"` pipeline's (`days.ts`). Her What if "The
 * fire never starts" (`spec.fireNeverStarts`, R11): no fire, nothing silly
 * but the POOP DECK sign, no tugs, and the terminal without Mobile's city
 * (Galveston's pier) from her calm approach.
 */

interface TriumphSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

/** The gap between her side and the quay's face (fenders, m; ours). */
export const QUAY_GAP_M = 3;

/** The quay's face beside her berth: her path's end, out to starboard. */
export function quayOf(
  spec: Pick<ShipSpec, "beam" | "headway">
): TerminalPlace {
  const path = spec.headway?.path;
  const end = path && path.length > 0 ? path[path.length - 1] : null;
  const x = end ? end[1] : TRIUMPH_PIER.x;
  const y = end ? end[2] : TRIUMPH_PIER.y;
  const yawDeg = end ? end[3] : TRIUMPH_PIER.yawDeg;
  const h = (yawDeg * Math.PI) / 180;
  const off = spec.beam / 2 + QUAY_GAP_M;
  return {
    x: x + Math.sin(h) * off,
    y: y - Math.cos(h) * off,
    yawDeg,
  };
}

export default function TriumphScene({
  store,
  runtime,
  spec,
}: TriumphSceneProps) {
  const place = useMemo(() => quayOf(spec), [spec]);
  const calm = spec.fireNeverStarts === true;
  return (
    <>
      <TriumphDeck store={store} runtime={runtime} spec={spec} />
      {!calm && <Tugs store={store} runtime={runtime} spec={spec} />}
      <CruiseTerminal
        key={calm ? "galveston" : "mobile"}
        store={store}
        runtime={runtime}
        place={place}
        fromT={calm ? TRIUMPH_CALM_TIMES.approach : TRIUMPH_TIMES.approach}
        city={!calm}
      />
    </>
  );
}
