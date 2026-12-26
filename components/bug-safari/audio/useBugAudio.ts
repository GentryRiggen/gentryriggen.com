"use client";

import { useCallback, useEffect, useRef } from "react";
import { createChannelSettings } from "@/components/game-audio/channels";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import type { BugId } from "@/lib/bug-safari/bugs";
import { hush, speak, warmVoices } from "./speech";
import { playAir, playPhrase, playSound, SONGS, type SoundId } from "./sounds";

export const bugChannels = createChannelSettings("bug-safari", { voice: true });

export interface BugAudio {
  play: (id: SoundId) => void;
  /** The bug's own song, if it has one. */
  sing: (id: BugId) => void;
  say: (text: string) => void;
}

/**
 * Sound for the whole game. Nothing plays before the first tap (iOS), music
 * and birdsong are a phrase at a time with long rests, and the voice has its
 * own switch.
 */
export function useBugAudio(isNight: boolean): BugAudio {
  const audio = useResilientAudio();
  const isEffectsOn = bugChannels.effects.useValue();
  const isMusicOn = bugChannels.music.useValue();
  const isVoiceOn = bugChannels.voice.useValue();
  const on = useRef({ isEffectsOn, isVoiceOn });
  useEffect(() => {
    on.current = { isEffectsOn, isVoiceOn };
    if (!isVoiceOn) hush();
  }, [isEffectsOn, isVoiceOn]);

  useEffect(() => {
    if (!isMusicOn) return;
    let beat = 0;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const engine = audio.engine();
      if (!engine) return;
      beat += 1;
      if (beat % 3 === 1) playPhrase(engine, isNight);
      else if (Math.random() < 0.75) playAir(engine, isNight);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [audio, isMusicOn, isNight]);

  useEffect(() => {
    warmVoices();
    const quiet = () => {
      if (document.visibilityState === "hidden") hush();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      hush();
    };
  }, []);

  const play = useCallback(
    (id: SoundId) => {
      const engine = on.current.isEffectsOn ? audio.engine() : null;
      if (engine) playSound(engine, id);
    },
    [audio]
  );
  const sing = useCallback(
    (id: BugId) => {
      const engine = on.current.isEffectsOn ? audio.engine() : null;
      if (engine) SONGS[id]?.(engine);
    },
    [audio]
  );
  const say = useCallback((text: string) => {
    if (on.current.isVoiceOn) speak(text);
  }, []);
  return { play, sing, say };
}
