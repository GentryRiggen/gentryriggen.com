import type { SeaId } from "@/lib/tides-out/ids";
import type { CrashSoundId } from "./crash";
import type { HappenSoundId } from "./happen";
import type { WonkId } from "@/lib/tides-out/wonk";
import type { YardSoundId } from "./yard";
import type { GoatSoundId } from "./goat";
import type { KitchenSoundId } from "./kitchen";

export type Mood =
  "off" | "title" | "drain" | "free" | "job" | "hurry" | "garage";

export type SoundId =
  | HappenSoundId
  /** Driven straight through; `n` in a row. */
  | CrashSoundId
  /** The shipyard's; for a part's answer `n` is how near, 0 to 1. */
  | YardSoundId
  | "heave"
  | "pop"
  | "gulp"
  | "burp"
  | "splash"
  | "bigsplash"
  | "pearl"
  | "gold"
  | "chest"
  | "jump"
  | "land"
  | "bigland"
  | "bump"
  | "flip"
  | "trick"
  | "combo"
  | "botch"
  | "turbo"
  | "empty"
  | "honk"
  | "ping"
  | "echo"
  | "dig"
  | "found"
  | "fish"
  | "tip"
  | "gate"
  | "wronggate"
  | "count"
  | "go"
  | "thief"
  | "caught"
  | "horn"
  | "wave"
  | "float"
  | "geyser"
  | "ice"
  | "tick"
  | "win"
  | "nearly"
  | "star"
  | "buy"
  | "nope"
  | "tap"
  | "open"
  /** A trampoline; `n` 0 to 6, bounces in a row. */
  | "boing"
  | "cannon"
  /** A loop or a slide, ridden. */
  | "whoosh"
  /** A toy knocked; `n` 0 to 1, how hard. */
  | "smash"
  /** One domino; `n` climbs along the row. */
  | "topple"
  | "strike"
  | "goal"
  /** A mystery box opens. */
  | "mystery"
  | "quackrain"
  | "grow"
  | "shrink"
  /** The flying saucer's beam. */
  | "tractor"
  /** Two cars bump. */
  | "bonk"
  | "fireworks"
  /** A new car lands in the garage. */
  | "swap"
  /** The custom shop: bangs out of the pipes, springs, an air gun. */
  | "backfire"
  | "hydraulics"
  | "wrench"
  | KitchenSoundId
  | GoatSoundId;

export type Ground = "sand" | "ice" | "rock" | "wet";

/** What is under the bonnet, if there is a bonnet. */
export type MotorKind =
  | "petrol"
  /** A slow, lumpy V8 diesel. */
  | "big"
  /** High and revvy. */
  | "race"
  /** A whirr. */
  | "electric"
  /** A small outboard: pop, pop, pop. */
  | "putter"
  /** A theremin's hum. */
  | "space"
  /** Real cars' own: a petrol V8's burble, */
  | "v8"
  /** a V12 that sings, */
  | "v12"
  /** a rally car's four with a big turbo that chatters off the throttle, */
  | "turbo"
  /** and a truck's diesel, knocking. */
  | "diesel";

export interface MotorState {
  /** Petrol if left out. It may change while running. */
  car?: MotorKind;
  /** 0 to 1.4: how fast she goes. */
  pace: number;
  /** 0 to 1: the tyres letting go. */
  slide: number;
  isAir: boolean;
  isTurbo: boolean;
  /** The engine part, 0 to 4: a better one sounds better. */
  engine: number;
  ground: Ground | string;
}

export interface TideSound {
  /**
   * `n`: how many in a row (pearls, tricks, bounces and dominoes climb a
   * scale); for a honk the horn's place in `HORN_IDS`; for an echo how near
   * it is and for a smash how hard, 0 to 1.
   */
  play: (id: SoundId, n?: number) => void;
  /** What a wonky car does (audio/wonk): `what` in its rule's own words, or
   *  "on" and "off"; `hard` 0 to 1. */
  wonk: (id: WonkId, what: string, hard?: number) => void;
  /** Call about ten times a second while driving; null: the engine is off. */
  motor: (state: MotorState | null) => void;
  /** The sea's roar, 0 to 1: the drain, the tide, the wave behind you. */
  sea: (loud: number) => void;
  /**
   * What the band plays. Repeating the same call changes nothing, except
   * after a `tag`: then it starts the band again.
   */
  music: (mood: Mood, sea: SeaId) => void;
  /** A win or a nearly over the music, then rest until the next `music`. */
  tag: (kind: "win" | "nearly") => void;
  /** Says a recorded line (lib/tides-out/voice), instead of any other. */
  say: (text: string) => void;
  isTalking: () => boolean;
  /** Fetches every line, quietly: once she is driving. */
  loadVoice: () => void;
  hush: () => void;
}
