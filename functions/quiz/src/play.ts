import type { AskView, Pinned, Recap, RoundView } from "@/lib/quiz/api";
import { COMEBACKS, comebackOf } from "@/lib/quiz/comeback";
import type { Muddle } from "@/lib/quiz/curriculum/muddles";
import { questionById } from "@/lib/quiz/curriculum";
import {
  advance,
  advancePlain,
  currentAsk,
  stepsLeft,
  withStep,
  type Answered,
  type Feedback,
  type Item,
  type Result,
} from "@/lib/quiz/round/machine";
import {
  hasLesson,
  type Ask,
  type Choice,
  type PlainQuestion,
} from "@/lib/quiz/types";
import {
  sha256,
  type Asked,
  type RoundDoc,
  type ShownChoice,
  type StoredItem,
} from "./db";
import {
  askAbout,
  checked,
  checkView,
  openMuddle,
  pickFinale,
} from "./checkDunno";
import { leadFor, thenAskedAgain } from "./leads";
import {
  answered,
  askOffer,
  openOffer,
  TRICKY_LEADS,
  withOffer,
  withoutOffer,
} from "./tricky";
import { leftBehind, questionOf } from "./questions";

// What happens to a round, with no database: the rules in lib/quiz decide each
// question, and this keeps them together.

const isOver = (item: StoredItem) =>
  item.stage.at === "done" || item.isUnasked === true;

const isUntouched = ({ stage, unclear, failures }: Item) =>
  stage.at === "ask" && stage.tries === 0 && unclear === 0 && failures === 0;

/** The place in `items` of the question being asked, or undefined at the end. */
export const currentPlace = (round: RoundDoc) =>
  round.playing.find((place) => !isOver(round.items[place]));

/** The stage of an answer to "Want a tricky one?". It is no question's. */
export const OFFER_STAGE = "offer";

export interface Current extends Asked {
  item: StoredItem;
  question: PlainQuestion;
  /** Dunno's own work is what is asked about, and not the question. */
  muddle?: Muddle;
  /** Whether they want a harder one is what is asked. */
  isOffer?: true;
}

/** ask, prove, lesson-1, check-0, recall. teach-0 and teach-1 are Dunno's own work. */
export const stageOf = ({ item, muddle, ask, isOffer }: Current): string =>
  isOffer
    ? OFFER_STAGE
    : muddle
      ? ask.choices
        ? "teach-0"
        : "teach-1"
      : stageName(item);

/** ask, prove, lesson-1, check-0, recall */
export function stageName({ stage }: Item): string {
  if (stage.at === "lesson") return `lesson-${stage.step}`;
  return stage.at === "check" ? `check-${stage.pass}` : stage.at;
}

/**
 * The choices in the order this child sees them. It comes from the round, the
 * question and the stage, so opening the page again doesn't move them.
 */
function shownChoices(
  roundId: string,
  item: Item,
  choices: readonly Choice[]
): ShownChoice[] {
  const seed = [roundId, item.questionId, stageName(item), item.isRedo];
  const rank = (place: number) => sha256([...seed, place].join("|"));
  return choices
    .map((choice, place) => ({ choice, rank: rank(place) }))
    .sort((a, b) => (a.rank < b.rank ? -1 : 1))
    .map(({ choice }, place) => ({ ...choice, id: String(place) }));
}

/** The step of its lesson it is at. null: at none. */
const stepOf = (q: PlainQuestion, { stage }: Item) =>
  stage.at === "lesson" && hasLesson(q) ? q.lesson.steps[stage.step] : null;

/** What there is to ask now. */
function asked(id: string, turn: number, q: PlainQuestion, item: Item): Asked {
  const { choices, ...rest } = currentAsk(q, item);
  const { stage } = item;
  const step = stepOf(q, item);
  return {
    turn,
    ask: {
      ...rest,
      ...(choices && { choices: shownChoices(id, item, choices) }),
    },
    // "Another way" is only offered on the question itself.
    otherWay:
      stage.at === "ask" ? (item.wording === 1 ? q.say : q.otherWay) : null,
    answer: step
      ? step.answer
      : stage.at === "ask" || stage.at === "recall"
        ? q.answer
        : null,
  };
}

