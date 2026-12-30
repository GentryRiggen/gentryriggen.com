import type { AnswerRecord, ParentRound, RoundItem } from "../../api";

// Made-up rounds for the grown-up's tests.

export const answer = (change: Partial<AnswerRecord> = {}): AnswerRecord => ({
  id: "a1",
  questionId: "q1",
  turn: 0,
  go: 0,
  at: 1_798_000_000_000,
  stage: "ask",
  shown: {
    say: "Why did the dog bark?",
    isReadAloud: false,
    wasPassageRead: false,
  },
  skill: "inference",
  expected: {
    kind: "open",
    accept: ["he smelled the bone"],
    mustInclude: "the bone",
    commonMistakes: ["he was sad"],
  },
  answer: "The rain washed the mud away.",
  answeredBy: "said",
  words: "he smelled it",
  tapped: null,
  verdict: "right",
  decidedBy: "claude",
  reason: "Names the bone.",
  tellGrownUp: false,
  concern: null,
  isFlagged: false,
  reading: null,
  thinkMs: 6_000,
  clipMs: 7_000,
  clip: "here",
  ...change,
});

export const item = (change: Partial<RoundItem> = {}): RoundItem => ({
  questionId: "q1",
  skill: "inference",
  answer: "The rain washed the mud away.",
  result: "knew",
  changedTo: null,
  listen: false,
  isRedo: false,
  isGone: false,
  isCutOff: false,
  earlier: [],
  ...change,
});

export const round = (change: Partial<ParentRound> = {}): ParentRound => ({
  id: "r1",
  kidId: "robin",
  status: "waiting",
  createdAt: 1_798_000_000_000,
  sentAt: 1_798_000_600_000,
  approvedAt: null,
  isDeleting: false,
  turn: 9,
  concerns: 0,
  toListen: 0,
  items: [item()],
  seenFlags: [],
  answers: [answer()],
  ...change,
});
