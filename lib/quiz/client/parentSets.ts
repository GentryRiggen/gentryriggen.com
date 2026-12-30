import type { ParentKid, RoundItem, RoundSummary } from "../api";
import {
  countsAs,
  FIRST_HINT,
  lineProblem,
  LONGEST,
  MAX_ACCEPT,
  MAX_TITLE,
  oneLine,
  SET_CHOICES,
  type LineProblem,
  type ParentSet,
  type SetCard,
  type SetChange,
  type SetInvite,
} from "../sets";
import type { PlainQuestion, Question } from "../types";
import { finalResult } from "./parentReview";
import { SKILL_NAMES, type Decided } from "./parentWords";

// What the grown-up's page works out about sets, with nothing drawn.

/** From the curriculum, and not one a grown-up made. */
export const isOurs = (question: PlainQuestion): question is Question =>
  "lesson" in question;

/** What a round's question goes by: its set's title, or its skill's name. */
export const titleOf = ({ skill, set }: RoundItem): string | null =>
  set?.title ?? (skill && SKILL_NAMES[skill]?.name) ?? null;

export interface SetLately {
  id: string;
  title: string;
  /** Oldest first. */
  results: Decided[];
}

/** How each set has gone for one child, the one played last at the top. */
export function setHistory(
  rounds: readonly RoundSummary[],
  kidId: string
): SetLately[] {
  const sets = new Map<string, SetLately>();
  const theirs = rounds
    .filter((round) => round.kidId === kidId && !round.isDeleting)
    .sort((a, b) => a.createdAt - b.createdAt);
  for (const { set, ...item } of theirs.flatMap(({ items }) => items)) {
    const result = finalResult(item);
    if (!set || !result || result === "needs_parent") continue;
    const results = [...(sets.get(set.id)?.results ?? []), result];
    // At the end again, and by its newest name.
    sets.delete(set.id);
    sets.set(set.id, { ...set, results });
  }
  return Array.from(sets.values()).reverse();
}

// ---- Changing one ----

/** A card on the screen, with what only the screen knows. */
export interface EditCard extends SetCard {
  key: string;
  /** Left out, and still there to be put back. */
  isOut?: boolean;
}

/** What was changed and isn't saved, of one set. */
export interface SetEdit {
  /** As it was when they began. */
  base: ParentSet;
  title: string;
  kidIds: string[];
  cards: EditCard[];
}

let made = 0;
export function editCard(card: SetCard): EditCard {
  made += 1;
  return { ...card, key: `card-${made}` };
}

export const editOf = (base: ParentSet): SetEdit => ({
  base,
  title: base.title,
  kidIds: base.kidIds,
  cards: base.questions.map(editCard),
});

export const cardsIn = ({ cards }: SetEdit) =>
  cards.filter(({ isOut }) => !isOut);

export function changeOf(edit: SetEdit): SetChange {
  const { base, title, kidIds } = edit;
  return {
    version: base.version,
    title: oneLine(title),
    topic: base.topic,
    kidIds,
    questions: cardsIn(edit).map((card) => {
      const question: Partial<EditCard> = { ...card };
      delete question.key;
      delete question.isOut;
      delete question.doubt;
      return question as SetChange["questions"][number];
    }),
  };
}

/** Marked in a set they have: nobody is asked it until it is looked at. */
export const heldBack = ({ status, questions }: ParentSet) =>
  status === "given"
    ? questions.filter(({ doubt }) => typeof doubt === "string")
    : [];

/** Whether saving it would change anything. */
export function isChanged(edit: SetEdit): boolean {
  const held = new Set(heldBack(edit.base).map(({ id }) => id));
  const isLetGo = edit.cards.some(
    ({ id, doubt }) => held.has(id) && typeof doubt !== "string"
  );
  return (
    isLetGo ||
    JSON.stringify(changeOf(edit)) !==
      JSON.stringify(changeOf(editOf(edit.base)))
  );
}

/** The same whatever order its fields come in. */
const inOrder = (value: unknown): string =>
  JSON.stringify(value, (_, one: unknown) =>
    one && typeof one === "object" && !Array.isArray(one)
      ? Object.fromEntries(
          Object.entries(one).sort(([a], [b]) => (a < b ? -1 : 1))
        )
      : one
  );

/**
 * Whether what they sent got there after all: every word of it, and nobody
 * else's. Only the ids are the function's to give.
 */
