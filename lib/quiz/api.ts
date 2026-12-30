import type { Comeback } from "./comeback";
import type { Doodle } from "./doodles";
import type { Verdict } from "./judge/codeJudge";
import type { LevelMove } from "./levels/view";
import type { Feedback, Item, Result } from "./round/machine";
import type { SetInvite } from "./sets";
import type { Ask, Choice, Expected, Levels, Picture, SkillId } from "./types";

// What the function and the two pages say to each other: types and a few
// limits, so a page may import it.

/** The longest recording, and the most one may weigh. */
export const MAX_CLIP_MS = 60_000;
export const MAX_CLIP_BYTES = 3_000_000;
export const CLIP_SAMPLE_RATE = 16_000;
export const MAX_TYPED = 500;
/** The longest note a grown-up may have Dunno read out. */
export const MAX_CHEER = 140;
/** How many skills a child may be working on at once. */
export const MAX_FOCUS = 3;
/**
 * How long the children's page waits for an answer, sending it included:
 * hearing and judging may take 50 s, and a retry may wait for the first.
 */
export const PATIENCE_MS = 90_000;

/** Each is an ink that Dunno can live in: lib/quiz/inks.ts. */
export const KID_COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "midnight",
  "purple",
  "pink",
] as const;
export type KidColor = (typeof KID_COLORS)[number];

export type RoundStatus = "open" | "waiting" | "redo" | "approved";

/** A choice as the iPad gets it. A picture comes without what it shows. */
export type ChoiceView =
  { id: string; label: string } | { id: string; picture: Picture };

export interface AskView {
  say: string;
  /** The same question in other words, for "Another way". */
  otherWay?: string;
  passage?: string;
  picture?: Picture;
  choices?: ChoiceView[];
  quietChoices?: boolean;
  isReadAloud: boolean;
  isTap: boolean;
}

/**
 * A question of this go on the line across the top: what it drew once it is
 * known, "later" when it comes back another day, "sent" when the grown-up has
 * to hear it, null when it is still to come.
 */
export type Pinned =
  { is: "known"; doodle: Doodle } | { is: "later" } | { is: "sent" } | null;

/** What a finished round comes to, in words a child may keep. */
export interface Recap {
  /** Known or worked out: what Dunno writes in his notebook. */
  known: {
    page: string;
    doodle: Doodle;
    /** It went less well the last time. Not there from an older function. */
    back?: Comeback;
    /** The harder one that they wanted. Nor is this. */
    isTricky?: boolean;
  }[];
  /** "why the dog barked" */
  later: { about: string; doodle: Doodle }[];
}

/** All an iPad ever gets about a round. */
export interface Part {
  /** Steps of it behind them. It never goes down. */
  done: number;
  /** Steps still to come, with this one, if nothing more goes wrong. */
  left: number;
}

export interface RoundView {
  id: string;
  status: RoundStatus;
  /** The questions of this go: five, or the ones picked to have again. */
  total: number;
  index: number;
  /** Goes up with every answer, and is sent back with it. */
  turn: number;
  /** null once the round is sent. */
  ask: AskView | null;
  feedback?: Feedback;
  /** Said after the feedback's sound, before the ask. */
  lead?: string;
  /**
   * It went less well the last time they were asked. What is said about that is
   * the end of `lead`. Not there from an older function.
   */
  back?: Comeback;
  readPassageToThem: boolean;
  /** Typing is accepted: always, but for a tap or reading aloud. */
  canType: boolean;
  /** Time to show the typing box without being asked. */
  offerTyping: boolean;
  /** One for each of `total`. Not there from an older function. */
  line?: Pinned[];
  /** The step of a lesson being asked, of three. */
  step?: 1 | 2 | 3;
  /**
   * How far through this question they are. Not there from an older function,
   * nor for Dunno's own work.
   */
  part?: Part;
  /** Once the round is sent. Not there from an older function. */
  recap?: Recap;
  /** The grown-up's set it is of. Not there for one of ours. */
  setId?: string;
  /**
   * offer: they are asked whether they want a harder one, which is no question.
   * on: this is it. Not there from an older function.
   */
  tricky?: "offer" | "on";
  /**
   * Dunno's own work is what is asked about: "Am I right?" and after. Still
   * there when they have just been through it, with the end of the story.
   */
  check?: Check;
}

export interface Check {
  /** What he thinks and how he got there. */
  claim: string;
  /** What he says first: that it is his turn, or about their last answer. */
  says?: string;
  /** Once it is over: the right sentence, and whether his was right too. */
  end?: { look: string; wasRight: boolean };
}

/** What GET /kids/:id/round answers. */
export interface CurrentRound {
  round: RoundView | null;
  /**
   * What the grown-up wrote last, to be read out. It is there until a new round
   * is started. Not there from an older function.
   */
  cheer?: { text: string } | null;
  /**
   * What a grown-up has made for them. POST the same address with
   * `{ set: id }` for a round of one. Not there from an older function.
   */
  sets?: SetInvite[];
}

/** The body of POST /kids/:id/round. None is an ordinary round. */
export interface StartBody {
  set?: string;
}

