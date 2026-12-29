/**
 * Medals (0.102.0): what a service file proves. Every one is worked out
 * from the file alone, so what you did before they existed counts. Looks
 * only, never power. Pure.
 */

import { FACTION_IDS } from "../battle/factions";
import { LEADERS } from "../commander/commanders";
import { RANK } from "../ranked/ranks";
import type { SaveData } from "../save";
import type { SeasonRecord } from "../seasons/seasons";
import { FILE_TOTALS, type ServiceFile } from "./file";

/** How hard one is to get, easiest first. */
export type MedalGrade = "service" | "honour" | "legend";

export const GRADE_NAMES: Readonly<Record<MedalGrade, string>> = {
  service: "Service medal",
  honour: "Honour",
  legend: "Legend",
};

/** In the order a file shows them within a grade. */
export const MEDAL_IDS = [
  // Legends.
  "warlord4",
  "marks3",
  "wins500",
  "stars10",
  "coats",
  "chain6",
  // Honours.
  "warlord",
  "mark",
  "general",
  "captain4",
  "sweep",
  "leaders",
  "wins100",
  "duels50",
  "rack",
  "riddles",
  "scrapKing",
  "thread",
  "untouched",
  "chain5",
  // Service medals.
  "captain",
  "sergeant",
  "wins25",
  "duels10",
  "star",
  "puzzles10",
] as const;

export type MedalId = (typeof MEDAL_IDS)[number];

export interface MedalDef {
  id: MedalId;
  name: string;
  grade: MedalGrade;
  /** What it is for, as the wearer did it: "Beat all sixteen commanders." */
  line: string;
  /** How much it takes, and how much of that a file has. */
  of: number;
  have: (file: ServiceFile) => number;
}

const best = (file: ServiceFile) => Math.max(...Object.values(file.best));
const factionsAt = (file: ServiceFile, rank: number) =>
  FACTION_IDS.filter((f) => file.best[f] >= rank).length;
const marks = (file: ServiceFile) =>
  FACTION_IDS.reduce((n, f) => n + file.marks[f], 0);
/** A rank counts as one thing done, not as so many ranks climbed. */
const reached = (rank: number) => (file: ServiceFile) =>
  best(file) >= rank ? 1 : 0;

const def = (
  id: MedalId,
  grade: MedalGrade,
  name: string,
  line: string,
  of: number,
  have: MedalDef["have"]
): MedalDef => ({ id, grade, name, line, of, have });

const ALL_FACTIONS = FACTION_IDS.length;

