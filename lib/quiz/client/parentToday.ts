import type { CheckResult, RoundItem, RoundSummary } from "../api";
import type { Result } from "../round/machine";
import type { SkillId } from "../types";
import { finalResult } from "./parentReview";
import { titleOf } from "./parentSets";
import { plural, SKILL_NAMES } from "./parentWords";

// What the front page makes of a round, with nothing drawn.

export interface AskTonight {
  /** "why the dog barked" */
  about: string;
  page: string;
}

/** Best to talk about first: it was new to them, and they got there. */
const TO_TALK_ABOUT: Partial<Record<Result, number>> = {
  learned: 0,
  knew: 1,
  not_yet: 2,
};

/** There is nothing to talk about in how a word was read. */
const NEVER: readonly SkillId[] = ["read-aloud", "word-reading"];

/** Whether it makes sense to somebody who hasn't read the story. */
const standsAlone = ({ skill }: RoundItem) =>
  skill === null ||
  skill === "vocabulary" ||
  SKILL_NAMES[skill]?.subject !== "reading";

/** The one thing to ask about at dinner. null: nothing in it is any good. */
export function askTonight({ items, best }: RoundSummary): AskTonight | null {
  const ranks = (item: RoundItem) => [
    TO_TALK_ABOUT[finalResult(item)!]!,
    standsAlone(item) ? 0 : 1,
    // They can hear that one already.
    item.about === best?.about ? 1 : 0,
  ];
  const [first] = items
    .filter((item) => {
      const result = finalResult(item);
      return (
        item.about &&
        item.page &&
        (item.set || (item.skill && !NEVER.includes(item.skill))) &&
        result !== null &&
        result in TO_TALK_ABOUT
      );
    })
    .sort((a, b) => {
      const [x, y] = [ranks(a), ranks(b)];
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
    });
  return first ? { about: first.about!, page: first.page! } : null;
}

/** Longer than this, and the iPad was put down in the middle. */
const LONGEST_MIN = 60;

/** "5 questions · 9 min", as far as it is known, after the set they are from. */
export function lengthWords({ items, tookMs }: RoundSummary): string {
  const set = items[0]?.set && titleOf(items[0]);
  const asked = items.filter((item) => item.result !== null).length;
  const minutes = tookMs ? Math.max(1, Math.round(tookMs / 60_000)) : null;
  return [
    ...(set ? [set] : []),
    plural(asked, "question"),
    ...(minutes !== null && minutes <= LONGEST_MIN ? [`${minutes} min`] : []),
  ].join(" · ");
}

/** What the grown-up has to settle first, on a button. null: nothing. */
export function checkWords(round: RoundSummary): string | null {
  const { concerns, toListen, items } = round;
  const undecided = items.filter(
    (item) => finalResult(item) === "needs_parent"
  ).length;
  if (concerns + toListen + undecided === 0) return null;
  // A worry may be at a question that is counted already.
  const count = round.toCheck ?? (concerns === 0 ? toListen + undecided : null);
  return count ? `${count} for you to check` : "Some for you to check";
}

/**
 * For the front page, when they told Dunno where he went wrong: that is
 * explaining, and worth hearing about. null: they didn't, which isn't news.
 */
export function putRightWords({ check, best }: RoundSummary): string | null {
  if (check?.result !== "explained") return null;
  // What they explained best is named in the line above already.
  return check.about === best?.about
    ? "Put Dunno right about it, too"
    : `Put Dunno right about ${check.about}`;
}

/** How checking Dunno's own work went, for the round's page. */
export function checkedWords(name: string, result: CheckResult): string {
  switch (result) {
    case "explained":
      return `${name} saw that he was wrong, and told him why.`;
    case "spotted":
      return `${name} could tell whether he was right.`;
    case "missed":
      return `${name} couldn’t tell this time. That’s nothing to worry about: his work is meant to be tricky, and he showed what was right at the end.`;
  }
}

/** Whether the function there is knows about notes: an older one refuses. */
export const canCheer = ({ best }: RoundSummary) => best !== undefined;

export const CHEERS = [
  "I heard you. Great explaining!",
  "I loved your thinking today.",
  "Let’s do one together tomorrow.",
] as const;

/** As the function keeps it. "": there is none. */
export const cleanCheer = (text: string) => text.replace(/\s+/g, " ").trim();

/** "time and money, main idea" */
export const workingOnWords = (focus: readonly SkillId[]) =>
  focus
    .map((skill) => SKILL_NAMES[skill].name)
    .map((name) => name[0].toLowerCase() + name.slice(1))
    .join(", ");
