import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { homeLines } from "@/components/quiz/KidHome";
import { ALL_PHRASES } from "@/functions/quiz/src/leads";
import * as notes from "@/lib/quiz/client/notes";
import * as curriculum from "@/lib/quiz/curriculum";
import { GRADE_1_MUDDLES } from "@/lib/quiz/curriculum/more/grade-1";
import { GRADE_3_MUDDLES } from "@/lib/quiz/curriculum/more/grade-3";
import type { Ask, Question } from "@/lib/quiz/types";
import { clipKey, sentencesOf } from "@/lib/quiz/voice/sentences";

// Every fixed thing Dunno may say. A child's name is never among them.

export interface Line {
  key: string;
  text: string;
  /** To be read back by the child: slower. */
  isPassage: boolean;
  /** Read out in any round, so the page has it ready. */
  isOften: boolean;
  /** Where it was found, for whoever has to look for it. */
  from: string;
}

type Found = [text: string, isPassage?: boolean];

function ofAsk(ask: Ask): Found[] {
  const { say, passage, hearFirst, choices = [], quietChoices } = ask;
  const labels = quietChoices ? [] : choices.filter((one) => !one.picture);
  return [
    [say],
    ...(passage && hearFirst ? [[passage, true] as Found] : []),
    ...labels.map(({ label }): Found => [label]),
  ];
}

function ofQuestion(q: Question): Found[] {
  const { open, openAgain, steps } = q.lesson;
  return [
    ...[q, ...(q.prove ? [q.prove] : []), ...q.checks].flatMap(ofAsk),
    ...[q.otherWay, q.hint, q.answer, open, openAgain].map((text): Found => [
      text,
    ]),
    ...steps.flatMap(({ ask, hint, answer }): Found[] => [
      ...ofAsk(ask),
      [hint],
      [answer],
    ]),
  ];
}

/** Every text in lib/quiz/client/notes.ts, however it is kept there. */
function textsIn(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(textsIn);
}

/** What a screen says in passing: tell("…") and voice.say("…"). */
function inPassing(): string[] {
  const folder = join(process.cwd(), "components/quiz");
  return readdirSync(folder)
    .filter((name) => name.endsWith(".tsx"))
    .flatMap((name) => {
      const source = readFileSync(join(folder, name), "utf8");
      const calls = source.matchAll(
        /\b(?:tell|voice\.say)\(\s*("(?:[^"\\]|\\.)*")/g
      );
      return Array.from(calls, ([, text]) => JSON.parse(text) as string);
    });
}

/**
 * Every page of what a child has found out. Not `about`, which is only half a
 * sentence: whatever it is put into has to come from here, whole.
 */
const ofPages = () =>
  said(Object.values(curriculum.ALL_PAGES).map(({ page }) => page));

/** What Dunno got wrong himself, for a child to put right. */
const ofMuddles = () =>
  [...GRADE_1_MUDDLES, ...GRADE_3_MUDDLES].flatMap(
    ({ claim, then, oh, look }) => [...ofAsk(then), ...said([claim, oh, look])]
  );

/** What a grown-up may send with a tap. */
const FROM_THE_GROWN_UP = [
  "I heard you. Great explaining!",
  "I loved your thinking today.",
  "Let's do one together tomorrow.",
];

const said = (texts: readonly string[]) => texts.map((text): Found => [text]);

interface Source {
  from: string;
  found: () => Found[];
  isOften?: boolean;
}

/** Something new that Dunno says goes in here, and nowhere else. */
const SOURCES: Source[] = [
  {
    from: "notes.ts",
    found: () => {
      const { HELLO, NO_MIC, ...rest } = notes;
      // First, as it is the first thing said and the first to be loaded.
      const refused = `${NO_MIC.title}. ${NO_MIC.detail}`;
      return said([HELLO, ...textsIn(rest), refused]);
    },
    isOften: true,
  },
  { from: "leads.ts", found: () => said(ALL_PHRASES), isOften: true },
  { from: "KidHome.tsx", found: () => said(homeLines()) },
  { from: "components/quiz", found: () => said(inPassing()) },
  { from: "the grown-up", found: () => said(FROM_THE_GROWN_UP) },
  { from: "ALL_PAGES", found: ofPages },
  { from: "the muddles", found: ofMuddles },
  ...curriculum.QUESTIONS.map((q) => ({
    from: q.id,
    found: () => ofQuestion(q),
  })),
];

/** Every sentence there is to say, once. */
export function spokenLines(): Line[] {
  const lines = new Map<string, Line>();
  for (const { from, found, isOften = false } of SOURCES) {
    for (const [whole, isPassage = false] of found()) {
      for (const { text } of sentencesOf(whole)) {
        const key = clipKey(text);
        const known = lines.get(key);
        if (known && known.text !== text) {
          throw new Error(`One key for two: "${known.text}" and "${text}"`);
        }
        lines.set(key, {
          key,
          text,
          isPassage: isPassage || (known?.isPassage ?? false),
          isOften: isOften || (known?.isOften ?? false),
          from: known?.from ?? from,
        });
      }
    }
  }
  return Array.from(lines.values());
}
