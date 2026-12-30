// How a text is taken apart to be said. The page and the recording script use
// this very file: a sentence is only found if both cut it the same way.

/** A full stop after one of these ends no sentence. */
const SHORT = /(?:^|[\s("“])(?:Mr|Mrs|Ms|Dr|St|vs)\.$/i;
const ENDS = /[.!?…]["'”’)]*$/;

/** The words as the screen counts them. */
export const wordsOf = (text: string): string[] =>
  text.trim().split(/\s+/).filter(Boolean);

/** One kind of quote and apostrophe, one space: what is heard, not typed. */
export const plain = (text: string): string =>
  wordsOf(text)
    .join(" ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...");

export interface Sentence {
  text: string;
  /** Which word of the whole text it begins with. */
  at: number;
}

/** `text` in sentences, as `plain` has them. No word is lost or cut. */
export function sentencesOf(text: string): Sentence[] {
  const words = plain(text).split(" ").filter(Boolean);
  const sentences: Sentence[] = [];
  let from = 0;
  words.forEach((word, i) => {
    const next = words[i + 1];
    const isEnd =
      next === undefined ||
      // "You've got this one now: 7 plus 8 is 15." Any sum may follow.
      /[a-z]:$/.test(word) ||
      (ENDS.test(word) &&
        !SHORT.test(word) &&
        // "Stop!" said Max.
        !/^["'(]*[a-z]/.test(next));
    if (!isEnd) return;
    sentences.push({ text: words.slice(from, i + 1).join(" "), at: from });
    from = i + 1;
  });
  return sentences;
}

/**
 * The name of a sentence's clip: 53 bits of it (cyrb53). Whoever reads it
 * learns nothing about what it says.
 */
export function clipKey(sentence: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < sentence.length; i += 1) {
    const c = sentence.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507);
  a ^= Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507);
  b ^= Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0))
    .toString(36)
    .padStart(11, "0");
}
