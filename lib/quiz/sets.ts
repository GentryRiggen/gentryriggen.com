import type { Doodle } from "./doodles";
import type { Expected, PlainQuestion } from "./types";

// Sets: what a grown-up wants a child to know, as questions of their own.
// Types, limits and what a line of text may be. No zod and no questions here,
// so a page may import it.

export const MAX_TOPIC = 400;
export const MAX_TITLE = 40;
/** In a family, drafts and all. */
export const MAX_SETS = 30;
export const MAX_SET_QUESTIONS = 15;
export const DRAFT_COUNTS = [5, 10] as const;
export type DraftCount = (typeof DRAFT_COUNTS)[number];
/** Every time Claude is asked to write something. For the whole family. */
export const DRAFTS_A_DAY = 20;
/**
 * How long the page waits for Claude to write or check. The function has given
 * up by then.
 */
export const SET_PATIENCE_MS = 110_000;

/** The most letters in each part of a question. */
export const LONGEST = {
  say: 200,
  otherWay: 200,
  hint: 200,
  answer: 240,
  page: 240,
  about: 210,
  accept: 240,
  mustInclude: 300,
  choice: 60,
} as const;
export const MAX_ACCEPT = 12;
export const MAX_MISTAKES = 8;
export const MAX_NUMBER = 999_999_999;
export const SET_CHOICES = 3;

/** Nothing in a set is read aloud by the child. */
export type SetExpected = Exclude<Expected, { kind: "readAloud" }>;

/** One of a set's questions, with what the curriculum has in pages.ts. */
export interface SetQuestion extends PlainQuestion {
  expected: SetExpected;
  /** "who kept the light burning" */
  about: string;
  /** The answer as a sentence of its own, said as the reason it is right. */
  page: string;
  doodle: Doodle;
}

/** The same while a grown-up is looking at it. */
export interface SetCard extends Omit<SetQuestion, "id"> {
  /** null: new, so it has no id yet. */
  id: string | null;
  /**
   * Why to look twice, after a second look by Claude without the answer. null:
   * nothing. Not there: nobody has looked.
   */
  doubt?: string | null;
}

export interface ParentSet {
  id: string;
  title: string;
  /** What they typed. "" when they wrote the questions themselves. */
  topic: string;
  /** The children it is for. */
  kidIds: string[];
  /** "draft": Claude wrote it, and no grown-up has given it to anybody. */
  status: "draft" | "given";
  /** Goes up every time it is saved. */
  version: number;
  createdAt: number;
  questions: SetCard[];
  /** The second look is over. */
  isChecked: boolean;
  /** Deleting it was cut short: ask again. */
  isDeleting: boolean;
  /**
   * Of one that is given, by child: how many are new to them, due, or given
   * again. Only when it is asked for by itself, and not from an older function.
   */
  left?: Record<string, number>;
}

/** What the page sends to have a set drafted. */
export interface DraftRequest {
  /** Made by the page, so that it can look for it if the answer gets lost. */
  id: string;
  topic: string;
  kidId: string;
  count: DraftCount;
}

/** Saving is approving: from then on the children in `kidIds` get it. */
export interface SetChange {
  /** The one they were looking at. 0: it is new. */
  version: number;
  title: string;
  topic: string;
  kidIds: string[];
  questions: Omit<SetCard, "doubt">[];
}

/** To have all of it again, for these children. */
export interface GiveAgain {
  kidIds: string[];
}

/** In Claude's words, kindly, why it won't write that. */
export interface Declined {
  declined: string;
}

/** For a child's first screen: a set to play. */
export interface SetInvite {
  id: string;
  title: string;
  /** How many are new to them, or due again. 0: they may play it all the same. */
  left: number;
}

const SET_QUESTION = /^set-([a-z0-9]{16,40})-\d{1,6}$/i;
/** null: not a question of a set. */
export const setIdOf = (questionId: string): string | null =>
  SET_QUESTION.exec(questionId)?.[1] ?? null;

export type LineProblem = "empty" | "long" | "link" | "picture" | "sign";

const LINK =
  /https?:|www\.|\S@\S|\b[\w-]+\.(com|org|net|edu|gov|io|co|uk|info|app|dev|tv|me)\b/i;
const PICTURE =
  /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3\ufe0f]/u;
/** What nobody types: line ends, and signs that can't be seen. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Co}\u2028\u2029<>]/u;

/**
 * What is wrong with a line that children are to hear. null: nothing. It is one
 * line, with nothing in it that an iPad can't say or that leads elsewhere.
 */
export function lineProblem(text: string, longest: number): LineProblem | null {
  if (text.trim() === "") return "empty";
  if (LINK.test(text)) return "link";
  if (PICTURE.test(text)) return "picture";
  if (HIDDEN.test(text) || text !== text.normalize()) return "sign";
  return text.length > longest ? "long" : null;
}

/** As it is typed: on one line, and with no spaces round it. */
export const oneLine = (text: string) =>
  text.normalize().replace(/\s+/g, " ").trim();

/** For a question they write themselves. It fits any. */
export const FIRST_HINT = "Have another think. What do you remember about it?";

/** What counts, when all there is to go by is the answer. */
export const countsAs = (answer: string): SetExpected => {
  const number = /^\d{1,9}\.?$/.test(answer) ? parseInt(answer, 10) : null;
  return number !== null
    ? { kind: "number", value: number }
    : {
        kind: "phrase",
        accept: [answer.replace(/[.!]$/, "")],
        mustInclude: `Means the same as: ${answer}`,
        commonMistakes: [],
      };
};

/** A question of their own: a question and an answer are enough. */
export const ownCard = (say: string, answer: string): SetCard => ({
  id: null,
  say,
  otherWay: say,
  hint: FIRST_HINT,
  answer,
  expected: countsAs(answer),
  about: `“${say}”`.slice(0, LONGEST.about),
  page: answer,
  doodle: "bang",
});
