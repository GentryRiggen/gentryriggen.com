"use client";

import { useCallback, useSyncExternalStore } from "react";

export const TABS = [
  ["waiting", "Waiting"],
  ["past", "Past"],
  ["children", "Children"],
  ["ipads", "iPads"],
  ["questions", "Questions"],
] as const;

export type Tab = (typeof TABS)[number][0];

export type Place = { at: Tab } | { at: "round"; id: string };

export function placeOf(hash: string): Place {
  const [at, id] = hash.replace(/^#/, "").split("/");
  if (at === "round" && /^[\w-]+$/.test(id ?? "")) return { at, id };
  const tab = TABS.find(([name]) => name === at);
  return { at: tab ? tab[0] : "waiting" };
}

const subscribe = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** Kept in the address, so the phone's Back goes back a screen and not away. */
export function usePlace(): [Place, (place: Place) => void] {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => ""
  );
  const go = useCallback((place: Place) => {
    window.location.hash =
      place.at === "round" ? `round/${place.id}` : place.at;
    window.scrollTo?.({ top: 0 });
  }, []);
  return [placeOf(hash), go];
}
