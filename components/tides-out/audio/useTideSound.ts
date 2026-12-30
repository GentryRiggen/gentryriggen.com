"use client";

import { useEffect, useState } from "react";
import { hush, warmVoices } from "@/components/bug-safari/audio/speech";
import { createChannelSettings } from "@/components/game-audio/channels";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { createTideSound } from "./tideSound";
import type { TideSound } from "./types";

export type { Ground, Mood, MotorState, SoundId, TideSound } from "./types";

export const tideChannels = createChannelSettings("tides-out", { voice: true });

const TICK_MS = 60;

/**
 * The game's sound: call it once, high up; its functions never change.
 * Nothing is heard before the first tap or while the page is hidden.
 */
export function useTideSound(): TideSound {
  const audio = useResilientAudio();
  const [sound] = useState(() => createTideSound(() => audio.engine()));
  const isMusicOn = tideChannels.music.useValue();
  const isEffectsOn = tideChannels.effects.useValue();
  const isVoiceOn = tideChannels.voice.useValue();

  useEffect(() => sound.setMusicOn(isMusicOn), [isMusicOn, sound]);
  useEffect(() => sound.setEffectsOn(isEffectsOn), [isEffectsOn, sound]);
  useEffect(() => sound.setVoiceOn(isVoiceOn), [isVoiceOn, sound]);

  useEffect(() => {
    if (!audio.isSupported()) return;
    const timer = window.setInterval(sound.tick, TICK_MS);
    return () => {
      window.clearInterval(timer);
      sound.close();
    };
  }, [audio, sound]);

  useEffect(() => {
    warmVoices();
    const quiet = () => {
      if (document.visibilityState === "hidden") sound.hush();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      hush();
    };
  }, [sound]);

  return sound;
}
