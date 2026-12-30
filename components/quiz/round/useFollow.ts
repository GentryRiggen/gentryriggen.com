import { useEffect, useRef, type RefObject } from "react";
import type { Reading } from "@/lib/quiz/client/roundStore";

/**
 * What is being read out is pushed into sight, on a screen too small for all of
 * it: the word he is at in a passage, the whole of a question, or a hint. Once
 * it is asked, what there is to choose from.
 */
export function useFollow(
  box: RefObject<HTMLElement | null>,
  reading: Reading | null
): void {
  const what = reading?.what;
  const word = what === "passage" ? reading?.word : undefined;
  const before = useRef(what);
  useEffect(() => {
    const isAsked = before.current === "say" && what === undefined;
    before.current = what;
    const part =
      what === "say"
        ? "[data-question]"
        : what === "passage"
          ? "[data-lit]"
          : isAsked
            ? "[data-choices]"
            : what === "lead"
              ? "[data-hint]"
              : null;
    if (!part) return;
    box.current?.querySelector(part)?.scrollIntoView?.({ block: "nearest" });
  }, [box, what, word]);
}
