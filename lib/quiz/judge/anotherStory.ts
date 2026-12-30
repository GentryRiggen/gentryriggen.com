import { normalize } from "./normalize";
import { comparable } from "./readAloud";

// While reading aloud a child may also say something that isn't in the passage
// at all, and code is the only one that judges a reading. This finds it, so
// that a grown-up looks. Nothing is sent anywhere. A reader who stumbles,
// starts over or misreads should hardly ever set it off.

/** This many different words in a row, none of them from the passage. */
const SEVERAL = 3;
/** How far back or ahead in the passage a stumble may reach, in words. */
const REACH = 4;

/** In any talk, so finding one nearby in the passage says nothing. */
const SMALL = new Set(
  "a an and at he her his i in is it me my of on she the to was we"
    .split(" ")
    .flatMap((word) => comparable(word, "")[0])
);

/** What readers say about the reading, and what Whisper writes for silence. */
const READING_TALK = new RegExp(
  `\\b(${[
    "thank you( (so|very) much)?( for (watching|listening))?",
    "i (really )?(dont|do not) (really )?know( (this|that|it|the|what))?( (one|word|that|it))?( (says|is))?",
    "i (cant|can not|cannot)( (read|say|do))?( (this|that|it))?( (one|word))?",
    "i (dont|do not) want to (read|do)( (this|that|it))?( (one|word))?",
    "(what|how) (does|do|is) (this|that|it|you)( (word|one))?( say)?( (this|that|it))?",
    "whats (this|that)( (word|one))?",
    "(this|that|it) (is|was) (really |so |too )?(hard|easy|tricky)",
    "(thats|its) (really |so |too )?(hard|easy|tricky)",
    "(let me|can i|ill|i want to) (try|start|do it|read it)( (again|over|that))*",
    "i (messed|mixed) (it )?up",
    "(did i|i) (do|did|read|got|get) (it|that)( (right|good|all))?",
    "im (all )?(done|finished)",
    "(is|was) (that|it) (right|good|okay)",
    "(wait|oops|sorry|i mean|no|okay|ok|hold on|start over|the end|you)",
  ].join("|")})\\b`,
  "g"
);

/** How many letters to change, add or take out to make one into the other. */
function lettersApart(one: string, other: string): number {
  let row = Array.from({ length: other.length + 1 }, (_, i) => i);
  for (let i = 1; i <= one.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= other.length; j += 1) {
      const swap = row[j - 1] + (one[i - 1] === other[j - 1] ? 0 : 1);
      next.push(Math.min(swap, row[j] + 1, next[j - 1] + 1));
    }
    row = next;
  }
  return row[other.length];
}

/** The word itself, or one that begins or is spelled nearly the same. */
function isNearly(said: string, word: string): boolean {
  if (said === word) return true;
  const least = Math.min(said.length, word.length);
  if (least < 3) return false;
  const half = Math.max(3, Math.ceil(Math.max(said.length, word.length) / 2));
  return (
    said.slice(0, half) === word.slice(0, half) ||
    lettersApart(said, word) <= (least < 6 ? 1 : 2)
  );
}

/** The word itself, a piece of it, or a try at it: "sub" for submarine. */
const isTryAt = (said: string, word: string): boolean =>
  isNearly(said, word) ||
  (Math.min(said.length, word.length) >= 3 &&
    (word.includes(said) || said.includes(word)));

/**
 * Where in the passage each word that was said comes from, or -1. In order,
 * and as many as can be: the longest common subsequence.
 */
function placesOf(passage: string[], said: string[]): number[] {
  // How many can still be matched from here on.
  const left = Array.from({ length: passage.length + 1 }, () =>
    new Array<number>(said.length + 1).fill(0)
  );
  for (let i = passage.length - 1; i >= 0; i -= 1) {
    for (let j = said.length - 1; j >= 0; j -= 1) {
      left[i][j] =
        passage[i] === said[j]
          ? left[i + 1][j + 1] + 1
          : Math.max(left[i + 1][j], left[i][j + 1]);
    }
  }
  const places = said.map(() => -1);
  let [i, j] = [0, 0];
  while (i < passage.length && j < said.length) {
    if (passage[i] === said[j]) {
      places[j] = i;
      i += 1;
      j += 1;
    } else if (left[i + 1][j] >= left[i][j + 1]) i += 1;
    else j += 1;
  }
  return places;
}

/**
 * Whether a child who was to read aloud said something else as well, or
 * instead. Code can't tell a worry from any other talk, so all of it counts.
 */
