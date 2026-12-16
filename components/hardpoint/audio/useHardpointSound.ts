"use client";

import { useEffect, useRef } from "react";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { type ScoreSetting, startScore } from "./scorePlayer";
import { hardpointChannels, keepOldMute, setSoundSink } from "./sound";
import { playVoice } from "./voices";

/**
 * Wires the game's cues and its score (0.34.0) to the shared resilient
 * audio: nothing plays until the first tap unlocks it, it mixes with the
 * player's own music (ambient session), and it rebuilds after an iOS
 * interruption. `score` null: no music (another tab is playing). Call once,
 * high in the tree.
 */
export function useHardpointSound(score: ScoreSetting | null): void {
  const audio = useResilientAudio();
  const isOn = hardpointChannels.effects.useValue();
  const isMusicOn = hardpointChannels.music.useValue();
  const hasScore = score !== null;
  const setting = useRef(score);

  useEffect(keepOldMute, []);

  useEffect(() => {
    setting.current = score;
  }, [score]);

  useEffect(() => {
    if (!isOn || !audio.isSupported()) {
      setSoundSink(null);
      return;
    }
    setSoundSink((name, options) => {
      const engine = audio.engine();
      if (engine) playVoice(name, engine, options);
    });
    return () => setSoundSink(null);
  }, [audio, isOn]);

  useEffect(() => {
    if (!isMusicOn || !hasScore || !audio.isSupported()) return;
    return startScore(
      () => audio.engine(),
      () => setting.current ?? { mood: "menu", faction: "brass" }
    );
  }, [audio, isMusicOn, hasScore]);
}
