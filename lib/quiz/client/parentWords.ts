import type { AnswerRecord, Concern, NoDraft, NoteKind } from "../api";
import type { Result } from "../round/machine";
import type { Level, Levels, SkillId, Subject } from "../types";
import { DRAFTS_A_DAY, MAX_SETS } from "../sets";
import type { ParentFailure } from "./parentApi";

// Everything the grown-up's pages call things, in plain words.

/** The same as the curriculum's, which no page may load. A test compares. */
export const SKILL_NAMES: Record<SkillId, { subject: Subject; name: string }> =
  {
    "word-reading": { subject: "reading", name: "Word reading" },
    "read-aloud": { subject: "reading", name: "Reading aloud" },
    "key-details": { subject: "reading", name: "Finding details" },
    "main-idea": { subject: "reading", name: "Main idea" },
    vocabulary: { subject: "reading", name: "Word meaning" },
    inference: { subject: "reading", name: "Working it out" },
    "add-subtract": { subject: "math", name: "Adding and subtracting" },
    "place-value": { subject: "math", name: "Place value" },
    "multiply-divide": { subject: "math", name: "Multiplying and dividing" },
    "word-problems": { subject: "math", name: "Story problems" },
    "time-money": { subject: "math", name: "Time and money" },
    fractions: { subject: "math", name: "Fractions" },
    science: { subject: "world", name: "Science" },
    "places-people": { subject: "world", name: "Places and people" },
  };

export const SKILL_IDS = Object.keys(SKILL_NAMES) as SkillId[];

export const SUBJECTS: Record<Subject, string> = {
  reading: "Reading",
  math: "Math",
  world: "The world",
};

export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5, 6];

/** Two levels are a grade. */
export const gradeOf = (level: Level): number => Math.ceil(level / 2);

export const levelWords = (level: Level): string =>
  `Grade ${gradeOf(level)}${level % 2 === 0 ? ", harder" : ""}`;

/** The grades a subject's skills are at, low to high. null: none is asked. */
function gradesIn(levels: Levels, subject: Subject): [number, number] | null {
  const grades = SKILL_IDS.flatMap((skill) => {
    const level = levels[skill];
    return SKILL_NAMES[skill].subject !== subject || level === null
      ? []
      : [gradeOf(level)];
  });
  return grades.length === 0
    ? null
    : [Math.min(...grades), Math.max(...grades)];
}

/** "Grade 1", "Grades 1 to 2", or "Nothing asked" */
export function subjectWords(levels: Levels, subject: Subject): string {
  const grades = gradesIn(levels, subject);
  if (!grades) return "Nothing asked";
  const [low, high] = grades;
  return low === high ? `Grade ${low}` : `Grades ${low} to ${high}`;
}

/** "Reading: grades 1 to 2 · Math: grade 3", or "Grade 1 in everything" */
export function levelLine(levels: Levels): string {
  const asked = (Object.keys(SUBJECTS) as Subject[]).flatMap((subject) => {
    const grades = gradesIn(levels, subject);
    if (!grades) return [];
    const [low, high] = grades;
    const grade = low === high ? `grade ${low}` : `grades ${low} to ${high}`;
    return [{ subject, grade, isOne: low === high }];
  });
  if (asked.length === 0) return "Nothing to ask yet";
  const isSame = asked.every(
    ({ grade, isOne }) => isOne && grade === asked[0].grade
  );
  if (isSame && !Object.values(levels).includes(null)) {
    return `G${asked[0].grade.slice(1)} in everything`;
  }
  return asked
    .map(({ subject, grade }) => `${SUBJECTS[subject]}: ${grade}`)
    .join(" · ");
}

export type Decided = Exclude<Result, "needs_parent">;

export const DECIDED: readonly Decided[] = ["knew", "learned", "not_yet"];

export const RESULT_WORDS: Record<Result, string> = {
  knew: "Knew it",
  learned: "Learned it",
  not_yet: "Not yet",
  needs_parent: "For you to decide",
};

export const RESULT_MEANS: Record<Decided, string> = {
  knew: "Right by themselves. It comes back in three weeks.",
  learned: "Right after some help. It comes back in two days.",
  not_yet: "Not there yet. It comes back the next day.",
};

/** The short of a try, for a list: what they said, typed or tapped. */
export function saidWords(answer: AnswerRecord): string {
  const { answeredBy, words, tapped, verdict } = answer;
  if (answeredBy === "dont_know") return "Pressed “I don’t know”";
  if (answeredBy === "no_mic") return "Skipped: it couldn’t hear them";
  if (answeredBy === "tapped" && tapped !== null) return `Tapped ${tapped}`;
  if (words !== null && words.trim() !== "") return `“${words.trim()}”`;
  return verdict === "failed" ? "Not checked yet" : "Nothing was heard";
}

export const HEARD_WORDS: Record<AnswerRecord["verdict"], string> = {
  right: "Right",
  close: "Nearly",
  wrong: "Not right",
  unclear: "Couldn’t be made out",
  dont_know: "Didn’t know",
  failed: "Not checked",
  no_mic: "Skipped",
};

