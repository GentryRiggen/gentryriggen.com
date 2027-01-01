"use client";

import { useEffect, useState } from "react";
import type { ReleaseLine } from "@/lib/games-console/shelf";

const isLine = (v: unknown): v is ReleaseLine => {
  if (typeof v !== "object" || v === null) return false;
  const { g, v: version, d, t } = v as Record<string, unknown>;
  return [g, version, d, t].every((x) => typeof x === "string");
};

/**
 * Every release of every game: null while it loads, and empty if it can't
 * (offline), when the page simply goes without.
 */
export function useReleases(isWanted: boolean): ReleaseLine[] | null {
  const [lines, setLines] = useState<ReleaseLine[] | null>(null);
  const isDone = lines !== null;
  useEffect(() => {
    if (!isWanted || isDone) return;
    const abort = new AbortController();
    fetch("/games/releases.json", { signal: abort.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: unknown) =>
        setLines(Array.isArray(data) ? data.filter(isLine) : [])
      )
      .catch(() => {
        if (!abort.signal.aborted) setLines([]);
      });
    return () => abort.abort();
  }, [isWanted, isDone]);
  return lines;
}
