"use client";

import { useCallback, useEffect } from "react";
import type { Beats } from "./useBeats";

/** A line being said (useSpokenLine). */
interface SpokenLine {
  /** Letters out. */
  shown: number;
  isDone: boolean;
  /** Every word at once; the voice carries on. */
  reveal: () => void;
  /** Every word at once, and the voice stops. */
  finish: () => void;
}

/** What a line's beat asks of it, and what it tells the beat. */
export interface LineCues {
  /** A tap asked for it whole. */
  isWhole: boolean;
  /** Its beat is over: it stops talking. */
  isCut: boolean;
  /** All its words are out. */
  onShown: () => void;
  /** It is all said. */
  onSaid: () => void;
}

/**
 * Ties a spoken line to its beat (0.65.3), as a game's text box: a tap
 * while it comes out shows it whole and the voice carries on; moving on
 * cuts the voice.
 */
export function useLineCues(
  spoken: SpokenLine,
  length: number,
  { isWhole, isCut, onShown, onSaid }: LineCues
): void {
  const { shown, isDone, reveal, finish } = spoken;
  useEffect(() => {
    if (shown >= length) onShown();
  }, [length, onShown, shown]);
  useEffect(() => {
    if (isWhole) reveal();
  }, [isWhole, reveal]);
  useEffect(() => {
    if (isCut) finish();
  }, [finish, isCut]);
  useEffect(() => {
    if (isDone) onSaid();
  }, [isDone, onSaid]);
}

/** The cues for the line of beat `id`, for `useLineCues`. */
export function useBeatLine(beats: Beats, id: string): LineCues {
  const { shown, done } = beats;
  const isNow = beats.id === id;
  const onShown = useCallback(() => shown(id), [id, shown]);
  // Said before its beat came (a line said while they arrive): it ends
  // its beat as that begins.
  const onSaid = useCallback(() => {
    if (isNow) done(id);
  }, [done, id, isNow]);
  return {
    isWhole: beats.isWhole(id),
    isCut: beats.isCut(id),
    onShown,
    onSaid,
  };
}