export function isSaved(set: ParentSet, change: SetChange): boolean {
  const all = ({
    title,
    kidIds,
    questions,
  }: Pick<SetChange, "title" | "kidIds"> & { questions: SetCard[] }) =>
    inOrder([
      title,
      kidIds,
      questions.map((card) => ({ ...card, id: null, doubt: undefined })),
    ]);
  return set.version === change.version + 1 && all(set) === all(change);
}

/**
 * The function's marks, on the cards that still are what it looked at. It may
 * come back with a newer version, saved on another phone. What is on this
 * screen didn't begin from that one, so saving still says that it changed.
 */
export function withDoubts(edit: SetEdit, checked: ParentSet): SetEdit {
  if (checked.version !== edit.base.version) return edit;
  const looked = new Map(checked.questions.map((one) => [one.id, one]));
  const was = new Map(edit.base.questions.map((one) => [one.id, one]));
  return {
    ...edit,
    base: checked,
    cards: edit.cards.map((card) => {
      const now = looked.get(card.id);
      const isAsItWas =
        card.id !== null &&
        now !== undefined &&
        was.get(card.id)?.say === card.say &&
        was.get(card.id)?.answer === card.answer &&
        card.doubt === undefined;
      return isAsItWas ? { ...card, doubt: now.doubt } : card;
    }),
  };
}

/** Marked "Check this one", and nobody has said that it is fine. */
export const toCheck = (edit: SetEdit): EditCard[] =>
  cardsIn(edit).filter(({ doubt }) => typeof doubt === "string");

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Whether only a word or a comma was put right, so it asks the same still. */
export function isNearly(was: string, now: string): boolean {
  const [a, b] = [wordsOf(was), wordsOf(now)];
  const both = a.filter((word) => b.includes(word)).length;
  return both >= 0.75 * Math.max(a.length, b.length);
}

/** "24", or "24. Eight each.": the number that an answer starts with. */
const numberIn = (answer: string): number | null => {
  const found = /^(\d{1,9})(?![\d,]|\.\d)/.exec(answer);
  return found && Number(found[1]);
};

/**
 * A card with a new question or answer. What went with the old one goes too:
 * the other wording asked the old question, and the key was the old answer's.
 * With another answer it is another question, however alike the words are.
 */
export function rewritten(
  card: EditCard,
  change: { say?: string; answer?: string }
): EditCard {
  const next: EditCard = { ...card, ...change };
  const { say, answer } = next;
  const isTypo = answer === card.answer && isNearly(card.say, say);
  if (say !== card.say && (card.otherWay === card.say || !isTypo)) {
    next.otherWay = say;
    next.about = `“${say}”`.slice(0, LONGEST.about);
  }
  if (answer !== card.answer) {
    next.page = answer;
    const { expected } = card;
    if (expected.kind === "open" || expected.kind === "phrase") {
      next.expected = countsAs(answer);
    }
    // A choice has a field of its own for what is right, and so has a number
    // when the answer doesn't start with it.
    if (expected.kind === "number") {
      next.expected = {
        ...expected,
        value: numberIn(answer) ?? expected.value,
      };
    }
  }
  return next;
}