export const MEDALS: Readonly<Record<MedalId, MedalDef>> = {
  warlord4: def(
    "warlord4",
    "legend",
    "The Whole War",
    "Reach Warlord with all four factions.",
    ALL_FACTIONS,
    (f) => factionsAt(f, RANK.warlord)
  ),
  marks3: def(
    "marks3",
    "legend",
    "Old Guard",
    "Finish three seasons at Warlord.",
    3,
    marks
  ),
  wins500: def(
    "wins500",
    "legend",
    "Five Hundred",
    "Win 500 ranked battles.",
    500,
    (f) => f.ranked.won
  ),
  stars10: def(
    "stars10",
    "legend",
    "Star Company",
    "Bring ten cards to Decorated.",
    10,
    (f) => f.decorated
  ),
  coats: def(
    "coats",
    "legend",
    "Every Coat",
    "Own every look there is, prestige ones too.",
    FILE_TOTALS.looks,
    (f) => f.looks
  ),
  chain6: def(
    "chain6",
    "legend",
    "Clockwork",
    "Make a chain of six in one turn.",
    6,
    (f) => f.deeds.chain
  ),
  warlord: def(
    "warlord",
    "honour",
    "Warlord",
    "Reach Warlord.",
    1,
    reached(RANK.warlord)
  ),
  mark: def(
    "mark",
    "honour",
    "Last Standing",
    "Finish a season at Warlord.",
    1,
    marks
  ),
  general: def(
    "general",
    "honour",
    "High Command",
    "Reach General.",
    1,
    reached(RANK.general)
  ),
  captain4: def(
    "captain4",
    "honour",
    "Four Flags",
    "Reach Captain with all four factions.",
    ALL_FACTIONS,
    (f) => factionsAt(f, RANK.captain)
  ),
  sweep: def(
    "sweep",
    "honour",
    "Clean Sweep",
    `Beat all ${FILE_TOTALS.commanders} commanders.`,
    FILE_TOTALS.commanders,
    (f) => f.beaten.length
  ),
  leaders: def(
    "leaders",
    "honour",
    "Chain of Command",
    "Beat all four faction leaders.",
    LEADERS.length,
    (f) => LEADERS.filter((c) => f.beaten.includes(c.id)).length
  ),
  wins100: def(
    "wins100",
    "honour",
    "Campaigner",
    "Win 100 ranked battles.",
    100,
    (f) => f.ranked.won
  ),
  duels50: def(
    "duels50",
    "honour",
    "Duelist",
    "Win 50 duels.",
    50,
    (f) => f.duels
  ),
  rack: def(
    "rack",
    "honour",
    "Full Rack",
    "Own every special card.",
    FILE_TOTALS.specials,
    (f) => f.specials.length
  ),
  riddles: def(
    "riddles",
    "honour",
    "Nothing Left to Solve",
    `Solve all ${FILE_TOTALS.puzzles} puzzles.`,
    FILE_TOTALS.puzzles,
    (f) => f.puzzles
  ),
  scrapKing: def(
    "scrapKing",
    "honour",
    "Scrap King",
    `Win all ${FILE_TOTALS.yard} fights of a Scrapyard run.`,
    FILE_TOTALS.yard,
    (f) => f.yard
  ),
  thread: def(
    "thread",
    "honour",
    "By a Thread",
    "Win a ranked battle or a duel with 1 hull left.",
    1,
    (f) => f.deeds.thread
  ),
  untouched: def(
    "untouched",
    "honour",
    "Not a Scratch",
    "Win a ranked battle or a duel with your Walker at full hull.",
    1,
    (f) => f.deeds.untouched
  ),
  chain5: def(
    "chain5",
    "honour",
    "In Order",
    "Make a chain of five in one turn.",
    5,
    (f) => f.deeds.chain
  ),
  captain: def(
    "captain",
    "service",
    "Two Blades",
    "Reach Captain.",
    1,
    reached(RANK.captain)
  ),
  sergeant: def(
    "sergeant",
    "service",
    "Three Stripes",
    "Reach Sergeant.",
    1,
    reached(RANK.sergeant)
  ),
  wins25: def(
    "wins25",
    "service",
    "Regular",
    "Win 25 ranked battles.",
    25,
    (f) => f.ranked.won
  ),
  duels10: def(
    "duels10",
    "service",
    "Called Out",
    "Win 10 duels.",
    10,
    (f) => f.duels
  ),
  star: def(
    "star",
    "service",
    "First Star",
    "Bring a card to Decorated.",
    1,
    (f) => f.decorated
  ),
  puzzles10: def(
    "puzzles10",
    "service",
    "Cold Reader",
    "Solve 10 puzzles.",
    10,
    (f) => f.puzzles
  ),
};

export function hasMedal(file: ServiceFile, id: MedalId): boolean {
  return MEDALS[id].have(file) >= MEDALS[id].of;
}

/** Every medal `file` has, the hardest first. */
export function medalsOf(file: ServiceFile): MedalId[] {
  return MEDAL_IDS.filter((id) => hasMedal(file, id));
}

/** `save` as it was before the season in `record` left its marks. */
export function beforeMarks(save: SaveData, record: SeasonRecord): SaveData {
  const marks = { ...save.seasons.marks };
  for (const row of record.rows)
    if (row.isMarked) marks[row.faction] = Math.max(0, marks[row.faction] - 1);
  return { ...save, seasons: { ...save.seasons, marks } };
}

/** The ones `after` has and `before` didn't. */
export function medalsWon(before: ServiceFile, after: ServiceFile): MedalId[] {
  return medalsOf(after).filter((id) => !hasMedal(before, id));
}
