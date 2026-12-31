"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createChannelSettings } from "@/components/game-audio/channels";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { createFloodSound } from "./floodSound";
import { captionNow, onCaption } from "./speaker";
import type { FloodSound } from "./types";

export type { FloodSound, LineId, Mood, SoundId, World } from "./types";

export const floodChannels = createChannelSettings("floodgate", {
  voice: true,
});

const TICK_MS = 60;

/** The words being said just now, or null: also when Voices is off. */
export const useCaption = (): string | null =>
  useSyncExternalStore(onCaption, captionNow, () => null);

/**
 * The game's sound: call it once, high up; its functions never change.
 * Nothing is heard before the first tap or while the page is hidden.
 */
export function useFloodSound(): FloodSound {
  const audio = useResilientAudio();
  const [sound] = useState(() => createFloodSound(() => audio.engine()));
  const isMusicOn = floodChannels.music.useValue();
  const isEffectsOn = floodChannels.effects.useValue();
  const isVoiceOn = floodChannels.voice.useValue();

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
    const quiet = () => {
      if (document.visibilityState === "hidden") sound.hush();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      sound.hush();
    };
  }, [sound]);

  return sound;
}
