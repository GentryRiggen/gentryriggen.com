"use client";

import { useCallback, useSyncExternalStore } from "react";

export const TABS = [
  // Links to it are older than its name.
  ["rounds", "Today"],
  ["children", "Children"],
  ["sets", "Sets"],
  ["try", "Practice"],
  ["setup", "More"],
] as const;

export type Tab = (typeof TABS)[number][0];

export type Place =
  | { at: Exclude<Tab, "try"> | "questions" }
  /** null: a round as it would be dealt, or the first child. */
  | { at: "set"; id: string }
  /** `question`: or a whole set, as parentSets.ts has it. */
  | { at: "try"; question: string | null; kid: string | null }
  | { at: "round"; id: string; question: string | null };

const isId = (id: string | undefined) => /^[\w-]+$/.test(id ?? "");

export function placeOf(hash: string): Place {
  const [at, id, question] = hash.replace(/^#/, "").split("/");
  if (at === "round" && isId(id)) {
    return { at, id, question: isId(question) ? question : null };
  }
  if (at === "set" && isId(id)) return { at, id };
  if (at === "try") {
    return {
      at,
      question: isId(id) ? id : null,
      kid: isId(question) ? question : null,
    };
  }
  if (at === "questions") return { at };
  const tab = TABS.find(([name]) => name === at);
  return tabPlace(tab ? tab[0] : "rounds");
}

export const tabPlace = (tab: Tab): Place =>
  tab === "try" ? { at: tab, question: null, kid: null } : { at: tab };

function hashOf(place: Place): string {
  switch (place.at) {
    case "round":
      return [place.at, place.id, place.question].filter(Boolean).join("/");
    case "set":
      return `${place.at}/${place.id}`;
    case "try":
      return [place.at, place.question, place.question && place.kid]
        .filter(Boolean)
        .join("/");
    default:
      return place.at;
  }
}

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