/** Whether they want a harder one, once every question is over. */
function currentOffer(round: RoundDoc): Current | null {
  const item = openOffer(round);
  const question = item && questionOf(item);
  if (!item || !question) return null;
  const { choices, ...rest } = askOffer();
  const fresh: Asked = {
    turn: round.turn,
    ask: {
      ...rest,
      // Yes always comes before No.
      choices: choices!.map((choice, i) => ({ ...choice, id: String(i) })),
    },
    otherWay: null,
    answer: null,
  };
  const kept = round.asked?.turn === round.turn ? round.asked : fresh;
  return { item, question, isOffer: true, ...kept };
}

/** Dunno's own work, once every question is over. */
function currentMuddle(round: RoundDoc): Current | null {
  const muddle = openMuddle(round);
  const item = round.items.find(
    ({ questionId }) => questionId === muddle?.questionId
  );
  const question = questionById(muddle?.questionId ?? "");
  if (!muddle || !item || !question) return null;
  const { choices, ...rest } = askAbout(muddle, round.finale!.at);
  const fresh: Asked = {
    turn: round.turn,
    ask: {
      ...rest,
      // Yes always comes before No.
      ...(choices && {
        choices: choices.map((choice, i) => ({ ...choice, id: String(i) })),
      }),
    },
    otherWay: null,
    answer: muddle.look,
  };
  const kept = round.asked?.turn === round.turn ? round.asked : fresh;
  return { item, question, muddle, ...kept };
}

/** null when the round is over, or its question is no longer there to ask. */
export function current(id: string, round: RoundDoc): Current | null {
  const place = currentPlace(round);
  if (place === undefined) return currentOffer(round) ?? currentMuddle(round);
  const item = round.items[place];
  const question = questionOf(item);
  if (!question) return null;
  try {
    const fresh = asked(id, round.turn, question, item);
    // What was put to the child counts, whatever a deploy has changed since.
    const kept = round.asked?.turn === round.turn ? round.asked : fresh;
    return { item, question, ...kept };
  } catch {
    // The question was rewritten and has no such step any more.
    return null;
  }
}

/** The round with a copy of what it now asks. Every new turn needs one. */
export function served(id: string, round: RoundDoc): RoundDoc {
  const now = current(id, { ...round, asked: null });
  if (!now) return { ...round, asked: null };
  const { turn, ask, otherWay, answer } = now;
  return { ...round, asked: { turn, ask, otherWay, answer } };
}

/** Named one by one, so nothing new in a question can slip out to an iPad. */
function askView({ ask, otherWay }: Current): AskView {
  return {
    say: ask.say,
    ...(otherWay !== null && { otherWay }),
    ...(ask.passage !== undefined && { passage: ask.passage }),
    ...(ask.picture && { picture: ask.picture }),
    ...(ask.choices && {
      choices: ask.choices.map(({ id, label, picture }) =>
        picture ? { id, picture } : { id, label }
      ),
    }),
    ...(ask.quietChoices && { quietChoices: true }),
    isReadAloud: ask.expected.kind === "readAloud",
    isTap: ask.expected.kind === "tap",
  };
}

export const heardSay = ({ ask, otherWay }: Asked, wording: 0 | 1) =>
  (wording === 1 ? otherWay : null) ?? ask.say;

export const canType = ({ expected }: Ask) =>
  expected.kind !== "tap" && expected.kind !== "readAloud";

/** What became of a question, as the child sees it. */
function pinned(round: RoundDoc, item: StoredItem): Pinned {
  const { questionId, stage } = item;
  if (stage.at !== "done") return null;
  const decided: Result | undefined = round.changed[questionId];
  const result = (decided as Result | undefined) ?? stage.result;
  if (result === "needs_parent") return { is: "sent" };
  if (result === "not_yet") return { is: "later" };
  return { is: "known", doodle: leftBehind(item)?.doodle ?? "bang" };
}

function recapOf(round: RoundDoc): Recap {
  const recap: Recap = { known: [], later: [] };
  for (const place of round.playing) {
    const item = round.items[place];
    const page = leftBehind(item);
    const pin = pinned(round, item);
    if (!page || !pin) continue;
    const { doodle } = page;
    if (pin.is === "known") {
      const { back, isTricky } = item;
      recap.known.push({
        page: page.page,
        doodle,
        ...(back && { back }),
        ...(isTricky && { isTricky }),
      });
    }
    // A harder one that got away is nothing to come back to.
    if (pin.is === "later" && !item.isTricky)
      recap.later.push({ about: page.about, doodle });
  }
  return recap;
}

/** The grown-up's set it is of, if any. */
export const setOf = ({ items }: RoundDoc): string | undefined =>
  items.find(({ own }) => own)?.own?.set.id;

