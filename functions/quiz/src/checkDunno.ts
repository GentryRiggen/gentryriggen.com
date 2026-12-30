import type { Check, CheckResult } from "@/lib/quiz/api";
import { muddleOf } from "@/lib/quiz/curriculum";
import type { Muddle } from "@/lib/quiz/curriculum/muddles";
import type { Answered, Feedback } from "@/lib/quiz/round/machine";
import type { Ask } from "@/lib/quiz/types";
import { sha256, type Finale, type RoundDoc } from "./db";
import { checkLead } from "./leads";

// The last thing in a round, when there is one for something the child knew:
// Dunno says how he worked something out, and they tell him whether he is
// right. It is never a miss, never opens a lesson and never waits for the
// grown-up, and the last thing said is always the right sentence.

/** Which one this round ends with. The same round always gets the same. */
export function pickFinale(id: string, round: RoundDoc): Finale | undefined {
  // Not after "Have another go": that is about what was sent back.
  if (round.finale || round.go > 0) return round.finale;
  const [first] = round.playing
    .map((place) => round.items[place])
    .filter(
      ({ stage, questionId }) =>
        stage.at === "done" && stage.result === "knew" && muddleOf(questionId)
    )
    .map(({ questionId }) => ({ questionId, rank: sha256(id + questionId) }))
    .sort((a, b) => (a.rank < b.rank ? -1 : 1));
  return first && { questionId: first.questionId, at: "claim" };
}

/** What he thinks, while the child has still to say something about it. */
export function openMuddle({ finale }: RoundDoc): Muddle | null {
  if (!finale || finale.at === "done") return null;
  return muddleOf(finale.questionId) ?? null;
}

export function askAbout(muddle: Muddle, at: Finale["at"]): Ask {
  if (at === "then") return muddle.then;
  return {
    say: `${muddle.claim} Am I right?`,
    choices: [{ label: "Yes" }, { label: "No" }],
    expected: { kind: "tap", answer: muddle.isRight ? "Yes" : "No" },
  };
}

/** What the child sees of it. The right sentence is only there once it is over. */
export function checkView(round: RoundDoc): { check?: Check } {
  const { finale, status, lead, turn } = round;
  const muddle = finale && muddleOf(finale.questionId);
  if (!muddle) return {};
  const { claim, look, isRight } = muddle;
  if (finale.at === "claim") {
    return { check: { claim, says: checkLead("check_me", turn) } };
  }
  if (finale.at === "then")
    return { check: { claim, says: lead ?? undefined } };
  // Not when it was passed over, nor once the round has moved on.
  if (status !== "waiting" || !finale.result || !lead?.endsWith(look))
    return {};
  const says = lead.slice(0, -look.length).trim();
  return { check: { claim, says, end: { look, wasRight: isRight } } };
}

/** What their answer does. One go at each, whatever became of it. */
export function checked(
  finale: Finale,
  muddle: Muddle,
  verdict: Answered,
  turn: number
): { finale: Finale; feedback: Feedback; lead: string | null } {
  const { isRight, look, oh } = muddle;
  const done = (result: CheckResult, feedback: Feedback, lead: string) => ({
    finale: { ...finale, at: "done" as const, result },
    feedback,
    lead,
  });
  const isGood = verdict === "right";
  if (finale.at === "claim") {
    if (isGood && isRight) {
      return done("spotted", "yes", `${checkLead("agreed", turn)} ${look}`);
    }
    if (verdict === "dont_know" || (!isGood && !isRight)) {
      return done("missed", "answer", `${checkLead("missed", turn)} ${look}`);
    }
    // They say he is wrong. Whether he is comes out with the next answer.
    return {
      finale: { ...finale, at: "then" },
      feedback: isRight ? "hint" : "yes",
      lead: checkLead("really", turn),
    };
  }
  if (isGood && !isRight) return done("explained", "yes", `${oh} ${look}`);
  return isRight
    ? done("missed", "answer", `${oh} ${look}`)
    : done("spotted", "answer", `${checkLead("looked", turn)} ${look}`);
}