const listOf = (all: string[]) => {
  const text = all.join(" and ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * What came of the rest when they changed a question or its answer, in plain
 * words. `own`: what they have seen to themselves. null: there is nothing to
 * say.
 */
export function whatFollowed(
  card: EditCard,
  now: EditCard,
  own: Partial<EditCard>
): string | null {
  const isAsked = now.say !== card.say;
  if (!isAsked && now.answer === card.answer) return null;
  const isKept = <K extends "hint" | "otherWay" | "expected">(field: K) =>
    inOrder(now[field]) === inOrder(card[field]);
  const followed: string[] = [];
  const old: string[] = [];
  if (!own.hint && card.hint !== FIRST_HINT) old.push("the hint");
  if (!own.otherWay && isAsked) {
    (isKept("otherWay") ? old : followed).push("the other wording");
  }
  if (!own.expected) {
    if (!isKept("expected")) followed.push("what counts as right");
    else if (now.answer !== card.answer) old.push("what counts as right");
  }
  const said = [
    followed.length > 0 &&
      `${listOf(followed)} now ${followed.length > 1 ? "follow" : "follows"} what you wrote.`,
    old.length > 0 &&
      `${listOf(old)} ${old.length > 1 ? "haven’t" : "hasn’t"} changed: see if ${old.length > 1 ? "they still fit" : "it still fits"}.`,
  ].filter(Boolean);
  return said.length > 0 ? said.join(" ") : null;
}

const PROBLEM: Record<LineProblem, string> = {
  empty: "Write something here.",
  long: "That’s too long to listen to. Make it shorter.",
  link: "Take the web address out.",
  picture: "Take the emoji out: Dunno can’t say it.",
  sign: "There’s a sign in it that Dunno can’t say, like < or >.",
};

/** What is wrong with a line, for the grown-up. null: nothing. */
export const lineTrouble = (text: string, longest: number): string | null => {
  const problem = lineProblem(oneLine(text), longest);
  return problem && PROBLEM[problem];
};

export type CardField =
  "say" | "answer" | "hint" | "otherWay" | "mustInclude" | "accept" | "choices";

/** What stops a card from being kept, field by field. */
export function cardTroubles(
  card: SetCard
): Partial<Record<CardField, string>> {
  const { say, answer, hint, otherWay, expected, choices } = card;
  const found: [CardField, string | null][] = [
    ["say", lineTrouble(say, LONGEST.say)],
    ["answer", lineTrouble(answer, LONGEST.answer)],
    ["hint", lineTrouble(hint, LONGEST.hint)],
    ["otherWay", lineTrouble(otherWay, LONGEST.otherWay)],
  ];
  if (expected.kind === "phrase" || expected.kind === "open") {
    const { accept, mustInclude } = expected;
    found.push(
      ["mustInclude", lineTrouble(mustInclude, LONGEST.mustInclude)],
      [
        "accept",
        accept.length === 0
          ? "Give one right answer at least."
          : accept.length > MAX_ACCEPT
            ? `${MAX_ACCEPT} is as many as there can be.`
            : (accept
                .map((one) => lineTrouble(one, LONGEST.accept))
                .find(Boolean) ?? null),
      ]
    );
  }
  if (expected.kind === "tap") {
    const labels = (choices ?? []).map(({ label }) => label);
    const different = new Set(labels.map((label) => wordsOf(label).join(" ")));
    found.push([
      "choices",
      labels.map((one) => lineTrouble(one, LONGEST.choice)).find(Boolean) ??
        (different.size < SET_CHOICES
          ? "Make the three choices different."
          : null),
    ]);
  }
  return Object.fromEntries(found.filter(([, trouble]) => trouble));
}

/** The first thing in the way of giving it to anybody. null: nothing. */
export function setTrouble(edit: SetEdit): string | null {
  const title = lineTrouble(edit.title, MAX_TITLE);
  if (title) {
    return oneLine(edit.title) === ""
      ? "Give the set a name first."
      : `The name: ${title}`;
  }
  if (cardsIn(edit).length === 0) return "Add a question first.";
  if (edit.kidIds.length === 0) return "Choose who it is for first.";
  return null;
}

/** "Robin", "Robin and Sky", or "3 children" */
export function namesFor(
  kids: readonly Pick<ParentKid, "id" | "name">[],
  kidIds: readonly string[]
): string {
  const names = kids
    .filter(({ id }) => kidIds.includes(id))
    .map(({ name }) => name);
  if (names.length === 0) return "nobody";
  return names.length < 3 ? names.join(" and ") : `${names.length} children`;
}

// ---- Practice ----

/** A set's question, for the lists that have ours too. */
export type SetsQuestion = PlainQuestion & { setTitle: string; setId: string };
export type TryQuestion = Question | SetsQuestion;

export const questionsOf = (sets: readonly ParentSet[]): SetsQuestion[] =>
  sets.flatMap(({ id: setId, title: setTitle, questions }) =>
    questions.flatMap(({ id, ...question }) =>
      id === null ? [] : [{ ...question, id, setTitle, setId }]
    )
  );

const WHOLE = /^set-([a-z0-9]+)$/i;
/** The set that all of is to be tried. null: it is one question, or nothing. */
export const wholeSet = (tried: string | null): string | null =>
  WHOLE.exec(tried ?? "")?.[1] ?? null;
export const tryingAll = (setId: string) => `set-${setId}`;

/** What a child would find on their first screen, for practice. */
export const invitesFor = (
  sets: readonly ParentSet[],
  kidId: string
): SetInvite[] =>
  sets
    .filter(
      ({ status, isDeleting, kidIds }) =>
        status === "given" && !isDeleting && kidIds.includes(kidId)
    )
    .map((set) => ({
      id: set.id,
      title: set.title,
      left: set.questions.length - heldBack(set).length,
    }))
    .filter(({ left }) => left > 0);
