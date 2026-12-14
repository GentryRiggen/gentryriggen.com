/**
 * How the four leaders greet a commander who holds a prestige mark
 * (0.21.0): as a peer, each in their own voice (Vane and Rattle
 * grudgingly). Said on the entrance card instead of their usual intro,
 * when the faction you bring holds a mark. The same rules as every
 * commander line: 4 to 12 words, at most 60 characters, never a hint.
 * Pure data.
 */

import { mixSeed } from "../battle/rng";
import type { CommanderId } from "./commanders";

export type LeaderId = "vane" | "rattle" | "wren" | "pell";

export const PEER_LINES: Readonly<Record<LeaderId, readonly string[]>> = {
  vane: [
    "A marked commander. I suppose even I must nod.",
    "Hm. You wear a mark. Very well, as equals.",
    "The Legion salutes rank. Grudgingly, in your case.",
    "Someone let you keep a mark. Remarkable. Begin.",
  ],
  rattle: [
    "A MARK? Okay, okay, you're legit. Still gonna wreck you!",
    "Fine, you're a big deal now. So am I. Let's GO!",
    "Look who earned a mark! Finally, a real show!",
  ],
  wren: [
    "Oh, it's you. It's an honour, truly. Shall we?",
    "A marked commander. I'm very glad it's you. Sorry.",
    "We've both been at this a while, haven't we?",
  ],
  pell: [
    "Marked commander. Your file got thicker. So did mine.",
    "You earned a mark. I flagged it. Respectfully.",
    "Peer to peer: I still saw you coming.",
  ],
};

export function isLeaderId(id: CommanderId): id is LeaderId {
  return id === "vane" || id === "rattle" || id === "wren" || id === "pell";
}

/**
 * What a leader says to a commander holding `marks` marks, or null when
 * they greet you as usual (not a leader, or no mark). Picked by the
 * battle seed, so a reload says the same.
 */
export function peerLine(
  id: CommanderId,
  marks: number,
  seed: number
): string | null {
  if (marks <= 0 || !isLeaderId(id)) return null;
  const lines = PEER_LINES[id];
  return lines[mixSeed(seed, 0x9ee7) % lines.length];
}
