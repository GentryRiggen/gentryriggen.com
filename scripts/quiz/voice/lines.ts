import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { recapAloud } from "@/components/quiz/EndScreen";
import { TIPS } from "@/components/quiz/games/ledges/Ledges";
import { homeLines, noteAloud } from "@/components/quiz/KidHome";
import { askAbout } from "@/functions/quiz/src/checkDunno";
import { ALL_PHRASES } from "@/functions/quiz/src/leads";
import * as notes from "@/lib/quiz/client/notes";
import { CHEERS } from "@/lib/quiz/client/parentToday";
import * as curriculum from "@/lib/quiz/curriculum";
import { LADDER, sumOf } from "@/lib/quiz/games/ledges/facts";
import { endingOf } from "@/lib/quiz/games/ledges/proud";
import type { Story } from "@/lib/quiz/games/ledges/run";
import { INK_NAMES } from "@/lib/quiz/inks";
import type { Ask, Question } from "@/lib/quiz/types";
import { clipKey, sentencesOf } from "@/lib/quiz/voice/sentences";
import { boatTexts } from "./boat";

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

/** What a child's screen says in passing: tell("…") and voice.say("…"). */
function inPassing(folder = "components/quiz"): string[] {
  return readdirSync(join(process.cwd(), folder), {
    withFileTypes: true,
  }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) {
      return /^(__tests__|parent)$/.test(entry.name) ? [] : inPassing(path);
    }
    if (!entry.name.endsWith(".tsx")) return [];
    const source = readFileSync(join(process.cwd(), path), "utf8");
    const calls = source.matchAll(
      /\b(?:tell|voice\.say)\(\s*("(?:[^"\\]|\\.)*")/g
    );
    return Array.from(calls, ([, text]) => JSON.parse(text) as string);
  });
}

/**
 * Every page of what a child has found out: said when they answer, and again
 * at the end of a round, with what they will come back to.
 */
const ofPages = () =>
  said([
    recapAloud({ known: [], later: [] }),
    ...Object.values(curriculum.ALL_PAGES).flatMap((page) => [
      page.page,
      recapAloud({ known: [page], later: [page] }),
    ]),
  ]);

/** What Dunno worked out himself, for a child to check, and what comes of it. */
const ofMuddles = () =>
  curriculum.MUDDLES.flatMap((muddle) => [
    ...ofAsk(askAbout(muddle, "claim")),
    ...ofAsk(askAbout(muddle, "then")),
    ...said([muddle.claim, muddle.oh, muddle.look]),
  ]);

const said = (texts: readonly string[]) => texts.map((text): Found => [text]);

/** Climbs that end higher than this are told by the iPad's voice. */
export const HIGHEST = 60;

/** The ledge game: what to do, and every way that a climb may end. */
function ofLedges(): Found[] {
  const nothing: Story = {
    everMissed: [],
    gotAfter: null,
    quickNow: null,
    knownNow: null,
    hardest: null,
    newRung: null,
  };
  const end = (top: number, line: number, story: Partial<Story> = {}) =>
    endingOf({ top, line, story: { ...nothing, ...story } }).aloud;
  // Either way round, and up to every ten.
  const chances = [0.1, 0.9].flatMap((first) =>
    Array.from({ length: 8 }, (_, i) => [first, (i + 0.5) / 8])
  );
  const sums = LADDER.flatMap(({ ids }) => ids).flatMap((id) =>
    chances.map((chance) => {
      let at = 0;
      return sumOf(id, () => chance[at++ % 2]);
    })
  );
  return said([
    ...Object.values(TIPS),
    end(0, 0),
    end(1, 0),
    ...Array.from({ length: HIGHEST }, (_, i) => end(i + 1, i)),
    ...LADDER.map((_, newRung) => end(1, 0, { newRung })),
    ...sums.flatMap((sum) => [
      end(1, 0, { gotAfter: sum }),
      end(1, 0, { quickNow: sum }),
      end(1, 0, { knownNow: sum }),
      end(1, 1, { hardest: sum }),
    ]),
  ]);
}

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
  { from: "the inks", found: () => said(Object.values(INK_NAMES)) },
  { from: "Ledges", found: ofLedges },
  { from: "the grown-up", found: () => said(CHEERS.map(noteAloud)) },
  { from: "ALL_PAGES", found: ofPages },
  { from: "the muddles", found: ofMuddles },
  { from: "My boat", found: () => said(boatTexts(HIGHEST)) },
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
