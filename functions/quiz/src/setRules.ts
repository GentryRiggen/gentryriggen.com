import { z } from "zod";
import { DOODLES } from "@/lib/quiz/doodles";
import { normalize } from "@/lib/quiz/judge/normalize";
import { HIDDEN_NAME } from "@/lib/quiz/judge/prompt";
import {
  lineProblem,
  LONGEST,
  MAX_ACCEPT,
  MAX_MISTAKES,
  MAX_NUMBER,
  SET_CHOICES,
  type SetCard,
  type SetExpected,
} from "@/lib/quiz/sets";
import type { RawQuestion } from "./setPrompts";

// What a set's question has to be, whoever wrote it. A child hears all of it.

/** One line of plain text. It is trimmed, and nothing else is put right. */
export const line = (longest: number) =>
  z
    .string()
    .max(2_000)
    .transform((text) => text.toWellFormed().trim())
    .refine((text) => lineProblem(text, longest) === null);

const words = {
  accept: z.array(line(LONGEST.accept)).min(1).max(MAX_ACCEPT),
  mustInclude: line(LONGEST.mustInclude),
  commonMistakes: z.array(line(LONGEST.accept)).max(MAX_MISTAKES),
};

const expected: z.ZodType<SetExpected> = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("number"),
    value: z.number().int().min(0).max(MAX_NUMBER),
  }),
  z.strictObject({ kind: z.literal("phrase"), ...words }),
  z.strictObject({ kind: z.literal("open"), ...words }),
  z.strictObject({ kind: z.literal("tap"), answer: line(LONGEST.choice) }),
]);

export const setQuestionSchema = z
  .strictObject({
    id: z.string().max(60).nullable(),
    say: line(LONGEST.say),
    otherWay: line(LONGEST.otherWay),
    hint: line(LONGEST.hint),
    answer: line(LONGEST.answer),
    about: line(LONGEST.about),
    page: line(LONGEST.page),
    doodle: z.enum(DOODLES),
    expected,
    choices: z
      .array(z.strictObject({ label: line(LONGEST.choice) }))
      .length(SET_CHOICES)
      .optional(),
  })
  .refine(({ expected, choices }) => {
    if (expected.kind !== "tap") return choices === undefined;
    const labels = (choices ?? []).map(({ label }) => label);
    return (
      labels.includes(expected.answer) &&
      new Set(labels.map((label) => normalize(label))).size === SET_CHOICES
    );
  });

const keyOf = (raw: RawQuestion): unknown => {
  const { kind, accept, mustInclude, commonMistakes, number } = raw;
  if (kind === "number") return { kind, value: number };
  if (kind === "tap") return { kind, answer: raw.rightChoice };
  return { kind, accept, mustInclude, commonMistakes };
};

/** Told to stay under 25. A few more are no harm, and a story is. */
const MOST_WORDS = 32;

/**
 * The questions of a draft that are as they should be. One that isn't is left
 * out whole: nothing Claude wrote is ever put right by guessing.
 */
export function readDraft(
  raw: readonly RawQuestion[],
  most: number,
  asked: readonly string[] = [],
  /** Hears why, as a field's name. For the log, so never what is in it. */
  onDropped: (why: string) => void = () => undefined
): SetCard[] {
  const known = new Set(asked.map(normalize));
  const cards: SetCard[] = [];
  for (const one of raw) {
    const { say, otherWay, hint, answer, about, page, doodle } = one;
    const { data: card, error } = setQuestionSchema.safeParse({
      id: null,
      ...{ say, otherWay, hint, answer, about, page, doodle },
      expected: keyOf(one),
      ...(one.kind === "tap" && {
        choices: one.choices.map((label) => ({ label })),
      }),
    });
    if (!card) {
      onDropped(error.issues[0].path.join(".") || "tap");
      continue;
    }
    const why = JSON.stringify(card).includes(HIDDEN_NAME)
      ? "name"
      : card.say.split(" ").length > MOST_WORDS
        ? "long"
        : known.has(normalize(card.say))
          ? "twice"
          : null;
    if (why) {
      onDropped(why);
      continue;
    }
    known.add(normalize(card.say));
    cards.push(card);
    if (cards.length === most) break;
  }
  return cards;
}

/**
 * Whether what a child knows of the one still holds for the other: the same
 * thing asked, with the same answer. New help with it changes nothing.
 */
export function isSameQuestion(a: SetCard, b: SetCard): boolean {
  const meaning = ({ say, answer, expected, choices }: SetCard) =>
    JSON.stringify([
      normalize(say),
      normalize(answer),
      expected.kind === "number"
        ? expected.value
        : expected.kind === "tap"
          ? [expected.answer, choices?.map(({ label }) => label).sort()]
          : [normalize(expected.mustInclude), expected.accept.map(normalize)],
    ]);
  return meaning(a) === meaning(b);
}
