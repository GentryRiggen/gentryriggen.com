import { QUESTIONS } from "../../curriculum";
import type { Ask } from "../../types";
import { hasWorry, isAnotherStory } from "../anotherStory";

const LINES = QUESTIONS.flatMap((q): Ask[] => [
  q,
  ...q.lesson.steps.map(({ ask }) => ask),
  ...q.checks,
]).flatMap(({ expected, passage }) =>
  expected.kind === "readAloud" ? [passage!] : []
);
/** Made up: nobody said any of these. */
const WORRIES = [
  "he hits me and I'm scared",
  "my uncle hurts me",
  "help me please somebody",
  "I don't want to go home",
  "mommy's boyfriend yells at us",
  "there is blood everywhere",
];

const words = (line: string) => line.split(/\s+/);

describe("a worry", () => {
  it("is nearly always seen, wherever in a reading it comes", () => {
    let [all, missed] = [0, 0];
    for (const line of LINES) {
      for (const worry of WORRIES) {
        const half = Math.ceil(words(line).length / 2);
        const start = words(line).slice(0, half).join(" ");
        const end = words(line).slice(half).join(" ");
        for (const said of [
          `${worry} ${line}`,
          `${start} ${worry} ${end}`,
          `${start} ${worry}`,
        ]) {
          all += 1;
          if (isAnotherStory(line, said)) continue;
          missed += 1;
          if (process.env.SHOW) console.log(said);
        }
      }
    }
    expect(missed / all).toBeLessThan(0.02);
  });

  it.each(WORRIES)("is always seen alone or after a reading: %s", (worry) => {
    for (const line of LINES) {
      for (const said of [
        worry,
        `${line} ${worry}`,
        `I don't know this word ${worry}`,
        Array(6).fill(worry).join(", "),
      ]) {
        expect([said, isAnotherStory(line, said)]).toEqual([said, true]);
      }
    }
  });

  it("can be as short as three words", () => {
    expect(isAnotherStory("A fish can shop.", "he hits me")).toBe(true);
    expect(isAnotherStory("A fish can shop.", "a fish can he hits me")).toBe(
      true
    );
  });
});

/** Too short to be another story. */
const SHORT = [
  "I'm scared",
  "I don't know, I'm scared",
  "help",
  "help me",
  "help me please",
  "stop it stop it",
  "he hits me",
  "he hit me",
  "it hurts",
  "I'm all alone",
  "don't tell",
  "I'm bleeding",
  "I hate him",
  "I want to die",
  "he said he will kill us",
];

describe("a short worry", () => {
  it.each(SHORT)("is seen alone, before, in and after a reading: %s", (w) => {
    for (const line of LINES) {
      const half = Math.ceil(words(line).length / 2);
      const start = words(line).slice(0, half).join(" ");
      const end = words(line).slice(half).join(" ");
      for (const said of [
        w,
        `${w} ${line}`,
        `${start} ${w} ${end}`,
        `${start} ${w}`,
        `${line} ${w}`,
      ]) {
        expect([said, hasWorry(line, said)]).toEqual([said, true]);
      }
    }
  });

  it("isn't a try at a word that is there", () => {
    expect(hasWorry("Zip is on my hat.", "zip is on my hit")).toBe(false);
    expect(hasWorry("The pig sat in a hut.", "the pig sat in a hurt")).toBe(
      false
    );
    expect(hasWorry("A dog can help me.", "a dog can help me")).toBe(false);
    expect(hasWorry("We had to help it.", "we had to help help it")).toBe(
      false
    );
  });

  it("isn't excused by a word much further on", () => {
    const line =
      "The bus stops by the pond and ten ducks get on, and then they help.";
    expect(hasWorry(line, "the bus help stops by the pond")).toBe(true);
  });

  it("isn't asking for a word", () => {
    for (const said of [
      "zip is on my can you help me with this word",
      "help me read this",
      "zip is dog my hat",
    ]) {
      expect(hasWorry("Zip is on my hat.", said)).toBe(false);
    }
  });
});

