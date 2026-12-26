"use client";

/** Can the game be opened with no internet yet? Asked of the kept files. */
import { useEffect, useState } from "react";
import { isServiceWorkerAllowed } from "@/components/game-kit/useGameServiceWorker";
import { ALL_PICTURES } from "@/lib/bug-safari/art";

/** "off" where nothing is kept (dev, or a browser with no worker). */
export type OfflineState = "off" | "saving" | "ready";

async function isAllKept(): Promise<boolean> {
  const names = await caches.keys();
  const name = names.find((one) => one.startsWith("bug-safari-"));
  if (!name) return false;
  const cache = await caches.open(name);
  const kept = new Set(
    (await cache.keys()).map((request) => new URL(request.url).pathname)
  );
  // The game's code, as this very page loaded it.
  const code = performance
    .getEntriesByType("resource")
    .map((entry) => new URL(entry.name, window.location.origin))
    .filter(
      (url) =>
        url.origin === window.location.origin &&
        url.pathname.startsWith("/_next/static/")
    )
    .map((url) => url.pathname);
  return ["/bug-safari", ...ALL_PICTURES, ...code].every((one) =>
    kept.has(one)
  );
}

export function useOfflineReady(): OfflineState {
  const [state, setState] = useState<OfflineState>("off");
  useEffect(() => {
    if (
      !isServiceWorkerAllowed() ||
      !("serviceWorker" in navigator) ||
      typeof caches === "undefined"
    )
      return;
    let timer = 0;
    let isGone = false;
    const look = () => {
      isAllKept()
        .catch(() => false)
        .then((isReady) => {
          if (isGone) return;
          setState(isReady ? "ready" : "saving");
          if (!isReady) timer = window.setTimeout(look, 1500);
        });
    };
    look();
    return () => {
      isGone = true;
      window.clearTimeout(timer);
    };
  }, []);
  return state;
}
