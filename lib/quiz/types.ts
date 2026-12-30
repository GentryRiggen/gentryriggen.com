import { z } from "zod";
import { normalize } from "./judge/normalize";
import { canonical } from "./judge/numbers";
import { targetProblems } from "./judge/readAloud";
import { isSameValue, readSpokenValue } from "./judge/spokenValue";

export type Subject = "reading" | "math" | "world";

export type SkillId =
  | "word-reading"
  | "read-aloud"
  | "key-details"
  | "main-idea"
  | "vocabulary"
  | "inference"
  | "add-subtract"
  | "place-value"
  | "multiply-divide"
  | "word-problems"
  | "time-money"
  | "fractions"
  | "science"
  | "places-people";

/** Two per grade: 1 and 2 are grade 1, 3 and 4 grade 2, 5 and 6 grade 3. */
export type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** A child's level in each skill. null: skip this skill. */
export type Levels = Record<SkillId, Level | null>;

export type Expected =
  | { kind: "number"; value: number }
  | {
      kind: "phrase";
      accept: string[];
      /** A plain instruction for the judge. */
      mustInclude: string;
      commonMistakes: string[];
    }
  | {
      kind: "open";
      accept: string[];
      mustInclude: string;
      commonMistakes: string[];
    }
  /** The passage is the answer. `targets` are the words it practises. */
  | { kind: "readAloud"; targets?: string[] }
  /** The right choice's label. */
  | { kind: "tap"; answer: string };

export type Coin = "penny" | "nickel" | "dime" | "quarter";

export type Picture =
  | { kind: "numberLine"; from: number; to: number; marks: number[] }
  | { kind: "tenFrame"; filled: number }
  | { kind: "array"; rows: number; columns: number }
  | { kind: "fractionBar"; parts: number; shaded: number }
  | { kind: "clock"; hour: number; minute: number }
  | { kind: "coins"; coins: Coin[] };

export interface Choice {
  /** The word or number shown, or what the picture shows. */
  label: string;
  picture?: Picture;
}

export interface Ask {
  /** Read by the iPad's voice, like every other wording here. */
  say: string;
  /** Shown, and never read aloud unless `hearFirst`. */
  passage?: string;
  picture?: Picture;
  expected: Expected;
  /** Lesson only: the iPad reads the passage first. */
  hearFirst?: boolean;
  /**
   * When it is answered by tapping: 4 on the question, its prove and its
   * checks, so a guess seldom counts, and 3 or 4 on a lesson's steps. The
   * server mixes their order.
   */
  choices?: Choice[];
  /**
   * Reading them is the point, so they aren't read out. Then `say`, `otherWay`
   * and every hint are heard and never shown: a child who can see the word
   * asked for only has to match its letters.
   */
  quietChoices?: boolean;
}

export interface LessonStep {
  ask: Ask;
  hint: string;
  answer: string;
}

/**
 * A question with a hint and an answer, and no lesson, proof or checks. All
 * there is to a grown-up's own (lib/quiz/sets.ts).
 */
export interface PlainQuestion extends Ask {
  /** Never reused: what a child knows is remembered by it. */
  id: string;
  otherWay: string;
  hint: string;
  /** The answer explained in a sentence. */
  answer: string;
}

/**
 * A tapped question has `prove`, three checks and no samples, and all of its
 * asks are tapped. A spoken one has two checks, spoken too, and samples.
 */
export interface Question extends PlainQuestion {
  skill: SkillId;
  level: Level;
  lesson: {
    open: string;
    /** A different explanation, heard after missing the first check. */
    openAgain: string;
    steps: [LessonStep, LessonStep, LessonStep];
  };
  /** A different question on the same idea, after a right first tap. */
  prove?: Ask;
  checks: Ask[];
  /** For the judge, as a child would say them: 4 right and 3 wrong. */
  samples?: { right: string[]; wrong: string[] };
  /** The arithmetic behind a number answer: "7*6". */
  sum?: string;
}

export const hasLesson = (q: PlainQuestion): q is Question => "lesson" in q;

const text = z.string().trim().min(1);
const count = z.number().int().nonnegative();

export const subjectSchema: z.ZodType<Subject> = z.enum([
  "reading",
  "math",
  "world",
]);

