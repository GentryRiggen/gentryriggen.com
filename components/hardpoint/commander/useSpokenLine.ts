"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { SpeakerId } from "@/lib/hardpoint/voice/cast";
import { hushLine, speakLine } from "../audio/commanderVoice";
import { followVoice } from "./followVoice";
import { TYPE_MS } from "./useTypewriter";

interface SpokenLineOptions {
  /** Not yet: nothing is said or shown. */
  isRunning?: boolean;
  /** Without a voice: how fast it types. */
  msPerChar?: number;
  /** Said out loud only the first time since the page loaded. */
  isOnce?: boolean;
}

/** The lines said already, for `isOnce`. */
const said = new Set<string>();

/**
 * A line said by `id` (null: nobody), its words keeping time with the voice
 * (0.58.0); typed out at a steady pace when there is no voice to follow.
 * `shown` is how many letters are out. Reduced motion shows it whole, and
 * still says it. `reveal` shows every word at once and the voice carries
 * on (a first tap, 0.65.3); `finish` jumps to the end and the voice stops
 * there too (moving on). Remount (a `key`) to say something new.
 */
export function useSpokenLine(
  id: SpeakerId | null,
  text: string,
  {
    isRunning = true,
    msPerChar = TYPE_MS,
    isOnce = false,
  }: SpokenLineOptions = {}
) {
  const isReduced = usePrefersReducedMotion();
  const [count, setCount] = useState(0);
  const [isOver, setIsOver] = useState(false);
  /** Stops this line's voice and its typing. */
  const stop = useRef<(() => void) | null>(null);
  /** Finished before it began: it is never said. */
  const isFinished = useRef(false);

  useEffect(() => {
    if (!isRunning || isFinished.current) return;
    const isRepeat = isOnce && said.has(`${id}:${text}`);
    const voice = id && !isRepeat ? speakLine(id, text) : null;
    let typing = 0;
    const type = () => {
      let typed = 0;
      typing = window.setInterval(() => {
        typed += 1;
        setCount((c) => Math.max(c, Math.min(text.length, typed)));
        if (typed < text.length) return;
        window.clearInterval(typing);
        setIsOver(true);
      }, msPerChar);
    };
    if (!voice) {
      type();
      stop.current = () => window.clearInterval(typing);
      return () => {
        stop.current = null;
        window.clearInterval(typing);
      };
    }
    let isSaid = false;
    const unfollow = followVoice(voice, text, {
      onLetters: (letters) => {
        said.add(`${id}:${text}`);
        setCount((c) => Math.max(c, letters));
      },
      onEnd: () => {
        isSaid = true;
        setCount(text.length);
        setIsOver(true);
      },
      onSilence: type,
    });
    stop.current = () => {
      unfollow();
      window.clearInterval(typing);
      // Only while it is this line being said.
      if (!isSaid) hushLine();
    };
    return () => {
      stop.current = null;
      unfollow();
      window.clearInterval(typing);
      hushLine();
    };
  }, [id, isOnce, isRunning, msPerChar, text]);

  const reveal = useCallback(() => {
    setCount(text.length);
  }, [text]);

  const finish = useCallback(() => {
    isFinished.current = true;
    stop.current?.();
    stop.current = null;
    setCount(text.length);
    setIsOver(true);
  }, [text]);

  return {
    shown: isReduced && isRunning ? text.length : count,
    // Shown whole with less motion, but over only once it is said (0.64.0:
    // the next beat never comes while the voice is still talking).
    isDone: isOver,
    reveal,
    finish,
  };
}
