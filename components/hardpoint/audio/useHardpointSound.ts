"use client";

import { useEffect, useRef, useState } from "react";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { createSpeaker, setSpeaker } from "./commanderVoice";
import { type ScoreSetting, startScore } from "./scorePlayer";
import { hardpointChannels, keepOldMute, setSoundSink } from "./sound";
import { playVoice } from "./voices";

/**
 * Wires the game's cues, its score (0.34.0) and the commanders' voices
 * (0.45.0) to the shared resilient
 * audio: nothing plays until the first tap unlocks it, it mixes with the
 * player's own music (ambient session), and it rebuilds after an iOS
 * interruption. `score` null: no music (another tab is playing). The voices
 * are on with the sound effects and the commanders' chatter (`hasVoices`).
 * Call once, high in the tree.
 */
export function useHardpointSound(
  score: ScoreSetting | null,
  hasVoices: boolean
): void {
  const audio = useResilientAudio();
  const [speaker] = useState(() => createSpeaker(() => audio.engine()));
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
    if (!isOn || !hasVoices || !audio.isSupported()) return;
    setSpeaker(speaker);
    return () => setSpeaker(null);
  }, [audio, hasVoices, isOn, speaker]);

  useEffect(() => {
    if (!isMusicOn || !hasScore || !audio.isSupported()) return;
    return startScore(
      () => audio.engine(),
      () => setting.current ?? { mood: "menu", faction: "brass", own: "brass" },
      speaker.isTalking
    );
  }, [audio, isMusicOn, hasScore, speaker]);
}
