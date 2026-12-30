"use client";

import { useCallback, useSyncExternalStore } from "react";

export const TABS = [
  ["rounds", "Rounds"],
  ["children", "Children"],
  ["setup", "Set up"],
] as const;

export type Tab = (typeof TABS)[number][0];

export type Place =
  | { at: Tab | "questions" }
  | { at: "round"; id: string; question: string | null };

const isId = (id: string | undefined) => /^[\w-]+$/.test(id ?? "");

export function placeOf(hash: string): Place {
  const [at, id, question] = hash.replace(/^#/, "").split("/");
  if (at === "round" && isId(id)) {
    return { at, id, question: isId(question) ? question : null };
  }
  if (at === "questions") return { at };
  const tab = TABS.find(([name]) => name === at);
  return { at: tab ? tab[0] : "rounds" };
}

const hashOf = (place: Place) =>
  place.at === "round"
    ? ["round", place.id, ...(place.question ? [place.question] : [])].join("/")
    : place.at;

const subscribe = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** Kept in the address, so the phone's Back goes back a screen and not away. */
/** `isInstead`: takes this place's, so Back doesn't go through each question. */
type Go = (place: Place, isInstead?: boolean) => void;

export function usePlace(): [Place, Go] {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => ""
  );
  const go = useCallback<Go>((place, isInstead = false) => {
    if (isInstead) window.location.replace(`#${hashOf(place)}`);
    else window.location.hash = hashOf(place);
    window.scrollTo?.({ top: 0 });
  }, []);
  return [placeOf(hash), go];
}
