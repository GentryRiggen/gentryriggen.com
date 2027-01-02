"use client";

import { type RefObject, useCallback, useState } from "react";
import { type Views } from "@/lib/tattletale/inside/view";
import type { Moment, Stage, View } from "./engine/Stage";
import { useView } from "./useView";

export interface InOut {
  /** Out, where all of the place is seen, or in the room that you are in. */
  view: View;
  /** The sign in the corner, or a key. */
  go: (to: View) => void;
  /** Whatever the stage says goes through here; true if it was about this. */
  hear: (m: Moment) => boolean;
  /** As this player likes to have it while somebody looks. */
  liked: View;
}

/**
 * Out to the whole place and into the room again: for any screen of a round,
 * a place's own `Hide` too. The stage does it, whoever asked (a tap on your
 * room, two fingers, `go`), and tells; so give every `Moment` to `hear`.
 * While somebody looks for you, or you for them, it is remembered.
 */
export function useInOut(
  stage: RefObject<Stage | null>,
  role: keyof Views
): InOut {
  const [liked, like] = useView(role);
  const [view, setView] = useState<View>("out");
  const go = useCallback((to: View) => stage.current?.setView(to), [stage]);
  const hear = (m: Moment) => {
    if (m.what !== "view") return false;
    setView(m.view);
    if (stage.current?.mode === "watch") like(m.view);
    return true;
  };
  return { view, go, hear, liked };
}
