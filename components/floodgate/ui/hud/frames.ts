"use client";

import { useEffect, useRef } from "react";
import type { Engine } from "../../engine/Engine";

/** Something to do each time the picture is drawn, without React. */
export type FrameWork = (engine: Engine, dt: number) => void;
export type Frames = Set<FrameWork>;

/**
 * What a tap on the valley there would press, if anything: a finger that lands
 * on it and moves digs all the same. In CSS pixels of the page.
 */
export type TapAt = (x: number, y: number) => (() => void) | null;
export type Taps = Set<TapAt>;

export function useFrame(frames: Frames, work: FrameWork): void {
  const latest = useRef(work);
  useEffect(() => {
    latest.current = work;
  });
  useEffect(() => {
    const run: FrameWork = (engine, dt) => latest.current(engine, dt);
    frames.add(run);
    return () => {
      frames.delete(run);
    };
  }, [frames]);
}
