"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createChannelSettings } from "@/components/game-audio/channels";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { captionNow, onCaption } from "./speaker";
import { TattleSound } from "./tattleSound";

export const tattleChannels = createChannelSettings("tattletale", {
  voice: true,
});

const TICK_MS = 60;

/** What Gran is saying just now, or null: also when Voices is off. */
export const useCaption = (): string | null =>
  useSyncExternalStore(onCaption, captionNow, () => null);

/** The game's sound: one desk for the whole visit. */
export function useTattleSound(): TattleSound {
  const audio = useResilientAudio();
  const [sound] = useState(() => new TattleSound(() => audio.engine()));
  const isMusicOn = tattleChannels.music.useValue();
  const isEffectsOn = tattleChannels.effects.useValue();
  const isVoiceOn = tattleChannels.voice.useValue();
  useEffect(() => sound.setMusicOn(isMusicOn), [isMusicOn, sound]);
  useEffect(() => sound.setEffectsOn(isEffectsOn), [isEffectsOn, sound]);
  useEffect(() => sound.setVoiceOn(isVoiceOn), [isVoiceOn, sound]);
  useEffect(() => {
    if (!audio.isSupported()) return;
    const timer = window.setInterval(() => sound.tick(), TICK_MS);
    return () => window.clearInterval(timer);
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
