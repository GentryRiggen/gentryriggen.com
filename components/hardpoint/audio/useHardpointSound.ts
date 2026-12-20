"use client";

import { useEffect, useRef, useState } from "react";
import { applyAudioSession } from "@/components/game-audio/audioSession";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { hardpointSession } from "./onSilent";
import { createSpeaker, setSpeaker } from "./commanderVoice";
import { setFilmEngine } from "./filmAudio";
import { type ScoreSetting, startScore } from "./scorePlayer";
import { hardpointChannels, keepOldMute, setSoundSink } from "./sound";
import { playVoice } from "./voices";

/**
 * Wires the game's cues, its score (0.34.0) and the commanders' voices
 * (0.45.0) to the shared resilient
 * audio: nothing plays until the first tap unlocks it, it plays on silent
 * unless "Play on silent" is off (0.75.6, `hardpointOnSilent`), and it
 * rebuilds after an iOS interruption. `score` null: no music (another tab
 * is playing, or the opening is up with its own score). The voices are on
 * with the sound effects and the commanders' chatter (`hasVoices`). The
 * opening's narrator (0.87.0) has a speaker of its own and follows the
 * sound effects alone; its film music follows the Music switch
 * (`filmAudio.ts`). Call once, high in the tree.
 */
export function useHardpointSound(
  score: ScoreSetting | null,
  hasVoices: boolean
): void {
  const audio = useResilientAudio({ session: hardpointSession });
  const [speaker] = useState(() => createSpeaker(() => audio.engine()));
  const [narrator] = useState(() => createSpeaker(() => audio.engine()));
  const isOn = hardpointChannels.effects.useValue();
  const isMusicOn = hardpointChannels.music.useValue();
  const hasScore = score !== null;
  const setting = useRef(score);

  useEffect(keepOldMute, []);

  // Hardpoint's session while it is on screen; leaving hands the shared
  // setting back, so another game never inherits "playback".
  useEffect(() => {
    applyAudioSession(hardpointSession());
    return () => applyAudioSession();
  }, []);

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
    if (!audio.isSupported()) return;
    setFilmEngine(() => audio.engine(), {
      hasMusic: isMusicOn,
      hasVoice: isOn,
      speaker: narrator,
      onEngine: audio.onEngine,
    });
    return () => setFilmEngine(null, { hasMusic: false, hasVoice: false });
  }, [audio, isMusicOn, isOn, narrator]);

  useEffect(() => {
    if (!isMusicOn || !hasScore || !audio.isSupported()) return;
    return startScore(
      () => audio.engine(),
      () => setting.current ?? { mood: "menu", faction: "brass", own: "brass" },
      speaker.isTalking
    );
  }, [audio, isMusicOn, hasScore, speaker]);
}
