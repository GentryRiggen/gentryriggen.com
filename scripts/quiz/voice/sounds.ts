import { aloud } from "./aloud";

// From words to the sounds Kokoro was taught with. This is the part of its own
// misaki (Apache 2.0, github.com/hexgrad/misaki, en.py) that plain sentences
// need: its dictionary, its endings and its stress. A word it doesn't know is
// asked of eSpeak.

type Entry = string | Record<string, string | null>;
export type Dictionary = Readonly<Record<string, Entry>>;

export interface Reader {
  dictionaries: readonly Dictionary[];
  isBritish: boolean;
  /** For a word that is in no dictionary. */
  guess: (word: string) => Promise<string>;
}

export interface Reading {
  sounds: string;
  /** For each written word, where in `sounds` it starts. */
  starts: number[];
  /** Words worth a listen: guessed, or said in more than one way. */
  unsure: string[];
}

const VOWELS = "AIOQWYaiuæɑɒɔəɛɜɪʊʌᵻ";
const TAPS = "AIOWYiuæɑəɛɪɹʊʌ";
const MARKS = ".,!?;:…—“”";
const [STRONG, WEAK] = ["ˈ", "ˌ"];

const has = (all: string, one: string | undefined) =>
  one !== undefined && one !== "" && all.includes(one);

/** The stress mark goes right before the vowel it is for. */
function stressed(mark: string, sounds: string): string {
  const at = Array.from(sounds).findIndex((sound) => VOWELS.includes(sound));
  return at < 0 ? sounds : sounds.slice(0, at) + mark + sounds.slice(at);
}

/** A capital letter begins a sentence or a name: it isn't swallowed. */
const firm = (sounds: string) =>
  sounds.includes(STRONG) || sounds.includes(WEAK)
    ? sounds
    : stressed(WEAK, sounds);

/** As a word that is talked about: never swallowed. */
const stressedWell = (sounds: string) =>
  sounds.includes(STRONG)
    ? sounds
    : stressed(STRONG, sounds.replace(new RegExp(WEAK, "g"), ""));

const THAT_ONE =
  /^(of|for|to|in|on|at|by|with|from|about|after|into|is|was|does|do|did|like|than|and|or|not|reading|make|makes|let|say|says|get|have|had|all|call|what|which|use|take|add|try|save|hear|why|how|now)$/;

/**
 * Which way a word is said that is written one way and said in two. They read
 * what the questions really say: `unsure` lists the rest.
 */
const WAYS: Record<string, (before: string, after: string) => string> = {
  read: (before, after) =>
    /^(just|have|has|had|was|were|been|he|she|already)$/.test(before) ||
    // "I read for 35 minutes": that was yesterday.
    (before === "i" && /^(for|from)$/.test(after))
      ? "VBD"
      : "DEFAULT",
  live: () => "VERB",
  lives: (before) =>
    /^(their|our|your|many|nine)$/.test(before) ? "DEFAULT" : "VERB",
  close: (before, after) =>
    /^(your|the|it|its|his|her|them|this|that)$/.test(after) || before === "to"
      ? "VERB"
      : "DEFAULT",
  use: (before) =>
    /^(the|a|no|of|good|any|first)$/.test(before) ? "NOUN" : "DEFAULT",
  used: (_, after) => (after === "to" ? "VBD" : "DEFAULT"),
  wind: (_, after) => (after === "up" ? "VERB" : "DEFAULT"),
  desert: () => "DEFAULT",
  minute: () => "DEFAULT",
  house: () => "DEFAULT",
  houses: () => "DEFAULT",
  mouth: () => "DEFAULT",
  invite: () => "DEFAULT",
  invites: () => "DEFAULT",
  uses: () => "DEFAULT",
  closer: () => "DEFAULT",
  // "that one", not "the part that is left".
  that: (before, after) =>
    !before || !after || THAT_ONE.test(before) ? "DT" : "DEFAULT",
};

/**
 * Said otherwise than the dictionary has it, for Americans and for the
 * British. They learn to read in America, so where a word is itself the lesson
 * he says it as their teacher does.
 */
const OWN: Record<string, [american: string, british: string]> = {
  // His name: neither "dun" nor "Dano".
  dunno: ["dˌʌnˈO", "dˈʌnˌQ"],
  hmm: ["hˌʌmm", "hˈmm"],
  hm: ["hˌʌmm", "hˈmm"],
  oops: ["ˈups", "ˈuːps"],
  ipad: ["ˈIpˌæd", "ˈIpˌad"],
  tv: ["tˌivˈi", "tˌiːvˈiː"],
  ones: ["wˈʌnz", "wˈʌnz"],
  // The sound alone, with no "uh" after it, and three letters said as they
  // are in "visit".
  sh: ["ʃʃʃ", "ʃʃʃ"],
  vis: ["vˈɪz", "vˈɪz"],
  priya: ["pɹˈijə", "pɹˈiːjə"],
  ines: ["inˈɛz", "ɪnˈɛz"],
  idris: ["ˈɪdɹɪs", "ˈɪdɹɪs"],
  // The robot's bow, not a ribbon.
  bowed: ["bˈWd", "bˈWd"],
  // She left out its middle.
  dandelion: ["dˈændəlˌIən", "dˈandɪlˌIən"],
  fragile: ["fɹˈæʤᵊl", "fɹˈaʤᵊl"],
};