export function viewOf(id: string, round: RoundDoc): RoundView {
  const isPlaying = round.status === "open" || round.status === "redo";
  const now = isPlaying ? current(id, round) : null;
  const mayType = now !== null && canType(now.ask);
  return {
    id,
    status: round.status,
    total: round.playing.length + (now?.muddle || now?.isOffer ? 1 : 0),
    index: round.playing.filter((place) => isOver(round.items[place])).length,
    turn: round.turn,
    ask: now && askView(now),
    ...(round.feedback && { feedback: round.feedback }),
    ...(round.lead && { lead: round.lead }),
    ...(round.back && { back: round.back }),
    readPassageToThem: now?.ask.hearFirst === true,
    canType: mayType,
    offerTyping: mayType && (now.item.unclear >= 1 || now.item.failures >= 1),
    line: round.playing.map((place) => pinned(round, round.items[place])),
    ...(now?.item.stage.at === "lesson" && {
      step: (now.item.stage.step + 1) as 1 | 2 | 3,
    }),
    ...(now &&
      !now.muddle &&
      !now.isOffer && {
        part: {
          done: now.item.steps ?? 0,
          left: stepsLeft(now.item.stage),
        },
      }),
    ...(!isPlaying && { recap: recapOf(round) }),
    ...(setOf(round) && { setId: setOf(round) }),
    ...(now?.isOffer && { tricky: "offer" as const }),
    ...(now?.item.isTricky && !now.isOffer && { tricky: "on" as const }),
    ...((now?.muddle || !isPlaying) && checkView(round)),
  };
}

function withItem(round: RoundDoc, place: number, item: StoredItem): RoundDoc {
  return {
    ...round,
    items: round.items.map((old, i) => (i === place ? item : old)),
  };
}

/**
 * Ends a question the child can't finish. One they had begun is the parent's
 * to settle. One they never got to stays unasked, or goes back to how it was
 * before "Have another go", with what the parent had decided.
 */
function giveUp(
  round: RoundDoc,
  place: number,
  more: Partial<StoredItem> = {}
): RoundDoc {
  const item = round.items[place];
  const { questionId, before } = item;
  if (!isUntouched(item)) {
    const stage = { at: "done", result: "needs_parent" } as const;
    return withItem(round, place, { ...item, stage, ...more });
  }
  if (!before) {
    return withItem(round, place, { ...item, isUnasked: true, ...more });
  }
  const back = withItem(round, place, { ...before.item, ...more });
  if (!before.changedTo) return back;
  const changed = { ...round.changed, [questionId]: before.changedTo };
  return { ...back, changed };
}

/** Sends the round to the parent if every question of this go is over. */
function sendIfOver(round: RoundDoc, now: number): RoundDoc {
  return currentPlace(round) === undefined &&
    !openOffer(round) &&
    !openMuddle(round)
    ? { ...round, status: "waiting", sentAt: now }
    : round;
}

/**
 * Passes over questions that can't be asked any more. The turn goes up, so an
 * answer to what was on the screen is told to catch up. The same round comes
 * back when there is nothing to do.
 */
export function repaired(id: string, round: RoundDoc, now: number): RoundDoc {
  if (round.status !== "open" && round.status !== "redo") return round;
  let next = round;
  for (;;) {
    const place = currentPlace(next);
    if (place === undefined || current(id, next)) break;
    next = {
      ...giveUp(next, place, { isGone: true }),
      turn: next.turn + 1,
      // Whoever had the old turn is too late, and mustn't hold up the new one.
      pending: null,
    };
  }
  next = sendIfOver(next, now);
  return next === round ? round : served(id, next);
}

/** The day's answers are used up: the round goes to the parent as it is. */
export function endedEarly(round: RoundDoc, now: number): RoundDoc {
  let next = round;
  for (const place of round.playing) {
    const item = next.items[place];
    if (isOver(item)) continue;
    next = giveUp(next, place, isUntouched(item) ? {} : { isCutOff: true });
  }
  return {
    ...next,
    ...withoutOffer(round),
    status: "waiting",
    sentAt: now,
    turn: round.turn + 1,
    pending: null,
    asked: null,
    feedback: null,
    lead: null,
    back: null,
  };
}

/**
 * Why it is right, in a sentence, when the question itself was just answered.
 * Not after a check or a proof, whose answer is another one, and not after
 * reading aloud, where nobody asked anything.
 */
