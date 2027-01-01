"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { applyAudioSession } from "@/components/game-audio/audioSession";
import { createChannelSettings } from "@/components/game-audio/channels";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { loadKit } from "./music/player";
import { tattleSession } from "./onSilent";
import { captionNow, onCaption } from "./speaker";
import { TattleSound } from "./tattleSound";

export const tattleChannels = createChannelSettings("tattletale", {
  voice: true,
});

const TICK_MS = 60;
/** The house comes first; then the instruments, before anybody taps. */
const KIT_AFTER_MS = 900;

/** Unpacks a recording without a tap, which a playing context would need. */
function decoder(): BaseAudioContext {
  return new OfflineAudioContext(1, 1, 48000);
}

/** What Gran is saying just now, or null: also when Voices is off. */
export const useCaption = (): string | null =>
  useSyncExternalStore(onCaption, captionNow, () => null);

/** The game's sound: one desk for the whole visit. */
export function useTattleSound(): TattleSound {
  const audio = useResilientAudio({ session: tattleSession });
  const [sound] = useState(() => new TattleSound(() => audio.engine()));
  const isMusicOn = tattleChannels.music.useValue();
  const isEffectsOn = tattleChannels.effects.useValue();
  const isVoiceOn = tattleChannels.voice.useValue();
  useEffect(() => sound.setMusicOn(isMusicOn), [isMusicOn, sound]);
  useEffect(() => sound.setEffectsOn(isEffectsOn), [isEffectsOn, sound]);
  useEffect(() => sound.setVoiceOn(isVoiceOn), [isVoiceOn, sound]);
  useEffect(() => {
    applyAudioSession(tattleSession());
    // The next game asks for its own.
    return () => applyAudioSession();
  }, []);
  useEffect(() => {
    if (!isMusicOn || typeof OfflineAudioContext !== "function") return;
    const timer = window.setTimeout(() => {
      // If it doesn't come, the band asks again when it sits down.
      loadKit(decoder).catch(() => undefined);
    }, KIT_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [isMusicOn]);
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
