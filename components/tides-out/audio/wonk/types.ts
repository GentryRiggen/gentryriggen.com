import type { Effect } from "../kit";

/** What one wonky car sounds like. */
export interface WonkVoice {
  /** The car's own engine is still heard. */
  hasMotor?: boolean;
  /** One for each `what` its rule tells of (`n` is how hard), and "on" and
   *  "off" if the ordinary poof won't do. Feet, hiccups and hups are told
   *  one by one, so they are always in time with the picture. */
  sounds: Readonly<Record<string, Effect>>;
  /** Seconds before the same one may sound again; 0.05 if left out. */
  gaps?: Readonly<Record<string, number>>;
}
