"use client";

import { useEffect, useRef } from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { createScorePlayer, type ScorePlayer } from "../next/scorePlayer";
import { MUSIC, musicMood, type MusicMood } from "./playMusic";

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
    let score: { player: ScorePlayer; on: VoiceEngine } | null = null;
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
      if (score && (!e || score.on !== e)) {
        score.player.dispose();
        score = null;
      }
      since += dt;
      if (want && want !== mood && (mood === null || since >= KEEP_S)) {
        mood = want;
        since = 0;
        at = MUSIC[want][0];
      }
      if (!want || !e || !mood) {
        score?.player.update(at, false);
        return;
      }
      score = score ?? { player: createScorePlayer(e, LEVEL), on: e };
      score.player.update(at, true);
      at += dt;
      // Round again.
      if (at >= MUSIC[mood][1]) at = MUSIC[mood][0];
    };
    const timer = setInterval(step, EVERY_MS);
    return () => {
      clearInterval(timer);
      score?.player.dispose();
    };
  }, [store, isOn]);
}
