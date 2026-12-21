"use client";

import { useEffect, useRef, useState } from "react";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { JOBS, type JobId } from "@/lib/wingworks/jobs/jobs";
import { analyse, type Analysis } from "@/lib/wingworks/sim/verdict";

/**
 * One analysis per `parts` array: undo brings back an old one for free, and
 * a rename (a new design object sharing the same parts) never runs it again.
 */
const cache = new WeakMap<PlaneDesign["parts"], Map<string, Analysis>>();

/** The cache's key for a job: the plane is judged against its cargo too. */
const keyOf = (job: JobId | null): string => job ?? "";

function cached(
  parts: PlaneDesign["parts"],
  job: JobId | null
): Analysis | undefined {
  return cache.get(parts)?.get(keyOf(job));
}

/** The design's analysis, worked out now if it hasn't been yet (Fly). */
export function analysisNow(
  design: PlaneDesign,
  job: JobId | null = null
): Analysis {
  let a = cached(design.parts, job);
  if (!a) {
    a = analyse(
      design,
      undefined,
      job ? JOBS.find((j) => j.id === job) : undefined
    );
    const by = cache.get(design.parts) ?? new Map<string, Analysis>();
    by.set(keyOf(job), a);
    cache.set(design.parts, by);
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
export default function useAnalysis(
  design: PlaneDesign,
  job: JobId | null = null
): AnalysisState {
  const [last, setLast] = useState<Analysis | null>(null);
  const { parts } = design;
  const hit = cached(design.parts, job);
  const latest = useRef({ design, job });
  useEffect(() => {
    latest.current = { design, job };
  });
  // The last answer shown follows a cache hit too (undo), so a pending
  // design afterwards keeps showing what was just on screen.
  if (hit && hit !== last) setLast(hit);

  useEffect(() => {
    if (cached(parts, job)) return;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(
        () => setLast(analysisNow(latest.current.design, latest.current.job)),
        0
      );
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [parts, job]);

  return hit
    ? { analysis: hit, settling: false }
    : { analysis: last, settling: true };
}
