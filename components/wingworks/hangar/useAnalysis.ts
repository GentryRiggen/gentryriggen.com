"use client";

import { useEffect, useRef, useState } from "react";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { analyse, type Analysis } from "@/lib/wingworks/sim/verdict";

/**
 * One analysis per `parts` array: undo brings back an old one for free, and
 * a rename (a new design object sharing the same parts) never runs it again.
 */
const cache = new WeakMap<PlaneDesign["parts"], Analysis>();

/** The design's analysis, worked out now if it hasn't been yet (Fly). */
export function analysisNow(design: PlaneDesign): Analysis {
  let a = cache.get(design.parts);
  if (!a) {
    a = analyse(design);
    cache.set(design.parts, a);
  }
  return a;
}

export interface AnalysisState {
  /**
   * The current design's analysis, or while it is being worked out the
   * last one shown (for the arrows and gauges not to blink); null before
   * the first.
   */
  analysis: Analysis | null;
  /** True while `analysis` belongs to an earlier design (or is null). */
  settling: boolean;
}

/**
 * The verdict, gauges and markers for a design. `analyse` runs a real
 * takeoff roll (30-120 ms), so it runs once per change, after the frame that
 * shows the change; meanwhile the last answer stays up, marked settling.
 */
export default function useAnalysis(design: PlaneDesign): AnalysisState {
  const [last, setLast] = useState<Analysis | null>(null);
  const { parts } = design;
  const hit = cache.get(design.parts);
  const latest = useRef(design);
  useEffect(() => {
    latest.current = design;
  });
  // The last answer shown follows a cache hit too (undo), so a pending
  // design afterwards keeps showing what was just on screen.
  if (hit && hit !== last) setLast(hit);

  useEffect(() => {
    if (cache.has(parts)) return;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => setLast(analysisNow(latest.current)), 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [parts]);

  return hit
    ? { analysis: hit, settling: false }
    : { analysis: last, settling: true };
}