function reasonFor({ item, ask }: Current): string {
  if (item.stage.at !== "ask" || ask.expected.kind === "readAloud") return "";
  return leftBehind(item)?.page ?? "";
}

/** What the question itself says after this feedback. */
function textFor(feedback: Feedback, was: Current): string {
  const { question, item } = was;
  const step = stepOf(question, item);
  const lesson = hasLesson(question) ? question.lesson : null;
  switch (feedback) {
    case "yes":
      return reasonFor(was);
    case "hint":
      return step ? step.hint : question.hint;
    case "lesson":
      return lesson?.open ?? "";
    case "step_answer":
      return step ? step.answer : question.answer;
    case "explain_again":
      return lesson?.openAgain ?? "";
    case "answer":
      return question.answer;
    default:
      return "";
  }
}

/** With Dunno's own work to check, if the questions are over and he has some. */
function withFinale(id: string, round: RoundDoc): RoundDoc {
  if (currentPlace(round) !== undefined) return round;
  // One thing more at the end, and never two.
  const next = withOffer(round);
  if (next.tricky && next.tricky.at !== "left") return next;
  const finale = pickFinale(id, next);
  return finale ? { ...next, finale } : next;
}

/** The round after an answer to `was`, which is what it was asking. */
export function played(
  id: string,
  round: RoundDoc,
  was: Current,
  answer: {
    verdict: Answered;
    /** Which way of asking they heard last: 0 `say`, 1 `otherWay`. */
    wording: 0 | 1;
    isTyped: boolean;
  },
  now: number
): { round: RoundDoc; item: StoredItem } {
  if (was.isOffer) {
    const next = answered(round, was.item, answer.verdict);
    const moved = {
      ...next,
      feedback: null,
      back: null,
      turn: round.turn + 1,
      pending: null,
    };
    return { round: served(id, sendIfOver(moved, now)), item: was.item };
  }
  if (was.muddle && round.finale) {
    const { verdict } = answer;
    const next = checked(round.finale, was.muddle, verdict, round.turn);
    const moved = {
      ...round,
      ...next,
      back: null,
      turn: round.turn + 1,
      pending: null,
    };
    return { round: served(id, sendIfOver(moved, now)), item: was.item };
  }
  const place = currentPlace(round);
  if (place === undefined) throw new Error("That round is over");
  const { question, ask } = was;
  const { verdict, isTyped } = answer;
  const start: StoredItem = { ...was.item };
  // They heard it "another way", so that is the one it was asked in, and the
  // one a review doesn't use.
  if (answer.wording === 1 && start.stage.at === "ask") {
    start.wording = start.wording === 1 ? 0 : 1;
  }
  // No lesson at the very end: a hint, the answer, and that is that.
  const { item: after, feedback } =
    hasLesson(question) && !start.isTricky
      ? advance(start, ask, verdict, round.lessons)
      : advancePlain(start, ask, verdict);
  // Saying it after him would prove nothing, and a hard one may just be hard.
  if (start.isTricky && after.stage.at === "recall") {
    after.stage = { at: "done", result: "not_yet" };
  }
  const item = withStep(start.stage, after);
  // Only with a yes: after that there is something to be glad about.
  const back =
    item.stage.at === "done" && feedback === "yes"
      ? comebackOf(start.last, item.stage.result, now)
      : null;
  const isOverNow = item.stage.at === "done";
  const text = [
    textFor(feedback, was),
    back && COMEBACKS[back],
    start.isTricky &&
      isOverNow &&
      (feedback === "yes"
        ? TRICKY_LEADS.got
        : feedback === "answer" && TRICKY_LEADS.missed),
  ]
    .filter(Boolean)
    .join(" ");
  const isReading = ask.expected.kind === "readAloud";
  const next: RoundDoc = {
    ...withItem(round, place, {
      ...start,
      ...item,
      answer: question.answer,
      ...(back && { back }),
    }),
    back,
    turn: round.turn + 1,
    lessons: round.lessons + (feedback === "lesson" ? 1 : 0),
    pending: null,
    feedback,
    lead: leadFor(
      feedback,
      verdict,
      round.turn,
      item.stage.at === "recall" && feedback === "answer"
        ? thenAskedAgain(text, round.turn)
        : text,
      { isTyped, isReading }
    ),
  };
  const sent = served(id, sendIfOver(withFinale(id, next), now));
  return { round: repaired(id, sent, now), item: next.items[place] };
}
