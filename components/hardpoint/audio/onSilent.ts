import {
  applyAudioSession,
  type SessionType,
} from "@/components/game-audio/audioSession";
import {
  createStoredSetting,
  type StoredSetting,
} from "@/components/ship-builder/hooks/createStoredSetting";

/**
 * Hardpoint's own "Play on silent" (0.75.6), on by default: the sound plays
 * with the iPhone's silent switch on (a "playback" session, which pauses the
 * player's music). Off makes the game ambient, so the silent switch mutes it
 * and music keeps playing. Both values are stored ("on"/"off"); a missing key
 * is on. The other games keep the shared `playOnSilent` (off by default).
 */
export const hardpointOnSilent: StoredSetting<boolean> =
  createStoredSetting<boolean>({
    key: "hardpoint:ui:playOnSilent",
    parse: (raw) => raw !== "off",
    serialize: (value) => (value ? "on" : "off"),
    fallback: true,
  });

/** The audio session Hardpoint asks for, read fresh each time. */
export function hardpointSession(): SessionType {
  return hardpointOnSilent.get() ? "playback" : "ambient";
}

/** Changes the setting and applies it at once (the next tap resumes sound). */
export function setHardpointOnSilent(next: boolean): void {
  hardpointOnSilent.set(next);
  applyAudioSession(hardpointSession());
}

/** Whether this browser has the audio session API (Safari 16.4+). */
export function canPlayOnSilent(): boolean {
  return typeof navigator !== "undefined" && "audioSession" in navigator;
}
