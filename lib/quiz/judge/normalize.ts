/** Sounds made while thinking. They never change what was said. */
const FILLERS = new Set([
  "um",
  "umm",
  "uh",
  "uhh",
  "uhm",
  "er",
  "erm",
  "hm",
  "hmm",
  "mm",
]);

const APOSTROPHES = /['`´‘’ʼ′]/g;

/** "mm-hmm" and "uh-uh" are answers, not fillers. */
const YES = /\b(m+[- ]?hm+|uh[- ]?huh)\b/g;
const NO = /\b(uh-uh|nuh[- ]uh)\b/g;

/**
 * Lower case, no punctuation, accents or fillers. Apostrophes go, so "it's" and "its"
 * compare equal. A point or a slash between two digits stays: 3.5 and 5/8 are
 * not two numbers. "like" is only a filler at the start ("I like it").
 */
export function normalize(said: string): string {
  const words = said
    .toLowerCase()
    .replace(APOSTROPHES, "")
    // Takes accents off their letters, and makes ¾ into 3/4.
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u2044/g, "/")
    .replace(YES, " yes ")
    .replace(NO, " no ")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/[^a-z0-9./]+/g, " ")
    .replace(/(\d[./])(?=\d)|[./]/g, (_, between?: string) => between ?? " ")
    .split(" ")
    .filter((word) => word !== "" && !FILLERS.has(word));
  while (words[0] === "like") words.shift();
  return words.join(" ");
}
