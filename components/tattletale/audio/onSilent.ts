import {
  applyAudioSession,
  type SessionType,
} from "@/components/game-audio/audioSession";
import {
  createStoredSetting,
  type StoredSetting,
} from "@/components/ship-builder/hooks/createStoredSetting";

/**
 * Tattletale's own "Play on silent", on by default. You find out where Gran is
 * by ear, so an iPad left on silent would take half the game away and say
 * nothing about it. On, the sound plays whatever the silent switch says (and
 * the device's own music stops); off, the switch is obeyed and music plays on.
 */
export const onSilent: StoredSetting<boolean> = createStoredSetting<boolean>({
  key: "tattletale:ui:playOnSilent",
  parse: (raw) => raw !== "off",
  serialize: (value) => (value ? "on" : "off"),
  fallback: true,
});

/** What to ask the device for, read again each time sound is made. */
export const tattleSession = (): SessionType =>
  onSilent.get() ? "playback" : "ambient";

/** The next tap after this brings the sound back. */
export function setOnSilent(isOn: boolean): void {
  onSilent.set(isOn);
  applyAudioSession(tattleSession());
}

/** Whether the device has such a thing (Safari 16.4 and up). */
export const canPlayOnSilent = (): boolean =>
  typeof navigator !== "undefined" && "audioSession" in navigator;
