import { withoutSoundTags } from "@/lib/quiz/judge/soundTags";
import type { Best } from "./db";
import type { Decision } from "./decide";
import { isLooped } from "./loops";
import type { Current } from "./play";
import type { Sent } from "./reserve";

const countWords = (text: string) =>
  withoutSoundTags(text).split(/\s+/).filter(Boolean).length;

/**
 * The answer a grown-up would most like to hear: said out loud, right, in the
 * child's own words, and the longest of those. Only to the question itself: a
 * lesson and a check ask something else than what it is announced as. Nothing
 * that may worry somebody, and nothing the transcriber only repeated.
 */
export function bestOf(
  kept: Best | null,
  { answerId, given }: Sent,
  { ask, item, question }: Current,
  { verdict, concern, words, isClipKept }: Decision,
  at: number
): Best | null {
  const { kind } = ask.expected;
  const isExplaining =
    given.by === "said" &&
    verdict === "right" &&
    item.stage.at === "ask" &&
    (kind === "open" || kind === "phrase");
  if (!isExplaining || !isClipKept || concern || !words || isLooped(words)) {
    return kept;
  }
  const count = countWords(words);
  if (count <= (kept?.words ?? 0)) return kept;
  return { answerId, questionId: question.id, words: count, at };
}
