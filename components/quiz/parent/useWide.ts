"use client";

import { useSyncExternalStore } from "react";

/** Room for the round and one of its questions side by side: Tailwind's lg. */
const WIDE = "(min-width: 1024px)";

const query = () => window.matchMedia?.(WIDE) ?? null;

const subscribe = (listener: () => void) => {
  const wide = query();
  wide?.addEventListener("change", listener);
  return () => wide?.removeEventListener("change", listener);
};

export const useWide = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => query()?.matches ?? false,
    () => false
  );
