import { createChannelSettings } from "@/components/game-audio/channels";

/**
 * Sound on or off, remembered per device: the `effects` channel, on by
 * default (nothing plays before the player's first tap anyway).
 */
export const hardpointChannels = createChannelSettings("hardpoint");

/** The few synth cues the commanders bring (0.8.0). */
export type SoundName = "sting" | "warlord" | "blip" | "boom" | "stamp";

let sink: ((name: SoundName) => void) | null = null;

/** Where sounds go; null while sound is off or not ready. */
export function setSoundSink(next: ((name: SoundName) => void) | null): void {
  sink = next;
}

/** Plays a cue if sound is on and unlocked; otherwise does nothing. */
export function playSound(name: SoundName): void {
  sink?.(name);
}
