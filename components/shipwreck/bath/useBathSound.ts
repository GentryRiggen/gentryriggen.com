"use client";

import { useCallback, useEffect, useRef } from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import { playBathSound, type BathSound } from "./bathSounds";

/** The bath's loudness on the game's own bus. */
const BATH_LEVEL = 0.75;

/**
 * Plays the bath's sounds into their own bus on the game's audio (`engine`:
 * null while sound is off or not unlocked yet), so leaving the bath, or
 * turning sound off, quiets a long gurgle at once.
 */
export function useBathSound(
  engine: () => VoiceEngine | null,
  isOn: boolean
): (sound: BathSound, level?: number) => void {
  const bus = useRef<{ of: VoiceEngine; gain: GainNode } | null>(null);
  const quiet = useCallback(() => {
    const b = bus.current;
    bus.current = null;
    if (!b) return;
    try {
      b.gain.gain.setTargetAtTime(0, b.of.ctx.currentTime, 0.05);
      setTimeout(() => b.gain.disconnect(), 400);
    } catch {
      // Its context is gone, and its sounds with it.
    }
  }, []);
  useEffect(() => {
    if (!isOn) quiet();
    return quiet;
  }, [isOn, quiet]);
  return useCallback(
    (sound, level) => {
      const e = engine();
      if (!e) return;
      if (bus.current?.of !== e) {
        const gain = e.ctx.createGain();
        gain.gain.value = BATH_LEVEL;
        gain.connect(e.bus);
        bus.current = { of: e, gain };
      }
      playBathSound({ ...e, bus: bus.current.gain }, sound, level);
    },
    [engine]
  );
}
