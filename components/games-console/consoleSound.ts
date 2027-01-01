import { useSyncExternalStore } from "react";
import type { SessionType } from "@/components/game-audio/audioSession";
import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";

/**
 * The console's sound switch, which must always tell the truth: when it says
 * on, sound is heard. An iPhone on silent mutes a page that only mixes in
 * ("ambient"), so there the console starts off, and turning it on plays even
 * on silent ("playback", which pauses the player's music: they asked for
 * sound). Anywhere else it starts on.
 */
const choice = createStoredSetting<"on" | "off" | null>({
  key: "games:ui:effects",
  parse: (raw) => (raw === "on" || raw === "off" ? raw : null),
  serialize: (value) => value,
  fallback: null,
});

/** An iPhone or iPad: a silent switch, and a way to play in spite of it. */
const canBeSilenced = (): boolean =>
  "audioSession" in navigator &&
  window.matchMedia?.("(pointer: coarse)").matches === true;

function get(): boolean {
  const chosen = choice.get();
  return chosen === null ? !canBeSilenced() : chosen === "on";
}

export const consoleSound = {
  get,
  set: (isOn: boolean) => choice.set(isOn ? "on" : "off"),
  useValue: () => useSyncExternalStore(choice.subscribe, get, () => true),
};

export const consoleSession = (): SessionType =>
  get() ? "playback" : "ambient";