/**
 * How checking Dunno's work went. explained: said what went wrong. spotted:
 * knew whether he was right. missed: didn't, which counts against nobody.
 */
export type CheckResult = "explained" | "spotted" | "missed";

/** One of these, or a WAV, is the body of an answer. */
export type AnswerBody =
  { typed: string } | { tapped: string } | { dontKnow: true } | { noMic: true };

export interface Kid {
  id: string;
  name: string;
  color: KidColor;
}

export type ApiErrorCode =
  | "bad_request"
  | "bad_audio"
  | "too_big"
  | "too_long"
  | "wrong_kind"
  | "sign_in"
  | "sign_in_again"
  | "not_allowed"
  | "not_found"
  | "no_kid"
  | "no_round"
  | "waiting"
  | "enough_for_today"
  | "no_questions"
  | "turn_taken"
  | "wrong_code"
  | "too_many_tries"
  | "unsettled"
  | "not_waiting"
  | "round_changed"
  | "gone"
  | "too_many_sets"
  | "set_changed"
  | "level_changed"
  | "no_draft"
  | "busy"
  | "broken";

/**
 * What came between Claude and a grown-up's set. down: can't be reached, or has
 * too much to do. unusable: it wrote something that can't be asked. setup: the
 * two don't understand each other, and trying again won't help.
 */
export type NoDraft =
  "late" | "down" | "no_key" | "no_credit" | "unusable" | "refused" | "setup";

/** `round` comes along whenever there is one to catch up with. */
export interface ApiError {
  error: ApiErrorCode;
  round?: RoundView;
  /** With "unsettled": the questions the parent still has to decide. */
  questions?: string[];
  /** With "unsettled": the answers still to be looked at. */
  answers?: string[];
  /** With "no_draft". Not there from an older function, nor when we broke. */
  reason?: NoDraft;
}

// ---- The parent's side ----

export interface ParentKid extends Kid {
  levels: Levels;
  /** The skills rounds lean towards. Not there from an older function. */
  focus?: SkillId[];
  /** How the levels changed, the newest last. Nor is this. */
  moves?: LevelMove[];
  createdAt: number;
  /** Deleting it was cut short: ask again. */
  isDeleting: boolean;
}

export type AnsweredBy = "said" | "typed" | "tapped" | "dont_know" | "no_mic";

/** An ask as it was put to the child, answers and all. Never for an iPad. */
export interface ShownAsk {
  say: string;
  passage?: string;
  picture?: Picture;
  choices?: (Choice & { id: string })[];
  isReadAloud: boolean;
  wasPassageRead: boolean;
}

/**
 * Why a grown-up should look at what a child said, whatever the question comes
 * to: Claude says so; nothing could judge it, so nobody has read it; it was
 * meant to be reading aloud, and something else was said as well or instead; or
 * the transcriber wrote that it heard crying or screaming.
 */
export type Concern =
  "grown_up" | "not_judged" | "not_the_passage" | "sounds_upset";

/** One try, as it was. Changing a question later doesn't change it. */
export interface AnswerRecord {
  id: string;
  questionId: string;
  turn: number;
  /** 0 the first go, 1 after "Have another go", and so on. */
  go: number;
  at: number;
  /** ask, prove, lesson-0 to lesson-2, check-0 to check-2, recall. */
  stage: string;
  shown: ShownAsk;
  skill?: SkillId;
  /** What it was judged by: the accepted answers, or the right choice. */
  expected?: Expected;
  /** That answer explained. null for a proof or a check, which have none. */
  answer?: string | null;
  answeredBy: AnsweredBy;
  /** Exactly as the transcriber or the child wrote it. */
  words: string | null;
  /** The label of the choice tapped. */
  tapped: string | null;
  verdict: Verdict | "failed" | "no_mic";
  decidedBy: "code" | "claude" | "nobody";
  reason: string | null;
  tellGrownUp: boolean;
  /** null: nothing to worry about. Deciding the question doesn't settle it. */
  concern?: Concern | null;
  /** To be looked at before Approve. */
  isFlagged: boolean;
  /** Estimates, for reading aloud. */
  reading: { matched: number; total: number } | null;
  /** null: they left the app, so it doesn't count. */
  thinkMs: number | null;
  clipMs: number | null;
  /** How long it took to turn into words. Not there on old ones. */
  hearMs?: number | null;
  clip: "here" | "gone" | "none";
}

/** Which of a grown-up's sets a question was from, by its name then. */
export interface FromSet {
  id: string;
  title: string;
}

export interface RoundItem {
  questionId: string;
  /** null for a question of a set, which has `set` instead. */
  skill: SkillId | null;
  set?: FromSet;
  /** The answer explained, as it was when the question was last played. */
  answer: string | null;
  /** From the rules. null: never put to the child, so nothing to settle. */
  result: Result | null;
  /** The parent's, beside the original. */
  changedTo: Result | null;
  listen: boolean;
  isRedo: boolean;
  /** The question is no longer in the curriculum. */
  isGone: boolean;
  /** The harder one, that they said yes to. Not there from an older function. */
  isTricky?: boolean;
  /** Begun, and then the day's answers ran out, so it was never finished. */
  isCutOff: boolean;
  /** How it stood each time it was picked for "Have another go". */
  earlier?: EarlierGo[];
  /** "why the dog barked". Not there from an older function, or when gone. */
  about?: string;
  /** The answer to that in one sentence. */
  page?: string;
}

