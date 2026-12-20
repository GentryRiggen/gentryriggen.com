"use client";

import { useEffect, useState } from "react";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { analyse, type Analysis } from "@/lib/wingworks/sim/verdict";

/** One analysis per design object: undo brings back an old one for free. */
const cache = new WeakMap<PlaneDesign, Analysis>();

/**
 * The verdict, gauges and markers for a design. `analyse` runs a real
 * takeoff roll (30-120 ms), so it runs once per change, after the frame that
 * shows the change, and the last answer stays up meanwhile.
 */
export default function useAnalysis(design: PlaneDesign): Analysis | null {
  const [last, setLast] = useState<Analysis | null>(null);
  const hit = cache.get(design);

  useEffect(() => {
    if (cache.has(design)) return;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        const a = analyse(design);
        cache.set(design, a);
        setLast(a);
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [design]);

  return hit ?? last;
}
