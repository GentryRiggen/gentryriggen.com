/**
 * The recorded clip of a line, if it has one (0.45.0). A clip is named after
 * a hash of who says it, how, and its exact words, so an edited line simply
 * has no clip until `npm run voices:hardpoint` is run: it can never play
 * stale words.
 */

import type { CommanderId } from "../commander/commanders";
import { CAST, VOICE_MIX } from "./cast";
import recorded from "./clips.json";

/** Seconds of every clip, by commander and line key. */
type Recorded = Readonly<Record<string, Readonly<Record<string, number>>>>;

export interface VoiceClip {
  /** Its path on the site. */
  file: string;
  seconds: number;
}

/** 53 bits of a string (cyrb53), as hex. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507);
  a ^= Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507);
  b ^= Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16);
}

export function lineKey(id: CommanderId, text: string): string {
  const { voice, rate } = CAST[id];
  return hash(`${VOICE_MIX}|${voice}|${rate}|${text}`);
}

export function clipFile(id: CommanderId, key: string): string {
  return `/hardpoint/voice/${id}/${key}.mp3`;
}

export function clipFor(id: CommanderId, text: string): VoiceClip | null {
  const key = lineKey(id, text);
  const seconds = (recorded as Recorded)[id]?.[key];
  return seconds === undefined ? null : { file: clipFile(id, key), seconds };
}
