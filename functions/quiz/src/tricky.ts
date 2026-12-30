import { TRICKY_GOT } from "@/lib/quiz/comeback";
import type { Answered, Result } from "@/lib/quiz/round/machine";
import { trickyItem } from "@/lib/quiz/round/tricky";
import type { Ask } from "@/lib/quiz/types";
import type { RoundDoc, StoredItem } from "./db";
import { questionOf, storedItem } from "./questions";

// One harder question after the five, if they want it. Until they say yes it
// is no part of the round. Not getting it costs nothing: it moves no level,
// and My boat never hears of it.

/** Harder than it was today, nobody needs it. */
const MOST_AWAY = 1;

export const OFFER = {
  say: "You got through all of those! Want a tricky one? It's harder.",
  yes: "Yes, a tricky one",
  no: "Not today",
};
export const TRICKY_LEADS = {
  taken: "Okay! Here comes a tricky one.",
  left: "That's fine. Another day.",
  got: TRICKY_GOT,
  missed: "That was a hard one. Now we both know more.",
};

/** When the five are over: it is offered, or put away for good. */
export function withOffer(round: RoundDoc): RoundDoc {
  const { tricky, go, items, playing } = round;
  if (tricky?.at !== "kept") return round;
  const away = playing.filter((place) => {
    const { stage } = items[place];
    return (
      stage.at !== "done" ||
      stage.result === "not_yet" ||
      stage.result === "needs_parent"
    );
  }).length;
  const isGood =
    go === 0 &&
    away <= MOST_AWAY &&
    questionOf({ questionId: tricky.questionId }) !== undefined;
  return { ...round, tricky: { ...tricky, at: isGood ? "offer" : "left" } };
}

/** For a round that goes home, or comes back, without their having said. */
export const withoutOffer = ({ tricky }: RoundDoc): Pick<RoundDoc, "tricky"> =>
  tricky && tricky.at !== "taken" ? { tricky: { ...tricky, at: "left" } } : {};

/** A harder one that got away. Nothing may ever be made of that. */
export const gotAway = (
  { isTricky }: Pick<StoredItem, "isTricky">,
  result: Result | null
): boolean => isTricky === true && result === "not_yet";

/** The item it would be, while it is up to them. */
export function openOffer({ tricky, go }: RoundDoc): StoredItem | null {
  if (tricky?.at !== "offer" || go > 0) return null;
  const { questionId } = tricky;
  if (!questionOf({ questionId })) return null;
  return { ...storedItem(trickyItem(questionId), undefined), isTricky: true };
}

export const askOffer = (): Ask => ({
  say: OFFER.say,
  choices: [{ label: OFFER.yes }, { label: OFFER.no }],
  expected: { kind: "tap", answer: OFFER.yes },
});

/** Anything but a yes is a no, and "I don't know" as well. */
export function answered(
  round: RoundDoc,
  item: StoredItem,
  verdict: Answered
): RoundDoc {
  const tricky = round.tricky!;
  if (verdict !== "right") {
    return {
      ...round,
      tricky: { ...tricky, at: "left" },
      lead: TRICKY_LEADS.left,
    };
  }
  return {
    ...round,
    tricky: { ...tricky, at: "taken" },
    items: [...round.items, item],
    playing: [...round.playing, round.items.length],
    lead: TRICKY_LEADS.taken,
  };
}
