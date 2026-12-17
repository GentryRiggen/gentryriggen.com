"use client";

import { useCallback, useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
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
 * still says it. `finish` jumps to the end (a tap). Remount (a `key`) to say
 * something new.
 */
export function useSpokenLine(
  id: CommanderId | null,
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

  useEffect(() => {
    if (!isRunning) return;
    const isRepeat = isOnce && said.has(`${id}:${text}`);
    const voice = id && !isRepeat ? speakLine(id, text) : null;
    let typing = 0;
    const type = () => {
      let typed = 0;
      typing = window.setInterval(() => {
        typed += 1;
        setCount((c) => Math.max(c, typed));
        if (typed < text.length) return;
        window.clearInterval(typing);
        setIsOver(true);
      }, msPerChar);
    };
    if (!voice) {
      type();
      return () => window.clearInterval(typing);
    }
    const stop = followVoice(voice, text, {
      onLetters: (letters) => {
        said.add(`${id}:${text}`);
        setCount((c) => Math.max(c, letters));
      },
      onEnd: () => {
        setCount(text.length);
        setIsOver(true);
      },
      onSilence: type,
    });
    return () => {
      stop();
      window.clearInterval(typing);
      hushLine();
    };
  }, [id, isOnce, isRunning, msPerChar, text]);

  const finish = useCallback(() => {
    setCount(text.length);
    setIsOver(true);
  }, [text]);

  return {
    shown: isReduced && isRunning ? text.length : count,
    isDone: isReduced || isOver,
    finish,
  };
}