export interface EarlierGo {
  result: Result | null;
  changedTo: Result | null;
}

export interface RoundSummary {
  id: string;
  kidId: string;
  status: RoundStatus;
  createdAt: number;
  sentAt: number | null;
  approvedAt: number | null;
  /** Deleting it was cut short: ask again. */
  isDeleting: boolean;
  items: RoundItem[];
  /** Answers with a `concern` that nobody has looked at, in any status. */
  concerns: number;
  /** Questions that need no deciding, but have an answer to listen to. */
  toListen: number;
  // The rest isn't there from an older function.
  /** Goes up with every answer and every "Have another go". */
  turn?: number;
  /** Questions with anything at all to settle. null: from before it counted. */
  toCheck?: number | null;
  /** Their best explaining, to be heard. null: there is none. */
  best?: BestAnswer | null;
  /** From the first answer to the last. null: nobody knows. */
  tookMs?: number | null;
  /** The note that went with it. */
  cheer?: string | null;
  /** Not there when the round had none, or they never got to it. */
  check?: { questionId: string; about: string; result: CheckResult };
}

export interface BestAnswer {
  answerId: string;
  /** "why the dog barked" */
  about: string;
}

/** What GET /parent/rounds may be asked for. "needs_look": any with concerns. */
export type RoundFilter = RoundStatus | "needs_look";

export interface ParentRound extends RoundSummary {
  turn: number;
  seenFlags: string[];
  answers: AnswerRecord[];
}

export interface Review {
  /** The `turn` of the round they were looking at. Another is refused. */
  turn: number;
  /** Only the ones the parent changed, by question id. */
  results: Record<string, Exclude<Result, "needs_parent">>;
  /** Answer ids looked at. */
  seenFlags: string[];
  then: ({ approve: true } | { redo: string[] }) & {
    /** A note for the child, that Dunno reads out. */
    cheer?: string;
  };
}

/** The body of POST /parent/rounds/:id/seen: looked at, and nothing decided. */
export interface LookedAt {
  /** Answer ids of that round. */
  seenFlags: string[];
}

/** Where checking Dunno's work has got to, about one question of the round. */
export interface Finale {
  questionId: string;
  at: "claim" | "then" | "done";
  /** Not there when they never got to the end of it. */
  result?: CheckResult;
}

// ---- Trying it out: a round the parent plays, that is kept nowhere ----

export interface TryItem extends Item {
  /** Passed over on the way to another. */
  isSkipped?: boolean;
}

/** All there is of a try. The parent's page has it, and sends it each time. */
export interface TryState {
  id: string;
  turn: number;
  /** Lessons begun so far, as a round only has room for two. */
  lessons: number;
  /** Dunno's own work, once it is there to be checked. */
  finale?: Finale;
  items: TryItem[];
}

export const MAX_TRY_ITEMS = 8;

/** Goes as if that had been said, with nothing heard or judged. */
export type Pretended = "right" | "close" | "wrong" | "unclear";

export interface TryView {
  state: TryState;
  round: RoundView;
}

export interface TryAnswer extends TryView {
  /** What was made of it. null: it was only pretended. */
  heard: AnswerRecord | null;
}

/** What a note is about, if they say. */
export const NOTE_KINDS = [
  "question",
  "hearing",
  "judging",
  "screen",
  "idea",
] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

/** Something the parent wrote about the game while playing as a child. */
export interface NewNote {
  text: string;
  kind: NoteKind | null;
  /** Where they were, so that it can be found again. */
  about: {
    screen: string;
    kidId: string | null;
    questionId: string | null;
    stage: string | null;
    say: string | null;
    /** The last thing they answered, and what was made of it. */
    last:
      | (Pick<
          AnswerRecord,
          "questionId" | "stage" | "words" | "tapped" | "reason"
        > & {
          say: string;
          answeredBy: string;
          verdict: string;
          decidedBy: string;
          hearMs: number | null;
        })
      | null;
    version: string;
    width: number;
    height: number;
    browser: string;
  };
}

export interface Note extends NewNote {
  id: string;
  at: number;
  hasClip: boolean;
}

export interface Device {
  id: string;
  pairedAt: number;
}

/** What the function needs from outside. Faked in tests. */
export interface Services {
  /** Exactly what the transcriber wrote: "" when there was nothing to hear. */
  transcribe(wav: Buffer): Promise<string>;
  /** Done when `transcribe` can start at once. */
  warm(): Promise<void>;
  /** `names` are the children's, to be taken out before anything is sent. */
  judge(
    ask: Ask,
    said: string,
    names: string[]
  ): Promise<{ verdict: Verdict; reason: string; tellGrownUp: boolean }>;
}
