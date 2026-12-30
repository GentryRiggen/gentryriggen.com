import type { ParentKid } from "../api";
import { NEWS_DAYS, type LevelMove } from "../levels/view";
import type { Level } from "../types";
import { dateWords } from "./parentBoat";
import { levelWords, SKILL_NAMES } from "./parentWords";

// Levels that moved by themselves, in a grown-up's words.

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Moved {
  kid: ParentKid;
  move: LevelMove & { from: Level; to: Level };
}

const isWhole = (move: LevelMove): move is Moved["move"] =>
  move.from !== null && move.to !== null;

/**
 * What moved by itself this last week and is still so, the newest first. One
 * line for a skill: what came after it is what counts.
 */
export function movedLately(kids: readonly ParentKid[], now: number): Moved[] {
  return kids
    .filter(({ isDeleting }) => !isDeleting)
    .flatMap((kid) => {
      const { moves = [], levels } = kid;
      return moves.flatMap((move, i) => {
        const isLast = !moves.slice(i + 1).some((m) => m.skill === move.skill);
        const isNews = now - move.at < NEWS_DAYS * DAY_MS;
        const stands = levels[move.skill] === move.to;
        return move.by === "rule" && isLast && isNews && stands && isWhole(move)
          ? [{ kid, move }]
          : [];
      });
    })
    .sort((a, b) => b.move.at - a.move.at);
}

/** "Main idea: up to grade 2" */
export const moveWords = ({ skill, from, to }: Moved["move"]): string =>
  `${SKILL_NAMES[skill].name}: ${to > from ? "up" : "down"} to ${small(to)}`;

const small = (level: Level) => levelWords(level).toLowerCase();

function listed(words: string[]): string {
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** "Was grade 1. “Knew it” on the last 2 days it came up: Dec 20 and Dec 27." */
export function whyWords(
  { from, to, days = [] }: Moved["move"],
  today = new Date()
): string {
  const result = to > from ? "Knew it" : "Not yet";
  const dates = listed(days.map((day) => dateWords(day, today)));
  const was = `Was ${small(from)}.`;
  return `${was} “${result}” on the last ${days.length} days it came up: ${dates}.`;
}

export const undoneWords = ({ kid, move }: Moved): string =>
  `${SKILL_NAMES[move.skill].name} is back at ${small(move.from)} for ${kid.name}.`;

/** It was changed again before they pressed Undo. undefined: nobody knows to what. */
export function changedSinceWords(
  { kid, move }: Moved,
  level: Level | null | undefined
): string {
  const { name } = SKILL_NAMES[move.skill];
  const now =
    level === undefined
      ? ""
      : level === null
        ? " It’s left out of their rounds now."
        : ` It’s at ${small(level)} now.`;
  return `${name} was changed again for ${kid.name} since you opened this, so nothing was undone.${now}`;
}

/** "Jan 12": the day a skill that was woken rests again. */
export function untilWords(until: number): string {
  const at = new Date(until);
  const two = (n: number) => String(n).padStart(2, "0");
  return dateWords(
    `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`,
    at
  );
}
