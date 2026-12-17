"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { WalkerWho } from "../art/art";
import { playSound } from "../audio/sound";
import type { Tale } from "../cinema/story/openStory";

/** A device that can't get the 3D up in this long sees the pictures. */
const PATIENCE_MS = 4500;

interface StoryState {
  ref: RefObject<HTMLCanvasElement | null>;
  /** It is playing. */
  isLive: boolean;
  /** No 3D here: show the pictures. */
  isLost: boolean;
  /** The words may come in. */
  isTold: boolean;
}

/** One of your Walker's stories in live 3D (0.57.0), on `ref`'s canvas. */
export function useStory(who: WalkerWho, tale: Tale): StoryState {
  const ref = useRef<HTMLCanvasElement>(null);
  const isReduced = usePrefersReducedMotion();
  const [isLive, setIsLive] = useState(false);
  const [isTold, setIsTold] = useState(false);
  const [hasFailed, setHasFailed] = useState(
    () => typeof WebGL2RenderingContext === "undefined"
  );
  const isLost = hasFailed || isReduced;
  // A tale never changes while it is told.
  const [told] = useState(tale);

  useEffect(() => {
    const canvas = ref.current;
    if (isLost || !canvas) return;
    let isGone = false;
    let close = () => {};
    const lose = () => {
      if (isGone) return;
      close();
      setHasFailed(true);
    };
    const patience = window.setTimeout(lose, PATIENCE_MS);
    import("../cinema/story/openStory")
      .then(({ openStory }) => {
        if (isGone) return;
        close = openStory({
          canvas,
          who,
          tale: told,
          onSound: (name) => playSound(name),
          onLive: () => {
            window.clearTimeout(patience);
            setIsLive(true);
          },
          onReveal: () => setIsTold(true),
          onLost: lose,
        });
      })
      .catch(lose);
    return () => {
      isGone = true;
      window.clearTimeout(patience);
      close();
    };
  }, [isLost, told, who]);

  return { ref, isLive: isLive && !isLost, isLost, isTold: isTold || isLost };
}
