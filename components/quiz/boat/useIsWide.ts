"use client";

import { useSyncExternalStore } from "react";

/** An iPad on its side: `dunno-wide`, without the phones that are. */
const WIDE = "(min-width: 64rem) and (orientation: landscape)";

const query = () => window.matchMedia?.(WIDE) ?? null;

const subscribe = (listener: () => void) => {
  const wide = query();
  wide?.addEventListener("change", listener);
  return () => wide?.removeEventListener("change", listener);
};

/** Whether the boat has room for a whole deck in a row. */
export const useIsWide = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => query()?.matches ?? false,
    () => false
  );