export const skillIdSchema: z.ZodType<SkillId> = z.enum([
  "word-reading",
  "read-aloud",
  "key-details",
  "main-idea",
  "vocabulary",
  "inference",
  "add-subtract",
  "place-value",
  "multiply-divide",
  "word-problems",
  "time-money",
  "fractions",
  "science",
  "places-people",
]);

export const levelSchema: z.ZodType<Level> = z.literal([1, 2, 3, 4, 5, 6]);

const words = {
  accept: z.array(text).min(1),
  mustInclude: text,
  commonMistakes: z.array(text).min(1),
};

export const expectedSchema: z.ZodType<Expected> = z.discriminatedUnion(
  "kind",
  [
    z.strictObject({ kind: z.literal("number"), value: count }),
    z.strictObject({ kind: z.literal("phrase"), ...words }),
    z.strictObject({ kind: z.literal("open"), ...words }),
    z.strictObject({
      kind: z.literal("readAloud"),
      targets: z.array(text.regex(/^\S+$/, "one word each")).min(1).optional(),
    }),
    z.strictObject({ kind: z.literal("tap"), answer: text }),
  ]
);

export const pictureSchema: z.ZodType<Picture> = z.discriminatedUnion("kind", [
  z
    .strictObject({
      kind: z.literal("numberLine"),
      from: count,
      to: count,
      marks: z.array(count),
    })
    .refine(
      (p) => p.from < p.to && p.marks.every((m) => m >= p.from && m <= p.to),
      "marks must be on the line"
    ),
  z.strictObject({ kind: z.literal("tenFrame"), filled: count.max(10) }),
  z.strictObject({
    kind: z.literal("array"),
    rows: count.min(1).max(10),
    columns: count.min(1).max(10),
  }),
  z
    .strictObject({
      kind: z.literal("fractionBar"),
      parts: count.min(1).max(12),
      shaded: count,
    })
    .refine((p) => p.shaded <= p.parts, "more shaded than there are parts"),
  z.strictObject({
    kind: z.literal("clock"),
    hour: count.min(1).max(12),
    minute: count.max(59),
  }),
  z.strictObject({
    kind: z.literal("coins"),
    coins: z.array(z.enum(["penny", "nickel", "dime", "quarter"])).min(1),
  }),
]);

const choiceSchema: z.ZodType<Choice> = z.strictObject({
  label: text.max(100),
  picture: pictureSchema.optional(),
});

const askShape = {
  say: text.max(200),
  passage: text.optional(),
  picture: pictureSchema.optional(),
  expected: expectedSchema,
  hearFirst: z.boolean().optional(),
  choices: z.array(choiceSchema).min(3).max(4).optional(),
  quietChoices: z.boolean().optional(),
};

const isTapped = (ask: Ask) => ask.expected.kind === "tap";

const VALUE_KINDS = ["fraction", "time", "money"] as const;

/** "ship" and "Ship.", 3 and three, or 1/2 and "one half". */
function isSameLabel(a: string, b: string): boolean {
  if (canonical(a) === canonical(b)) return true;
  return VALUE_KINDS.some((kind) => {
    const [x, y] = [readSpokenValue(a, kind), readSpokenValue(b, kind)];
    return x !== null && y !== null && isSameValue(x, y);
  });
}

/** The same for two pictures a child couldn't tell apart by what is in them. */
function pictureKey(picture: Picture | undefined): string {
  if (!picture) return "";
  const parts = Object.entries(picture).map(([name, value]) => [
    name,
    Array.isArray(value) ? value.slice().sort() : value,
  ]);
  return JSON.stringify(parts.sort());
}

const hasPair = <T>(list: T[], isSame: (a: T, b: T) => boolean) =>
  list.some((a, i) => list.slice(i + 1).some((b) => isSame(a, b)));

/** Two asks a child would take for one. */
function isSameAsk(a: Ask, b: Ask): boolean {
  const asked = (ask: Ask) =>
    [
      normalize(ask.say),
      normalize(ask.passage ?? ""),
      pictureKey(ask.picture),
      // "Which is the most?" is a new question when the answer is new.
      ask.expected.kind === "tap" ? ask.expected.answer : "",
    ].join("|");
  return asked(a) === asked(b);
}

