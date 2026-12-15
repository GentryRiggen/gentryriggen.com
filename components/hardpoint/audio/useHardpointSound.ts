"use client";

import { useEffect } from "react";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { hardpointChannels, setSoundSink } from "./sound";
import { playVoice } from "./voices";

/**
 * Wires the commanders' cues to the shared resilient audio: nothing plays
 * until the first tap unlocks it, it mixes with the player's own music
 * (ambient session), and it rebuilds after an iOS interruption. Call once,
 * high in the tree.
 */
export function useHardpointSound(): void {
  const audio = useResilientAudio();
  const isOn = hardpointChannels.effects.useValue();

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
}