export const CONCERN_WORDS: Record<Concern, { title: string; text: string }> = {
  grown_up: {
    title: "You may want to talk about this",
    text: "Claude thought a grown-up should see what was said here.",
  },
  not_judged: {
    title: "Nobody has checked this one",
    text: "The checking wasn’t working when it came in, so you’re the first to see it.",
  },
  not_the_passage: {
    title: "This isn’t what they were reading",
    text: "It may be a misreading, or they may have been telling you something.",
  },
  sounds_upset: {
    title: "Somebody may have been upset",
    text: "It sounded like crying or shouting. Please listen to it, if you can.",
  },
};

export const NOTE_KIND_WORDS: Record<NoteKind, string> = {
  question: "This question",
  hearing: "Hearing me",
  judging: "Right or wrong",
  screen: "The screen",
  idea: "An idea",
};

/** For an answer that is only hard to hear. */
export const LISTEN_WORDS = {
  title: "Please listen to this one",
  text: "The app couldn’t be sure what was said.",
};

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export function thinkingWords(answer: AnswerRecord): string | null {
  const { thinkMs, shown } = answer;
  if (thinkMs === null) return null;
  const seconds = Math.round(thinkMs / 1000);
  const time =
    seconds < 1
      ? "under 1\u00a0s"
      : seconds < 60
        ? `${seconds}\u00a0s`
        : `${Math.floor(seconds / 60)}\u00a0min ${seconds % 60}\u00a0s`;
  const isReading = shown.passage !== undefined && !shown.wasPassageRead;
  return `${time}${isReading ? " to read and think" : " to think"}`;
}

export function clipWords(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export const clockWords = (at: number) =>
  new Date(at).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

/** "today at 5:40 PM", "yesterday at …", "Dec 3 at …" */
export function whenWords(at: number, now: number): string {
  const day = (time: number) => new Date(time).setHours(0, 0, 0, 0);
  const days = Math.round((day(now) - day(at)) / 86_400_000);
  const date =
    days === 0
      ? "today"
      : days === 1
        ? "yesterday"
        : new Date(at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            ...(new Date(at).getFullYear() !== new Date(now).getFullYear() && {
              year: "numeric",
            }),
          });
  return `${date} at ${clockWords(at)}`;
}

export const NOTE_TOO = " Dunno will read them your note.";

export const approvedWords = (name: string, hasNote: boolean) =>
  `${name}'s round is approved.${hasNote ? NOTE_TOO : ""}`;

/** Why there is nothing from Claude, and what to do about it. */
const NO_DRAFT: Record<NoDraft, [what: string, todo: string]> = {
  late: [
    "Claude took too long, so Dunno stopped waiting.",
    "Try again. Five questions are quicker than ten.",
  ],
  down: [
    "Claude can't be reached, or has too much to do right now.",
    "Try again in a few minutes.",
  ],
  no_key: [
    "Claude won't let Dunno in: Dunno's key from OpenRouter is missing or doesn't work.",
    "Trying again won't help until it has a new one. You can write your own meanwhile.",
  ],
  no_credit: [
    "The money for Claude has run out, or Dunno's key has reached its limit.",
    "Add credit or raise the limit at openrouter.ai, then try again. You can write your own meanwhile.",
  ],
  unusable: [
    "Claude answered, but with nothing that Dunno can ask.",
    "Try again, or say a little more about what they should learn.",
  ],
  refused: [
    "Claude won't write about that.",
    "Say it another way, or write your own.",
  ],
  setup: [
    "Dunno and Claude don't understand each other just now. Something in Dunno has to be fixed.",
    "Trying again won't help. You can write your own meanwhile.",
  ],
};

/** The same about the second look, where they have the questions already. */
export function checkFailedWords(failure: ParentFailure): string {
  const { why, reason } = failure;
  if (why === "enough_for_today") {
    return "Claude has checked as many sets as it may in one day. There's more tomorrow.";
  }
  if (why === "not_found") return "That set isn't there any more.";
  if (why === "busy") return NO_DRAFT.late[0];
  return reason ? NO_DRAFT[reason][0] : failureWords(failure);
}

/** What to say when something didn't work. */
export function failureWords({ why, reason }: ParentFailure): string {
  switch (why) {
    case "offline":
      return "No answer. Check your internet, then try again.";
    case "busy":
      return "Dunno is busy. Try again in a moment.";
    case "no_round":
      return "That round isn't there any more.";
    case "no_kid":
      return "That child isn't there any more.";
    case "sign_in":
    case "sign_in_again":
      return "Please sign in again.";
    case "too_many_sets":
      return `You have ${MAX_SETS} sets, and that's as many as Dunno keeps. Delete one first.`;
    case "set_changed":
      return "This set was changed somewhere else meanwhile.";
    case "no_draft":
      return reason
        ? NO_DRAFT[reason].join(" ")
        : "Claude couldn't do that just now. Try again in a minute.";
    case "enough_for_today":
      return `Claude has written ${DRAFTS_A_DAY} times today, and that's all for one day. There's more tomorrow, and you can always write your own.`;
    case "not_allowed":
      return "Dunno won't open here.";
    default:
      return "Something went wrong on Dunno's side. Try again.";
  }
}
