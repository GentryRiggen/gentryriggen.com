import type { Trouble } from "@/lib/tattletale/net/together";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";

/** What is written is what is said: lib/tattletale/voice/together.ts. */
export const say = (cue: HouseCue): string => SCRIPT[cue][0];

/** What went wrong, in few and kind words, and never anybody's fault. */
export const wordsFor = (trouble: Trouble): string => say(`net-${trouble}`);
