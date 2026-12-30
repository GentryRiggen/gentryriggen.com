import { NOBODY } from "./decide";
import type { AnswerDoc, Put, RoundDoc } from "./db";
import { heardSay, stageOf, type Current } from "./play";
import type { Sent } from "./reserve";

/** What is known about an answer before anybody has heard it. */
export function putTo(
  round: RoundDoc,
  was: Current,
  { given, thinkMs, turn, wording }: Sent,
  at: number
): Put {
  const { ask, item, question } = was;
  return {
    questionId: question.id,
    ...(item.skill && { skill: item.skill }),
    turn,
    go: round.go,
    at,
    stage: stageOf(was),
    shown: {
      say: heardSay(was, wording),
      ...(ask.passage !== undefined && { passage: ask.passage }),
      ...(ask.picture && { picture: ask.picture }),
      ...(ask.choices && { choices: ask.choices }),
      isReadAloud: ask.expected.kind === "readAloud",
      wasPassageRead: ask.hearFirst === true,
    },
    expected: ask.expected,
    answer: was.answer,
    answeredBy: given.by,
    thinkMs,
    clipMs: given.by === "said" ? given.clipMs : null,
  };
}

type Pending = Extract<AnswerDoc, { status: "pending" }>;
type Done = Extract<AnswerDoc, { status: "done" }>;

/**
 * An answer that never got written down, for the parent to see that there was
 * one. The round went on without it, and nothing has to be done about it.
 */
export function lostOne(known: Pending): Done {
  const { words, tapped, verdict, decidedBy } = NOBODY;
  return {
    ...known,
    tries: undefined,
    status: "done",
    attempt: "",
    words,
    tapped,
    verdict,
    decidedBy,
    reason: null,
    tellGrownUp: false,
    concern: null,
    isFlagged: false,
    reading: null,
    clipPath: null,
  };
}
