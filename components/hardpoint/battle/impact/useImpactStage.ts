"use client";

import { type RefObject, useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { type ImpactStage, createStage } from "./stage";

export interface ImpactStageHandle {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** Null under reduced motion, or with no canvas. */
  stage: RefObject<ImpactStage | null>;
}

/** Keeps an impact stage the size of its canvas, for the battle's life. */
export function useImpactStage(): ImpactStageHandle {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ImpactStage | null>(null);
  const isReduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isReduced) return;
    const made = createStage(canvas);
    if (!made) return;
    stage.current = made;
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      made.resize(r.width, r.height);
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
      made.clear();
      stage.current = null;
    };
  }, [isReduced]);

  return { canvasRef, stage };
}