/** What is wrong with how an ask's parts go together. */
function askProblems(ask: Ask): string[] {
  const { choices = [], expected, passage } = ask;
  const problems: string[] = [];
  // Reading aloud, or hearing a passage first, needs a passage.
  if ((expected.kind === "readAloud" || ask.hearFirst) && !passage) {
    problems.push("needs a passage");
  }
  if (expected.kind === "readAloud") {
    problems.push(...targetProblems(passage ?? "", expected.targets ?? []));
  }
  if (isTapped(ask) !== (ask.choices !== undefined)) {
    problems.push("choices go with a tapped answer");
  }
  if (ask.quietChoices && !ask.choices) problems.push("no choices to be quiet");
  if (hasPair(choices, (a, b) => isSameLabel(a.label, b.label))) {
    problems.push("two choices are the same");
  }
  if (
    expected.kind === "tap" &&
    !choices.some(({ label }) => label === expected.answer)
  ) {
    problems.push("the answer is not a choice");
  }
  const drawn = choices.filter(({ picture }) => picture).length;
  if (drawn > 0 && drawn < choices.length) {
    problems.push("some choices have no picture");
  }
  const pictures = choices.flatMap(({ picture }) => picture ?? []);
  if (hasPair(pictures, (a, b) => pictureKey(a) === pictureKey(b))) {
    problems.push("two choices show the same picture");
  }
  return problems;
}

/** What is wrong with a question for its kind, tapped or spoken. */
function questionProblems(q: Question): string[] {
  const tapped = isTapped(q);
  const problems = askProblems(q);
  if (q.checks.length !== (tapped ? 3 : 2)) {
    problems.push("a tapped question has 3 checks, a spoken one 2");
  }
  if (tapped !== (q.prove !== undefined)) {
    problems.push("only a tapped question is proved");
  }
  if (tapped === (q.samples !== undefined)) {
    problems.push("only a spoken question has samples");
  }
  if (q.checks.some((ask) => isTapped(ask) !== tapped)) {
    problems.push("checks are answered the way the question is");
  }
  const others = [q.prove, ...q.lesson.steps.map((step) => step.ask)];
  if (tapped && others.some((ask) => ask && !isTapped(ask))) {
    problems.push("every ask of a tapped question is tapped");
  }
  // The asks that count, when they are right.
  const counted: Ask[] = [q, ...(q.prove ? [q.prove] : []), ...q.checks];
  if (counted.some(({ choices }) => choices && choices.length !== 4)) {
    problems.push("only a lesson's steps may have 3 choices");
  }
  if (hasPair(counted, isSameAsk)) {
    problems.push("the same thing is asked twice");
  }
  if (counted.some((ask) => ask.hearFirst !== undefined)) {
    problems.push("only a lesson's steps are heard first");
  }
  if (q.sum !== undefined && q.expected.kind !== "number") {
    problems.push("a sum is for a number answer");
  }
  return problems;
}

/** Turns a list of problems into zod's. */
const reports =
  <T>(problemsOf: (value: T) => string[]) =>
  (value: T, context: z.RefinementCtx) => {
    for (const message of problemsOf(value)) {
      context.addIssue({ code: "custom", message });
    }
  };

export const askSchema: z.ZodType<Ask> = z
  .strictObject(askShape)
  .superRefine(reports(askProblems));

export const lessonStepSchema: z.ZodType<LessonStep> = z.strictObject({
  ask: askSchema,
  hint: text.max(200),
  answer: text,
});

export const questionSchema: z.ZodType<Question> = z
  .strictObject({
    ...askShape,
    id: z.string().regex(/^[a-z]+(-[a-z]+)*-[1-6]-\d{3}$/),
    skill: skillIdSchema,
    level: levelSchema,
    otherWay: text.max(200),
    hint: text.max(200),
    answer: text,
    lesson: z.strictObject({
      open: text,
      openAgain: text,
      steps: z.tuple([lessonStepSchema, lessonStepSchema, lessonStepSchema]),
    }),
    prove: askSchema.optional(),
    checks: z.array(askSchema).min(2).max(3),
    samples: z
      .strictObject({
        right: z.array(text).length(4),
        wrong: z.array(text).length(3),
      })
      .optional(),
    // "24" alone would only repeat the answer, not work it out.
    sum: z
      .string()
      .regex(/[-+*/]/, "needs an operator")
      .optional(),
  })
  .superRefine(reports(questionProblems));
