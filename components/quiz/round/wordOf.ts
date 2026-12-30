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

/** Where the voice is in each of the two, or -1. */
export function wordsOf(word: number, opener: string): [number, number] {
  const first = count(opener);
  return word < first ? [word, -1] : [-1, word - first];
}
