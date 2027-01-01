"use client";

import { useEffect, useState } from "react";
import { progressOf, type Figure } from "@/lib/games-console/progress";

/** A game's numbers from this device; none until they are read. */
export function useFigures(id: string, isPlayed: boolean): Figure[] {
  const [known, setKnown] = useState<{ id: string; figures: Figure[] }>();
  useEffect(() => {
    if (!isPlayed) return;
    let isGone = false;
    void progressOf(id, localStorage).then((figures) => {
      if (!isGone) setKnown({ id, figures });
    });
    return () => {
      isGone = true;
    };
  }, [id, isPlayed]);
  return isPlayed && known?.id === id ? known.figures : [];
}