const LETTER = /^[A-Z]$/;

interface Place {
  isFirst: boolean;
  /** Nothing follows it but a mark, so it isn't swallowed. */
  isLast: boolean;
  /** S and H, or V I S. */
  isAmongLetters: boolean;
  /** The sound that comes after it. */
  next: string;
}

export async function readingOf(
  sentence: string,
  reader: Reader
): Promise<Reading> {
  const { dictionaries, isBritish, guess } = reader;
  const unsure: string[] = [];

  const entryOf = (word: string): Entry | undefined => {
    const upper = word.charAt(0).toUpperCase() + word.slice(1);
    for (const each of dictionaries) {
      const found = each[word] ?? each[word.toLowerCase()] ?? each[upper];
      if (found) return found;
    }
    return undefined;
  };

  function known(
    word: string,
    before: string,
    after: string,
    isLast: boolean
  ): string | null {
    const entry = entryOf(word);
    if (!entry) return null;
    if (typeof entry === "string") return entry;
    const way = WAYS[word.toLowerCase()];
    const { DEFAULT, None: alone, ...others } = entry;
    if (isLast && alone) return alone;
    if (way) return entry[way(before, after)] ?? DEFAULT;
    if (Object.values(others).some((one) => one && one !== DEFAULT)) {
      unsure.push(word);
    }
    return DEFAULT;
  }

  const plural = (stem: string) => {
    const end = stem.slice(-1);
    if (has("ptkfθ", end)) return `${stem}s`;
    if (has("szʃʒʧʤ", end)) return `${stem}${isBritish ? "ɪ" : "ᵻ"}z`;
    return `${stem}z`;
  };
  const past = (stem: string) => {
    const end = stem.slice(-1);
    if (has("pkfθʃsʧ", end)) return `${stem}t`;
    if (end === "d") return `${stem}${isBritish ? "ɪ" : "ᵻ"}d`;
    if (end !== "t") return `${stem}d`;
    if (isBritish) return `${stem}ɪd`;
    return has(TAPS, stem.slice(-2, -1))
      ? `${stem.slice(0, -1)}Tᵻd`
      : `${stem}ᵻd`;
  };
  const going = (stem: string) =>
    !isBritish && stem.endsWith("t") && has(TAPS, stem.slice(-2, -1))
      ? `${stem.slice(0, -1)}Tɪŋ`
      : `${stem}ɪŋ`;

  /** A known word with an ending on it: `[ending, what it leaves, its sound]`. */
  function withEnding(word: string): string | null {
    const endings: [RegExp, string[], (stem: string) => string][] = [
      [/'s$/, [""], plural],
      [/s'$/, [""], plural],
      // The longest that is a word: oranges have nothing to do with an orang.
      [/s$/, [""], plural],
      [/ies$/, ["y"], plural],
      [/es$/, [""], plural],
      [/ied$/, ["y"], past],
      [/ed$/, ["e", ""], past],
      [/ing$/, ["", "e"], going],
    ];
    for (const [ending, leaves, sound] of endings) {
      if (!ending.test(word)) continue;
      const cut = word.replace(ending, "");
      // hopp-ed, runn-ing
      const single = /([b-df-hj-np-tv-z])\1$/.test(cut) ? cut.slice(0, -1) : "";
      for (const stem of [...leaves.map((end) => cut + end), single]) {
        if (stem.length < 2) continue;
        const sounds = known(stem, "", "", false);
        if (sounds) return sound(sounds);
      }
    }
    return null;
  }

  async function soundsOf(
    word: string,
    before: string,
    after: string,
    { isFirst, isLast, isAmongLetters, next }: Place
  ): Promise<string> {
    const isLetter =
      LETTER.test(word) &&
      (!/^[AI]$/.test(word) ||
        isAmongLetters ||
        // "I is in the middle": nobody says that of themselves.
        (word === "I" && after === "is") ||
        /^(letter|letters|an)$/.test(before) ||
        (word === "A" && !isFirst));
    if (isLetter) return strong(word);
    // "Makes i say its name": nobody writes themselves that small.
    if (word === "i") return strong("I");
    // Two Es
    if (/^[B-HJ-Z]s$|^Es$/.test(word)) return plural(strong(word[0]));
    const beforeVowel = isLast ? null : has(VOWELS, next);
    switch (word.toLowerCase()) {
      case "a":
        return "ɐ";
      case "an":
        return "ɐn";
      case "i":
        return `${WEAK}I`;
      case "the":
        return beforeVowel ? "ði" : "ðə";
      case "to":
        return beforeVowel === null ? "tu" : beforeVowel ? "tʊ" : "tə";
      case "in":
        return isLast ? "ˈɪn" : "ɪn";
      case "am":
        return isLast ? "ˈæm" : "ɐm";
    }
    const own = OWN[word.toLowerCase()];
    if (own) return own[isBritish ? 1 : 0];
    let sounds = known(word, before, after, isLast);
    sounds ??= withEnding(word.toLowerCase());
    if (!sounds && /[a-z]-[a-z]/i.test(word)) {
      const parts = word.split("-");
      const each: string[] = [];
      for (const part of parts) {
        each.push(
          await soundsOf(part, "", "", {
            isFirst: false,
            isLast: false,
            isAmongLetters: false,
            next,
          })
        );
      }
      sounds = each.join(" ");
    }
    if (!sounds) {
      unsure.push(word);
      sounds = await guess(word);
    }
    return /^[A-Z]/.test(word) ? firm(sounds) : sounds;
  }

  /** A letter's name. */
  function strong(letter: string): string {
    const entry = letter === "A" ? "ˈA" : entryOf(letter);
    if (typeof entry !== "string") throw new Error(`No name for ${letter}`);
    return stressedWell(entry);
  }

  const said = aloud(sentence);
  const flat = said.flatMap(({ words, after }, at) =>
    words.map((word, i) => ({
      word,
      at,
      after: i === words.length - 1 ? after : "",
    }))
  );
  // From the last to the first: "the" and "to" go by the sound that follows.
  const heard: string[] = [];
  let next = "";
  for (let i = flat.length - 1; i >= 0; i -= 1) {
    const { word, after } = flat[i];
    // Across a comma they have nothing to do with each other.
    const before = flat[i - 1]?.after === "" ? flat[i - 1].word : "";
    const following = after === "" ? (flat[i + 1]?.word ?? "") : "";
    heard[i] = await soundsOf(
      word,
      before.toLowerCase(),
      following.toLowerCase(),
      {
        isFirst: i === 0,
        isLast: following === "",
        isAmongLetters: [flat[i - 1], flat[i + 1]].some(
          (near) => near && near.word !== "I" && LETTER.test(near.word)
        ),
        next,
      }
    );
    next = Array.from(heard[i]).find((sound) => !has(STRONG + WEAK, sound))!;
  }

  let sounds = "";
  const starts: number[] = [];
  let i = 0;
  for (const { words, before, after } of said) {
    if (sounds && !sounds.endsWith(" ")) sounds += " ";
    // A word that is being talked about, or one letter after another, gets a
    // little room, so that a child hears where it starts.
    const isLetters =
      LETTER.test(words[0]) && LETTER.test(flat[i - 1]?.word ?? "");
    const isNamed =
      /^(says?|word)$/i.test(flat[i - 1]?.word ?? "") &&
      flat[i]?.at !== undefined &&
      (/[.?,!]/.test(after) || flat[i + 1]?.word === "slowly") &&
      !/^(it|so|me|you|them|this|that|again)$/i.test(words[0]);
    // S, and H. Care, and, less put together. Or they are "as" and "unless".
    const isJoin = flat[i]?.word === "and";
    const isPutTogether = (at: number) =>
      flat[at]?.word === "put" && flat[at + 1]?.word === "together";
    const isParts = isJoin && isPutTogether(i + 2);
    const isAfterParts = flat[i - 1]?.word === "and" && isPutTogether(i + 1);
    const isPair =
      isJoin &&
      [i - 1, i + 1].every((near) => LETTER.test(flat[near]?.word ?? ""));
    if (
      (isLetters || isNamed || isPair || isParts || isAfterParts) &&
      !has(MARKS, sounds.trim().slice(-1))
    ) {
      sounds = `${sounds.trim()}, `;
    }
    sounds += before;
    starts.push(sounds.length);
    for (let left = words.length; left > 0; left -= 1) {
      sounds += `${isNamed || isParts ? stressedWell(heard[i]) : heard[i]} `;
      i += 1;
    }
    sounds = sounds.trimEnd() + after;
  }
  // A choice is seldom a whole sentence, and is said as one.
  if (!/[.!?…:][”]*$/.test(sounds)) sounds = `${sounds.replace(/[,;—]$/, "")}.`;
  return { sounds, starts, unsure };
}
