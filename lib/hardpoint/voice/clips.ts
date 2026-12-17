/**
 * The recorded clip of a line, if it has one (0.45.0). A clip is named after
 * a hash of who says it, how, and its exact words, so an edited line simply
 * has no clip until `npm run voices:hardpoint` is run: it can never play
 * stale words.
 */

import type { CommanderId } from "../commander/commanders";
import { CAST, VOICE_MIX } from "./cast";
import recorded from "./clips.json";

/**
 * Every clip, by commander and line key: its length in seconds, then when
 * each word of the line starts, in hundredths of a second.
 */
type Recorded = Readonly<
  Record<string, Readonly<Record<string, readonly number[]>>>
>;

export interface VoiceClip {
  /** Its path on the site. */
  file: string;
  seconds: number;
  /** When each word starts (`wordsOf` the line), in seconds. */
  starts: readonly number[];
}

/** A line's words as the timings count them. */
export function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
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
  const { voice, engine, take } = CAST[id];
  return hash(`${VOICE_MIX}|${engine}|${voice}|${take}|${text}`);
}

export function clipFile(id: CommanderId, key: string): string {
  return `/hardpoint/voice/${id}/${key}.mp3`;
}

export function clipFor(id: CommanderId, text: string): VoiceClip | null {
  const key = lineKey(id, text);
  const clip = (recorded as unknown as Recorded)[id]?.[key];
  if (!clip) return null;
  const [seconds, ...starts] = clip;
  return {
    file: clipFile(id, key),
    seconds,
    starts: starts.map((hundredths) => hundredths / 100),
  };
}
