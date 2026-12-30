import { createHash } from "node:crypto";
import type {
  CollectionReference,
  DocumentReference,
  Firestore,
  Query,
} from "firebase-admin/firestore";
import type {
  AnswerRecord,
  EarlierGo,
  Finale,
  FromSet,
  KidColor,
  NoDraft,
  Note,
  RoundStatus,
  Services,
} from "@/lib/quiz/api";
import type { Past } from "@/lib/quiz/boat/rooms";
import type { Comeback, LastTime } from "@/lib/quiz/comeback";
import type { LevelState } from "@/lib/quiz/levels/rules";
import type { LevelMove } from "@/lib/quiz/levels/view";
import type { SetCard, SetQuestion } from "@/lib/quiz/sets";
import type { Feedback, Item, Result } from "@/lib/quiz/round/machine";
import type { Seen } from "@/lib/quiz/round/plan";
import type { TrickyPast } from "@/lib/quiz/round/tricky";
import type { Ask, Choice, Levels, SkillId } from "@/lib/quiz/types";
import type { AskIt } from "./claude";
import type { Clips } from "./clips";
import type { Log } from "./log";

/** Everything the routes need from outside, so tests can bring their own. */
export interface App {
  db: Firestore;
  clips: Clips;
  services: Services;
  /** Claude, for writing and checking a grown-up's sets. */
  claude: AskIt;
  /** The claims of an ID token Google signed for this project. Else throws. */
  verifyToken: (token: string) => Promise<Claims>;
  /** SHA-256 of the key that may read what the parent may. */
  readerKeySha: string;
  now: () => number;
  random: () => number;
  log: Log;
  /** How long hearing and judging one answer may take. */
  deadlineMs: number;
  /** In the emulator, where localhost may call. */
  isLocal: boolean;
}

export interface Claims {
  uid: string;
  auth_time: number;
  firebase: { sign_in_provider: string; tenant?: string };
}

// ---- What is stored. All of it is under families/{familyId}, but for pairing. ----

export interface FamilyDoc {
  /** The UTC day `answers` counts. */
  day?: string;
  answers?: number;
  /** The UTC day `drafts` and `checks` count. */
  claudeDay?: string;
  /** Times Claude was asked to write for a set, and to look one over. */
  drafts?: number;
  checks?: number;
  /** The one pairing code that works. */
  pairCode?: string | null;
  /** Where home is, "Europe/Paris": what makes a day a day on the boat. */
  zone?: string;
}

/** What stays of a deleted round: how its questions went, and no words. */
export type PastDoc = Pick<Past, "went" | "checked">;

export interface KidDoc {
  name: string;
  /**
   * What they were called before. Never shown: a grown-up's sets may still say
   * it, and it is taken out of what goes to Claude like the name they have.
   */
  formerNames?: string[];
  color: KidColor;
  levels: Levels;
  createdAt: number;
  /** The newest round, whatever became of it. */
  roundId: string | null;
  /** At most MAX_FOCUS, each of them with a level. */
  focus?: SkillId[];
  /** The newest note from the grown-up, until a new round is started. */
  cheer?: { text: string; at: number } | null;
  /**
   * What is counted for each skill since its level last changed. Not there:
   * no round was approved yet since levels move by themselves.
   */
  paces?: LevelState["paces"];
  /** How the levels changed, the newest last. */
  moves?: LevelMove[];
  /** They asked for one about this in their next round. */
  askNext?: SkillId | null;
  /** What there was of harder ones. */
  tricky?: TrickyPast;
  isDeleting?: boolean;
}

/**
 * A grown-up's set. "drafting": Claude is at it, and it holds the place. Only
 * "given" is ever for a child, and of that only what has no `doubt`: that is
 * put on one that was changed by code, until a grown-up has looked at it.
 */
export interface SetDoc {
  title: string;
  topic: string;
  kidIds: string[];
  status: "drafting" | "draft" | "given";
  version: number;
  createdAt: number;
  /** Each with its id. */
  questions: (SetCard & { id: string })[];
  /** The number of the next new question: none is used twice. */
  next: number;
  isChecked: boolean;
  /** By child: given again then, so what they did before doesn't count. */
  again?: Record<string, number>;
  /** With "drafting": it never will be there, for a page that lost the reply. */
  failed?: NoDraft | "broken";
  /** Claude is looking it over until then, so nobody else has to ask. */
  checkingUntil?: number;
  isDeleting?: boolean;
}

/** A set's question as it was when the round was made. */
export interface OwnQuestion {
  set: FromSet;
  question: SetQuestion;
}

export type Decided = Exclude<Result, "needs_parent">;

export interface StoredItem extends Item {
  /** Copied from the question, as history must not change with it. */
  skill: SkillId | null;
  answer: string;
  /**
   * All of a set's question, as sets change and the curriculum doesn't. For
   * questions.ts to look in, and never for an iPad.
   */
  own?: OwnQuestion;
  /** Never put to the child, so there is nothing to say about it. */
  isUnasked?: boolean;
  /** Its question left the curriculum while the round was open. */
  isGone?: boolean;
  /** Begun, and then the day's answers ran out. */
  isCutOff?: boolean;
  /** How it stood before "Have another go", in case they never get to it. */
  before?: { item: StoredItem; changedTo: Decided | null };
  /** One more than the others, and harder. They wanted it. */
  isTricky?: boolean;
  /** How it went on a day before this round, if it has been asked before. */
  last?: LastTime;
  /** They got it, and it went less well that time. */
  back?: Comeback;
  /** For the parent: every time it was picked for another go. */
  earlier?: EarlierGo[];
}

