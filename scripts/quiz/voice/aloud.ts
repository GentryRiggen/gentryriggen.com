import { plain, wordsOf } from "@/lib/quiz/voice/sentences";

// From what is written to what is said: "3:45" is "three forty five" and
// "1/2" is "one half". Every written word keeps what is said for it, so that
// the page can light up the right one.

const ONES =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " "
  );
const TENS =
  "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const PARTS: Record<number, [one: string, more: string]> = {
  2: ["half", "halves"],
  3: ["third", "thirds"],
  4: ["fourth", "fourths"],
  5: ["fifth", "fifths"],
  6: ["sixth", "sixths"],
  7: ["seventh", "sevenths"],
  8: ["eighth", "eighths"],
  9: ["ninth", "ninths"],
  10: ["tenth", "tenths"],
  12: ["twelfth", "twelfths"],
};

export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) {
    const ones = n % 10;
    return TENS[Math.floor(n / 10)] + (ones ? ` ${ONES[ones]}` : "");
  }
  const [size, name] = n < 1_000 ? [100, "hundred"] : [1_000, "thousand"];
  if (n >= 1_000_000) throw new Error(`Too big to say: ${n}`);
  const rest = n % size;
  const most = numberWords(Math.floor(n / size));
  return `${most} ${name}${rest ? ` ${numberWords(rest)}` : ""}`;
}

const count = (n: number, one: string, more = `${one}s`) =>
  `${numberWords(n)} ${n === 1 ? one : more}`;

function timeWords(hour: number, minute: number): string {
  if (minute === 0) return `${numberWords(hour)} o'clock`;
  const minutes = numberWords(minute);
  return `${numberWords(hour)} ${minute < 10 ? `oh ${minutes}` : minutes}`;
}

function moneyWords(dollars: number, cents: number): string {
  if (cents === 0) return count(dollars, "dollar");
  if (dollars === 0) return count(cents, "cent");
  return `${count(dollars, "dollar")} and ${count(cents, "cent")}`;
}

const SIGNS: Record<string, string> = {
  "+": "plus",
  "-": "minus",
  "−": "minus",
  "–": "minus",
  "×": "times",
  x: "times",
  "*": "times",
  "÷": "divided by",
  "/": "divided by",
  "=": "equals",
  "<": "is less than",
  ">": "is greater than",
  "&": "and",
  "%": "percent",
};

const number = (digits: string) => Number(digits.replace(/,/g, ""));

/** "a.m." and "p.m.", with the last full stop taken off already. */
const NOON = /^[ap]\.m$/i;

/** What is said for one written word, its marks taken off. */
function spoken(word: string, before: string, after: string): string {
  let found: RegExpExecArray | null;
  const isNumber = (one: string) => /^[$\d_?]/.test(one);
  if (/^_+$/.test(word)) return "blank";
  if (word in SIGNS) {
    // "x" and "-" are signs only between numbers.
    if (/[^x–-]/.test(word) || (isNumber(before) && isNumber(after))) {
      return SIGNS[word];
    }
    return word;
  }
  if ((found = /^(\d{1,2}):(\d\d)$/.exec(word))) {
    return timeWords(Number(found[1]), Number(found[2]));
  }
  if ((found = /^\$([\d,]+)(?:\.(\d\d))?$/.exec(word))) {
    return moneyWords(number(found[1]), Number(found[2] ?? 0));
  }
  if ((found = /^(\d+)¢$/.exec(word))) return count(Number(found[1]), "cent");
  if ((found = /^(\d+)\/(\d+)$/.exec(word)) && PARTS[Number(found[2])]) {
    const [one, more] = PARTS[Number(found[2])];
    return count(Number(found[1]), one, more);
  }
  if ((found = /^(\d+)\.(\d+)$/.exec(word))) {
    const digits = Array.from(found[2], (d) => ONES[Number(d)]);
    return `${numberWords(Number(found[1]))} point ${digits.join(" ")}`;
  }
  if (/^(\d{1,3}(,\d{3})+|\d+)$/.test(word)) return numberWords(number(word));
  // 7-3, 6x4 and 2+2=4, written close together.
  if (/^\d[\d,]*([-−–+x×÷*=]\d[\d,]*)+$/.test(word)) {
    const parts = word.split(/([-−–+x×÷*=])/);
    return parts
      .map((part) => SIGNS[part] ?? numberWords(number(part)))
      .join(" ");
  }
  if (NOON.test(word)) return word.toUpperCase().replace(".", " ");
  // "It has two 9s."
  if ((found = /^(\d+)s$/.exec(word))) {
    const words = numberWords(Number(found[1]));
    if (words.endsWith("y")) return `${words.slice(0, -1)}ies`;
    return words + (words.endsWith("x") ? "es" : "s");
  }
  // 5th would be read wrong, so nobody gets to hear it.
  if (/\d/.test(word)) throw new Error(`How is "${word}" said?`);
  return word;
}

export interface Said {
  /** The words to say: none for a dash. */
  words: string[];
  /** The marks around them, as the voice knows them. */
  before: string;
  after: string;
}

const marks = (text: string, quote: string) =>
  text
    .replace(/["]/g, quote)
    .replace(/[()[\]]/g, "")
    .replace(/\.\.\./g, "…")
    .replace(/[^.,!?;:…“”—]/g, "");

/** One for each word of the sentence, as `wordsOf` counts them. */
export function aloud(sentence: string): Said[] {
  const written = wordsOf(plain(sentence)).map((word) => {
    if (/^["'(]*(\$?[\w¢%+*/=<>×÷−–-])/.test(word) === false) {
      return ["", "", marks(word, "”")];
    }
    const [, before, core, after] =
      /^(["'([]*)(.*?)([.,!?;:"'…)\]]*)$/.exec(word) ?? [];
    return [marks(before, "“"), core, marks(after, "”")];
  });
  return written.map(([before, core, after], i) => {
    if (!core) return { words: [], before: "", after: after || "—" };
    const said = spoken(
      core,
      written[i - 1]?.[1] ?? "",
      written[i + 1]?.[1] ?? ""
    );
    // A dash by itself is a pause.
    if (/^[–—-]+$/.test(said)) return { words: [], before: "", after: "—" };
    // The full stop of "8 a.m." ends no sentence, unless it is the last word.
    if (NOON.test(core)) {
      const rest = after.replace(".", "");
      const end = !rest && i === written.length - 1 ? "." : rest;
      return { words: said.split(" "), before, after: end };
    }
    return { words: said.split(" "), before, after };
  });
}
