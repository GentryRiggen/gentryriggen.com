import { createChannelSettings } from "@/components/game-audio/channels";
import { cueOfSound, cueScore } from "./scoreCues";

/**
 * Music and sound effects, each on or off by itself (0.40.0), remembered per
 * device and on by default (nothing plays before the player's first tap).
 */
export const hardpointChannels = createChannelSettings("hardpoint");

const SPLIT_KEY = "hardpoint:ui:split";

/**
 * Until 0.40.0 turning sound off silenced the music too. Once per device:
 * someone who had it off keeps their quiet.
 */
export function keepOldMute(): void {
  try {
    if (window.localStorage.getItem(SPLIT_KEY)) return;
    window.localStorage.setItem(SPLIT_KEY, "1");
  } catch {
    return;
  }
  if (!hardpointChannels.effects.get()) hardpointChannels.music.set(false);
}

/** The commanders' cues (0.8.0). */
export type CommanderSound =
  | "sting"
  | "warlord"
  | "blip"
  | "dropout"
  | "boom"
  | "stamp"
  | "powerUp"
  | "stomp";

/** The battle's own sounds (0.26.0). */
export type BattleSound =
  | "deploy"
  | "flip"
  | "fade"
  | "step"
  | "fireBrass"
  | "fireRattlers"
  | "fireQuiet"
  | "fireOverwatch"
  | "fireNeutral"
  | "fireGun"
  | "fireDrones"
  | "hit"
  | "shield"
  | "wreck"
  | "walkerHit"
  | "scan"
  | "emp"
  | "shell"
  | "lance"
  | "charge"
  | "repair"
  | "blocked"
  | "turnYours"
  | "turnTheirs"
  | "pick"
  | "link"
  | "finish"
  | "eject"
  | "chute"
  | "overdrive"
  | "overdriveReady";

export type SoundName = CommanderSound | BattleSound;

export interface SoundOptions {
  /** How hard it lands, 1 to 3. */
  weight?: number;
  /** A chain's length: each link rings a step higher. */
  step?: number;
}

type Sink = (name: SoundName, options: SoundOptions) => void;

let sink: Sink | null = null;

/** Where sounds go; null while sound is off or not ready. */
export function setSoundSink(next: Sink | null): void {
  sink = next;
}

/**
 * Plays a cue if sound is on and unlocked; otherwise does nothing. The
 * music hears some of them as well, with sound effects on or off.
 */
export function playSound(name: SoundName, options: SoundOptions = {}): void {
  sink?.(name, options);
  const cue = cueOfSound(name, options);
  if (cue) cueScore(cue);
}
