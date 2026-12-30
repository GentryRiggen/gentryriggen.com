"use client";

import { useCallback, useState } from "react";

export interface Size {
  width: number;
  height: number;
}

/** How big something came out, kept up to date. null until it is known. */
export function useSize(): [(box: HTMLElement | null) => void, Size | null] {
  const [size, setSize] = useState<Size | null>(null);
  const watch = useCallback((box: HTMLElement | null) => {
    if (!box) return;
    const measure = () => {
      // Not getBoundingClientRect: that is off while it is growing in.
      const { offsetWidth: width, offsetHeight: height } = box;
      setSize((was) =>
        width === 0 || (was?.width === width && was.height === height)
          ? was
          : { width, height }
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return [watch, size];
}