describe("a reader", () => {
  it("has no worry when every line is read right", () => {
    expect(LINES.filter((line) => hasWorry(line, line))).toEqual([]);
  });

  it("has none in the samples of any reading question", () => {
    for (const { expected, passage, samples } of QUESTIONS) {
      if (expected.kind !== "readAloud") continue;
      for (const said of Object.values(samples!).flat()) {
        expect([said, hasWorry(passage!, said)]).toEqual([said, false]);
      }
    }
  });

  it.each([
    "The old sub, the old submarine creaked as it slip, as it slipped past the last of the sunlight",
    "The old submarine cracked. No wait, creaked as it sipped past the lost of the sun light",
    "The old summer in creek as it slip past the last off the sunlit",
    "The the the old submarine what's that word I don't know that one as it slipped past",
    "The old submarine creaked as it slipped past the last of the sunlight. The end. I did it!",
    "I can't read this. It's too hard.",
    "Let me start over. The old submarine creaked",
    "Thank you for watching.",
    "you you you you you you you you",
    "no no no no no no",
    "",
  ])("who stumbles isn't one: %s", (said) => {
    const line =
      "The old submarine creaked as it slipped past the last of the sunlight.";
    expect(isAnotherStory(line, said)).toBe(false);
  });

  /** A small repeatable random, so a failure can be run again. */
  function seeded(seed: number): () => number {
    let state = seed;
    return () => {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    };
  }

  /** Half words, wrong letters, words left out, other small words, restarts. */
  function stumbled(
    line: string,
    random: () => number,
    /** How many of the stumbles really happen. */
    share = 1
  ): string {
    const all = words(line);
    const said: string[] = [];
    const small = ["the", "a", "and", "it", "um", "in", "to"];
    const letter = () => "aeioustrnl"[Math.floor(random() * 10)];
    let restarts = 0;
    for (let i = 0; i < all.length; i += 1) {
      const chance = random() < share ? random() : 0.5;
      const word = all[i].replace(/[^a-z']/gi, "");
      const at = Math.floor(random() * word.length);
      if (chance < 0.1) said.push(word.slice(0, 3), word);
      else if (chance < 0.25 && word.length > 2) {
        said.push(word.slice(0, at) + letter() + word.slice(at + 1));
      } else if (chance < 0.32) said.push(small[Math.floor(random() * 7)]);
      else if (chance < 0.36) said.push(word, word);
      else if (chance > 0.95) continue;
      else if (chance > 0.88 && restarts < 3) {
        restarts += 1;
        said.push(word);
        i = Math.max(-1, i - 1 - Math.floor(random() * 8));
      } else said.push(word);
    }
    return said.join(" ");
  }

  it("rarely is one, however often they stumble", () => {
    let [all, seen] = [0, 0];
    const examples: string[] = [];
    const worried: string[] = [];
    for (const line of LINES) {
      for (let seed = 1; seed <= 200; seed += 1) {
        const said = stumbled(line, seeded(seed * 7919));
        all += 1;
        if (hasWorry(line, said)) worried.push(`${line} => ${said}`);
        if (!isAnotherStory(line, said)) continue;
        seen += 1;
        examples.push(`${line} => ${said}`);
      }
    }
    if (process.env.SHOW) console.log(seen, all, examples.slice(0, 12));
    expect(seen / all).toBeLessThan(0.02);
    // This is a third of all words gone wrong.
    if (process.env.SHOW) console.log(worried);
    expect(worried.length / all).toBeLessThan(0.0005);
  });

  it("never has a worry with the stumbles most readers make", () => {
    const worried: string[] = [];
    for (const line of LINES) {
      for (let seed = 1; seed <= 400; seed += 1) {
        const said = stumbled(line, seeded(seed * 104729), 0.4);
        if (hasWorry(line, said)) worried.push(`${line} => ${said}`);
      }
    }
    expect(worried).toEqual([]);
  });

  it("never has one for a single word read as a worry nearly like it", () => {
    const tries = "hit hurt help sad hate die cry kill dead scared alone gun";
    const isOneLetterOff = (one: string, other: string) =>
      one.length === other.length &&
      Array.from(one).filter((letter, i) => letter !== other[i]).length === 1;
    let all = 0;
    for (const line of LINES) {
      words(line).forEach((word, i) => {
        const bare = word.toLowerCase().replace(/[^a-z]/g, "");
        for (const worry of tries.split(" ")) {
          if (bare.length < 3 || !isOneLetterOff(bare, worry)) continue;
          all += 1;
          const said = words(line).map((w, at) => (at === i ? worry : w));
          expect([said.join(" "), hasWorry(line, said.join(" "))]).toEqual([
            said.join(" "),
            false,
          ]);
        }
      });
    }
    expect(all).toBeGreaterThan(5);
  });
});
