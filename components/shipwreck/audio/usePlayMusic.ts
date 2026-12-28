"use client";

import { useEffect, useRef } from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { createScorePlayer, type ScorePlayer } from "../next/scorePlayer";
import { MUSIC, musicMood, type MusicMood } from "./playMusic";
import { SHANTY, SHANTY_MOODS, SHANTY_S } from "./shanty";

/** How often the music looks at the night (ms). */
const EVERY_MS = 60;
/** A mood is kept at least this long (s), so none flits by. */
const KEEP_S = 4;
/** Under the sea, the horns and the splashes. */
const LEVEL = 0.75;

/** The film's music under the game itself (1.84), `playMusic.ts`. */
export function usePlayMusic(
  store: PlaybackStore,
  engine: () => VoiceEngine | null,
  isOn: boolean
): void {
  const get = useRef(engine);
  useEffect(() => {
    get.current = engine;
  }, [engine]);
  useEffect(() => {
    if (!isOn) return;
    let score: {
      player: ScorePlayer;
      on: VoiceEngine;
      isShanty: boolean;
    } | null = null;
    let mood: MusicMood | null = null;
    let at = 0;
    let since = 0;
    let last = performance.now();
    const step = () => {
      const now = performance.now();
      const dt = Math.min(0.4, (now - last) / 1000);
      last = now;
      const e = get.current();
      const want =
        typeof document !== "undefined" && document.hidden
          ? null
          : musicMood(store.getState());
      // The Queen Anne's Revenge has a tune of her own.
      const isHers = store.getState().ship === "revenge";
      const stretch = (m: MusicMood): readonly [number, number] =>
        isHers && SHANTY_MOODS.has(m) ? [0, SHANTY_S] : MUSIC[m];
      since += dt;
      if (want && want !== mood && (mood === null || since >= KEEP_S)) {
        // (Her tune goes on through all of its moods.)
        const goesOn =
          mood !== null && stretch(want)[0] === 0 && stretch(mood)[0] === 0;
        mood = want;
        since = 0;
        if (!goesOn || !isHers) at = stretch(want)[0];
      }
      const isShanty = isHers && mood !== null && SHANTY_MOODS.has(mood);
      if (score && (!e || score.on !== e || score.isShanty !== isShanty)) {
        score.player.dispose();
        score = null;
      }
      if (!want || !e || !mood) {
        score?.player.update(at, false);
        return;
      }
      score = score ?? {
        player: createScorePlayer(e, LEVEL, isShanty ? SHANTY : undefined),
        on: e,
        isShanty,
      };
      score.player.update(at, true);
      at += dt;
      // Round again.
      if (at >= stretch(mood)[1]) at = stretch(mood)[0];
    };
    const timer = setInterval(step, EVERY_MS);
    return () => {
      clearInterval(timer);
      score?.player.dispose();
    };
  }, [store, isOn]);
}
