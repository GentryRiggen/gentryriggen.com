"use client";

import { useEffect, useState } from "react";
import { pilotArt, stageArt } from "../art/art";

type Who = Parameters<typeof stageArt>[0];

/** Give slow pictures this long, then start anyway. */
const PATIENCE_MS = 900;

/**
 * True once both sides' pictures are in (or after a moment without them),
 * so nobody runs up to a Walker that hasn't loaded.
 */
export function useBoarding(left: Who, right: Who): boolean {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isLive = true;
    const start = () => {
      if (isLive) setIsReady(true);
    };
    const timer = window.setTimeout(start, PATIENCE_MS);
    const loads = [left, right]
      .flatMap((w) => [stageArt(w, false), stageArt(w, true), pilotArt(w)])
      .map(
        (src) =>
          new Promise<void>((resolve) => {
            const img = new window.Image();
            img.onload = img.onerror = () => resolve();
            img.src = src;
          })
      );
    void Promise.all(loads).then(start);
    return () => {
      isLive = false;
      window.clearTimeout(timer);
    };
  }, [left, right]);

  return isReady;
}
