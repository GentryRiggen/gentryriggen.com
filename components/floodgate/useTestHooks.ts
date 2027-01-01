"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Progress } from "@/lib/floodgate/progress";
import type { DareId, Gate, Mode, ValleyId } from "@/lib/floodgate/types";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import type { Engine } from "./engine/Engine";
import { readProgress } from "./progressStore";

/** A pin's foot: `up` over the ground. */
export interface PinSpot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly up: number;
}

interface Calls {
  /** Where the pins of now stand, for the pictures of the dares. */
  pins: () => readonly PinSpot[];
  open: (valley: ValleyId, mode: Mode) => void;
  /** A town's first year, in this valley. */
  openYears: (seed: number) => void;
  openDare: (id: DareId) => void;
  setGate: (gate: Gate) => void;
}

declare global {
  interface Window {
    /** For the browser tests; never in a build that ships. */
    __floodgate?: Calls & {
      engine: () => Engine | null;
      progress: () => Progress;
    };
  }
}

export function useTestHooks(
  engine: RefObject<Engine | null>,
  calls: Calls
): void {
  const latest = useRef(calls);
  useEffect(() => {
    latest.current = calls;
  });
  useEffect(
    () =>
      createTestHooks("__floodgate", {
        engine: () => engine.current,
        open: (valley: ValleyId, mode: Mode) =>
          latest.current.open(valley, mode),
        openYears: (seed: number) => latest.current.openYears(seed),
        openDare: (id: DareId) => latest.current.openDare(id),
        setGate: (gate: Gate) => latest.current.setGate(gate),
        pins: () => latest.current.pins(),
        progress: readProgress,
      }),
    [engine]
  );
}
