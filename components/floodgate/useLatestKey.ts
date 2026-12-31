"use client";

import { useEffect, useRef } from "react";

/** A key pressed anywhere on the page, given to the newest `onKey`. */
export function useLatestKey(onKey: (e: KeyboardEvent) => void): void {
  const latest = useRef(onKey);
  useEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) latest.current(e);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
}