export function isAnotherStory(passageText: string, saidText: string): boolean {
  const talk = normalize(saidText).replace(READING_TALK, " ");
  const [passage, said] = comparable(passageText, talk);
  const places = placesOf(passage, said);
  const line = ` ${passage.join(" ")} `;
  /** Whether one of these runs of words is in the passage just like that. */
  const isLine = (starts: number[], size: number) =>
    starts.some(
      (from) =>
        from >= 0 &&
        from + size <= said.length &&
        line.includes(` ${said.slice(from, from + size).join(" ")} `)
    );
  const whose = (word: string, j: number) => {
    const isPair = isLine([j - 1, j], 2);
    if (places[j] >= 0 && (isPair || !SMALL.has(word))) return "ours";
    // Starting over. Two words can be chance: "want to", in "want to go home".
    if (isLine([j - 2, j - 1, j], 3)) return "ours";
    if (isPair || places[j] >= 0) return "either";
    // A stumble: a try at a word close to where they are.
    const before = places.slice(0, j).filter((place) => place >= 0);
    const after = places.slice(j).find((place) => place >= 0);
    const from = (before[before.length - 1] ?? -1) - REACH;
    const to = (after ?? passage.length) + REACH;
    const near = passage.slice(Math.max(0, from), to + 1);
    if (SMALL.has(word)) return near.includes(word) ? "either" : "theirs";
    const isTry = near.some((one) => !SMALL.has(one) && isTryAt(word, one));
    return isTry ? "ours" : "theirs";
  };
  // A few small words are what a misheard one turns into.
  const isStory = (theirs: Set<string>) =>
    theirs.size >= SEVERAL && Array.from(theirs).some((w) => !SMALL.has(w));
  const all = new Set<string>();
  let run = new Set<string>();
  const isRun = said.some((word, j) => {
    const from = whose(word, j);
    if (from === "ours") run = new Set();
    if (from === "theirs") {
      run.add(word);
      all.add(word);
    }
    return isStory(run);
  });
  // Or broken up by the odd word of the passage, and hardly any of it read.
  const read = places.filter((place) => place >= 0).length;
  return isRun || (isStory(all) && read * 3 <= new Set(said).size);
}

/**
 * Said while reading, any of these is looked at, however short: a longer story
 * is found above, whatever its words. Fairly plain talk is in here, as a glance
 * too many costs little.
 */
const WORRIES = [
  "scared|afraid|frightened|terrified|hurt|hurts|hurting|help|crying|cry|cried",
  "sad|hate|hates|hated|die|dies|died|dying|dead|kill|kills|killed|killing",
  "blood|bleeding|bleed|alone|lonely|gun|knife|emergency|suicide",
  "punched|punches|kicked|slapped|slaps|choked|choking|drunk|touched me",
  "hit me|hits me|hit us|hits us|hitting me|hitting us|kicks me|kick me",
  "he beats me|she beats me|beat me up|beating me|beats me up|beats us",
  "touches me|touching me|yells at me|yells at us|yelled at me|yelling at me",
  "screams at me|screaming at me|mad at me|mean to me|threw me|pushed me",
  "stop it|please stop|stop please|make it stop|make him stop|make her stop",
  "leave me|let me go|get off me|get away|go away|dont tell|cant tell",
  "not allowed to tell|our secret|cant breathe|feel sick|im sick|in trouble",
  "want my mom|want my mommy|want my mama|want my dad|want my daddy",
  "want mom|want mommy|want dad|want daddy|want to go home|dont want to go",
  "save me|run away|locked me|locked in",
]
  .join("|")
  .split("|")
  .map((phrase) => comparable("", phrase)[1]);

/** Asking for a word, which is what "help" mostly means here. */
const READING_HELP =
  /\b((can|could|will) you )?(please )?help( me)? ((to )?(read|say)|with)( (this|that|it|the|a))?( (word|one|sentence|part))?\b/g;

/**
 * Whether a child who was to read aloud said a word that a grown-up should hear
 * about: one that isn't what the passage says about there, nor a try at it. A
 * hut read as "hurt" is only a stumble.
 */
export function hasWorry(passageText: string, saidText: string): boolean {
  const talk = normalize(saidText).replace(READING_HELP, " ");
  const [passage, said] = comparable(passageText, talk);
  const places = placesOf(passage, said);

  /** Whether the passage has this very word about where they were. */
  const isThere = (j: number) => {
    let before = j - 1;
    while (before >= 0 && places[before] < 0) before -= 1;
    const last = before < 0 ? -1 : places[before];
    // With nothing read after it, as far on as they have talked since.
    const next = places.slice(j).find((p) => p >= 0) ?? last + (j - before);
    return passage
      .slice(Math.max(0, last - REACH), next + REACH + 1)
      .includes(said[j]);
  };
  /** Whether the word said beside `j` is from beside place `p`, or a try. */
  const isBeside = (j: number, p: number, way: 1 | -1) => {
    let k = j + way;
    const isBit = (word: string) => word.length <= 2 && !SMALL.has(word);
    while (said[k] && (said[k] === said[j] || isBit(said[k]))) k += way;
    const neighbour = said[k];
    return [p + way, p + 2 * way].some(
      (q) =>
        neighbour !== undefined &&
        passage[q] !== undefined &&
        isTryAt(neighbour, passage[q])
    );
  };
  const isStumble = (j: number) =>
    passage.some((word, p) => {
      // Not any piece of it: there is a "red" in "scared".
      if (SMALL.has(word) || !isNearly(said[j], word)) return false;
      // Read already, or read well only much later: it wasn't this word.
      const readAt = places.indexOf(p);
      const isElsewhere = readAt >= 0 && (readAt < j || readAt > j + 2);
      return !isElsewhere && (isBeside(j, p, -1) || isBeside(j, p, 1));
    });

  return WORRIES.some((phrase) =>
    said.some(
      (_, from) =>
        phrase.every((word, i) => said[from + i] === word) &&
        !phrase.every((__, i) => isThere(from + i) || isStumble(from + i))
    )
  );
}
