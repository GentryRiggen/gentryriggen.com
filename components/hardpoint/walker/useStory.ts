"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { WalkerWho } from "../art/art";
import { playSound } from "../audio/sound";
import type { StoryControl, Tale } from "../cinema/story/openStory";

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
  /** Plays it on to the words at once (a tap, 0.64.0). */
  reveal: () => void;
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
  const control = useRef<StoryControl | null>(null);
  /** Tapped before the film was there. */
  const isRushed = useRef(false);

  useEffect(() => {
    const canvas = ref.current;
    if (isLost || !canvas) return;
    let isGone = false;
    const lose = () => {
      if (isGone) return;
      control.current?.close();
      control.current = null;
      setHasFailed(true);
    };
    const patience = window.setTimeout(lose, PATIENCE_MS);
    import("../cinema/story/openStory")
      .then(({ openStory }) => {
        if (isGone) return;
        control.current = openStory({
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
        if (isRushed.current) control.current.reveal();
      })
      .catch(lose);
    return () => {
      isGone = true;
      window.clearTimeout(patience);
      control.current?.close();
      control.current = null;
    };
  }, [isLost, told, who]);

  const reveal = useCallback(() => {
    isRushed.current = true;
    control.current?.reveal();
  }, []);

  return {
    ref,
    isLive: isLive && !isLost,
    isLost,
    isTold: isTold || isLost,
    reveal,
  };
}
