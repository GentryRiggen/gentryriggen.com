import { COMEBACKS, TRICKY_GOT, type Comeback } from "@/lib/quiz/comeback";
import type { Reading } from "@/lib/quiz/client/roundStore";

/** The word being read, if it is one of these that are read. */
export const wordOf = (reading: Reading | null, what: Reading["what"]) =>
  reading?.what === what ? reading.word : -1;

const count = (text: string) => text.trim().split(/\s+/).length;

/** "Yes!" and the reason after it. The first of them is never left empty. */
export function splitLead(lead: string): { opener: string; reason: string } {
  const [, opener, reason] = /^(.*?[.!?])\s+(\S[\s\S]*)$/.exec(lead.trim()) ?? [
    "",
    lead,
    "",
  ];
  return { opener, reason };
}

/**
 * The reason, and what is said after it about the child: that it went better
 * than the last time, or that it was a harder one.
 */
export function splitReason(
  text: string,
  back?: Comeback
): { reason: string; praise: string } {
  const praise = back ? COMEBACKS[back] : TRICKY_GOT;
  return text.endsWith(praise)
    ? { reason: text.slice(0, -praise.length).trim(), praise }
    : { reason: text, praise: "" };
}

/** Where the voice is in each of these, that are read one after the other, or -1. */
export function wordsOf(word: number, ...texts: string[]): number[] {
  let from = 0;
  return texts.map((text) => {
    const place = word - from;
    const length = text.trim() ? count(text) : 0;
    from += length;
    return place >= 0 && place < length ? place : -1;
  });
}