export type { Finale };

export type ShownChoice = Choice & { id: string };

/** What a turn puts to the child. Kept, so a deploy can't change it halfway. */
export interface Asked {
  turn: number;
  /** With the choices in the order shown. */
  ask: Omit<Ask, "choices"> & { choices?: ShownChoice[] };
  /** The other wording, when it is offered. */
  otherWay: string | null;
  /** The answer explained, where the curriculum has that. */
  answer: string | null;
}

/** Their best explaining so far, by its number of words. */
export interface Best {
  answerId: string;
  questionId: string;
  words: number;
  at: number;
}

export interface RoundDoc {
  kidId: string;
  status: RoundStatus;
  items: StoredItem[];
  /** Places in `items` of this go's questions. */
  playing: number[];
  go: number;
  turn: number;
  /** Lessons begun in this go. */
  lessons: number;
  feedback: Feedback | null;
  lead: string | null;
  /** What the end of the lead is about. */
  back?: Comeback | null;
  asked: Asked | null;
  /** Dunno's own work, for the child to check when the questions are over. */
  finale?: Finale;
  /**
   * One harder question, for after the others. kept: they don't know of it yet.
   */
  tricky?: { questionId: string; at: "kept" | "offer" | "taken" | "left" };
  /** Who has this turn, until it is judged or the time is up. */
  pending: Hold | null;
  /** What the parent decided, by question id. */
  changed: Record<string, Decided>;
  /** Answers with something in them that a grown-up should see. */
  concerns: string[];
  /** Answers with no worry in them that were only hard to hear. */
  listens: { answerId: string; questionId: string }[];
  /** Answers the parent has looked at. */
  seenFlags: string[];
  /** The question of each of `concerns`. */
  concernsAt?: Record<string, string>;
  best?: Best | null;
  /** When the first and the last answer came. Unknown after another go. */
  firstAt?: number | null;
  lastAt?: number;
  /** The note that went with what the grown-up decided last. */
  cheer?: string | null;
  createdAt: number;
  sentAt: number | null;
  approvedAt: number | null;
  isDeleting?: boolean;
}

export interface Hold {
  answerId: string;
  /** New for every attempt, so a late one can't pass for its successor. */
  attempt: string;
  until: number;
  /** Where this attempt puts its recording, if it has one. */
  clipPath: string | null;
}

/** Known before an answer is heard, and kept in case it never is. */
export type Put = Pick<
  AnswerRecord,
  | "questionId"
  | "skill"
  | "turn"
  | "go"
  | "at"
  | "stage"
  | "shown"
  | "expected"
  | "answer"
  | "answeredBy"
  | "thinkMs"
  | "clipMs"
>;

export type AnswerDoc = { roundId: string; kidId: string } &
  /** The round says who has the turn. This only counts. */
  (
    | ({ status: "pending"; tries: number } & Put)
    | ({
        status: "done";
        /** Which attempt wrote it. */
        attempt: string;
        clipPath: string | null;
        tries?: undefined;
      } & Omit<AnswerRecord, "id" | "clip">)
  );

export interface DeviceDoc {
  pairedAt: number;
}

export interface PairCodeDoc {
  familyId: string;
  expiresAt: number;
}

export interface PairLimitDoc {
  minute: number;
  wrong: number;
}

const typed = <T>(ref: CollectionReference) => ref as CollectionReference<T>;

export function family(db: Firestore, familyId: string) {
  const doc = db.doc(`families/${familyId}`) as DocumentReference<FamilyDoc>;
  const kids = typed<KidDoc>(doc.collection("kids"));
  return {
    id: familyId,
    doc,
    kids,
    rounds: typed<RoundDoc>(doc.collection("rounds")),
    answers: typed<AnswerDoc>(doc.collection("answers")),
    devices: typed<DeviceDoc>(doc.collection("devices")),
    notes: typed<Omit<Note, "id">>(doc.collection("notes")),
    sets: typed<SetDoc>(doc.collection("sets")),
    seen: (kidId: string) => typed<Seen>(kids.doc(kidId).collection("seen")),
    past: (kidId: string) => typed<PastDoc>(kids.doc(kidId).collection("past")),
  };
}
export type Family = ReturnType<typeof family>;

export const pairCodes = (db: Firestore) =>
  typed<PairCodeDoc>(db.collection("pairCodes"));
export const pairLimit = (db: Firestore) =>
  db.doc("limits/pairing") as DocumentReference<PairLimitDoc>;

export const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

export async function deleteAll(db: Firestore, query: Query<unknown>) {
  for (;;) {
    const page = await query.limit(300).get();
    if (page.empty) return;
    const batch = db.batch();
    for (const doc of page.docs) batch.delete(doc.ref);
    await batch.commit();
  }
}
