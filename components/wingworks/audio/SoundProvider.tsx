"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { createSounds, soundAllowed, type WingworksSounds } from "./sounds";

const SoundContext = createContext<WingworksSounds | null>(null);

interface SoundProviderProps {
  /** The save's sound setting (a test-driven browser stays silent). */
  enabled: boolean;
  children: React.ReactNode;
}

/**
 * One audio context for the whole game (the hangar and the flight share
 * it), unlocked by the first touch or key and kept alive across app
 * switches by the game kit's resilient audio.
 */
export default function SoundProvider({
  enabled,
  children,
}: SoundProviderProps) {
  const audio = useResilientAudio({ masterLevel: 0.7 });
  const sounds = useMemo(() => createSounds(audio), [audio]);
  useEffect(() => {
    sounds.setEnabled(soundAllowed(enabled));
  }, [sounds, enabled]);
  useEffect(() => () => sounds.hush(), [sounds]);
  return (
    <SoundContext.Provider value={sounds}>{children}</SoundContext.Provider>
  );
}

const SILENT: WingworksSounds = {
  setEnabled() {},
  attach() {},
  remove() {},
  tear() {},
  crash() {},
  splash() {},
  touch() {},
  boost() {},
  chute() {},
  balloon() {},
  splashSoft() {},
  chime() {},
  star() {},
  fly() {},
  hush() {},
};

/** The game's sounds; silent outside a provider (unit tests). */
export function useSounds(): WingworksSounds {
  return useContext(SoundContext) ?? SILENT;
}
