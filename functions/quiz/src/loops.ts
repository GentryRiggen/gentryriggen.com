import { normalize } from "@/lib/quiz/judge/normalize";

/**
 * How often words may come back to back. A child does say "no no no", or a
 * whole line twice. Whisper, stuck on a noise, goes on for much longer.
 */
const MOST_IN_A_ROW = { short: 5, long: 3 };
/** Words in a "short" phrase, at most. */
const SHORT = 2;

/** Whether the same words come round and round, as Whisper does when stuck. */
export function isLooped(transcript: string): boolean {
  const words = normalize(transcript).split(" ").filter(Boolean);
  const longest = Math.floor(words.length / (MOST_IN_A_ROW.long + 1));
  for (let size = 1; size <= Math.max(longest, SHORT); size += 1) {
    const most = size <= SHORT ? MOST_IN_A_ROW.short : MOST_IN_A_ROW.long;
    // Each word that is the same as the one a phrase before it.
    let same = 0;
    for (let i = size; i < words.length; i += 1) {
      same = words[i] === words[i - size] ? same + 1 : 0;
      if (same >= size * most) return true;
    }
  }
  return false;
}
