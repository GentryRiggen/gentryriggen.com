"use client";

import { useEffect, useState } from "react";
import { hush, speak, warmVoices } from "@/components/bug-safari/audio/speech";
import { createChannelSettings } from "@/components/game-audio/channels";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import type { TideSound } from "./types";

export type { Ground, Mood, MotorState, SoundId, TideSound } from "./types";

export const tideChannels = createChannelSettings("tides-out", { voice: true });

/** The game's sound: call it once, high up; its functions never change. */
export function useTideSound(): TideSound {
  useResilientAudio();
  const isVoiceOn = tideChannels.voice.useValue();
  const [sound] = useState<TideSound>(() => ({
    play: () => {},
    motor: () => {},
    sea: () => {},
    music: () => {},
    tag: () => {},
    say: (text) => {
      if (tideChannels.voice.get()) speak(text);
    },
    hush,
  }));
  useEffect(() => {
    warmVoices();
    return hush;
  }, []);
  useEffect(() => {
    if (!isVoiceOn) hush();
  }, [isVoiceOn]);
  return sound;
}
