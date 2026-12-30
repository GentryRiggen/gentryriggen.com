import { useEffect, type RefObject } from "react";
import type { Reading } from "@/lib/quiz/client/roundStore";

/**
 * What is being read out is pushed into sight, on a screen too small for all of
 * it: the word he is at in a passage, and the whole of a question.
 */
export function useFollow(
  box: RefObject<HTMLElement | null>,
  reading: Reading | null
): void {
  const what = reading?.what;
  const word = what === "passage" ? reading?.word : undefined;
  useEffect(() => {
    if (what !== "passage" && what !== "say") return;
    box.current
      ?.querySelector(what === "say" ? "[data-question]" : "[data-lit]")
      ?.scrollIntoView?.({ block: "nearest" });
  }, [box, what, word]);
}
