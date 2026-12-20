/**
 * The path between battles (0.25.0): after a training fight or a ranked battle you
 * see a strip of nodes showing where you are, who's next and what opens up
 * ahead. Pure and derived from the save; the screen only draws it.
 *
 * - Training: each lesson's fights (its first numbered, the rematch and the
 *   last one small) and Graduation, the marker on the one you play next.
 * - Ranked: your active faction's ladder, one node per rank (reached with
 *   no stars, named for its hardpoint under it) and one per star slot, Graduation behind it if you
 *   graduated. Landmarks are signposts just before the rank that opens
 *   them, lit once earned (anywhere: `hasUnlock`), dimmed until then.
 *   Only a window of it shows (`PATH_WINDOW`).
 *
 * The node after the marker carries the next foe: beat them to get there.
 * Node ids are stable across saves, so the screen can slide the marker
 * from where it was to where it is.
 */

import { activeFaction } from "../active";
import type { FactionId } from "../battle/types";
import type { CommanderId } from "../commander/commanders";
import {
  DRILL_COUNT,
  LESSON_COUNT,
  STAGE_NAMES,
  drillCommander,
  drillName,
} from "../drills/drills";
import {
  isGraduated,
  isTrainingOver,
  nextDrill,
  stagesOf,
} from "../drills/progress";
import { nextFoe } from "../ranked/career";
import { hardpointAt } from "../ranked/hardpoints";
import { RANK, TOP_RANK, rankName, starsFor } from "../ranked/ranks";
import type { SaveData } from "../save";
import { type UnlockId, hasUnlock } from "../unlocks";

export type PathNodeKind =
  "drill" | "graduation" | "star" | "rank" | "landmark";

export type PathNodeState = "done" | "current" | "ahead";

export interface PathNode {
  /** Stable across saves ("drill-2", "drill-2-twist", "rank-1", "rank-1-star-2"...). */
  id: string;
  kind: PathNodeKind;
  /** "The Wall", "Private", "Private, star 2", "Upgrades". */
  label: string;
  state: PathNodeState;
  /** A landmark's unlock. */
  unlock?: UnlockId;
  /** A lesson's number, on its first fight. */
  number?: number;
  /** A rank or star node's rank. */
  rank?: number;
  /** A rank node's hardpoint (0.78.0): the ground reaching it takes. */
  hardpoint?: string;
  /** Who you fight to get here: on the node after the marker only. */
  commander?: CommanderId;
}

export interface Path {
  nodes: PathNode[];
  /** The marker's node, an index into `nodes`. */
  at: number;
  stretch: "training" | "ranked";
  /** Whose emblem the marker wears. */
  faction: FactionId;
}

/** How much of the ladder shows: nodes behind the marker and ahead of it. */
export const PATH_WINDOW = { behind: 3, ahead: 8 } as const;

/** The signposts on the ladder, at the rank that opens each. */
const LANDMARKS: readonly { rank: number; unlock: UnlockId; label: string }[] =
  [
    { rank: RANK.private, unlock: "scrap", label: "Upgrades" },
    { rank: RANK.corporal, unlock: "decks", label: "Decks & Practice" },
    { rank: RANK.sergeant, unlock: "seasons", label: "Seasons" },
    { rank: RANK.sergeant, unlock: "factions", label: "A new faction" },
  ];

const GRADUATION_ID = `drill-${DRILL_COUNT - 1}`;

/** A node before its state is known. */
type Draft = Omit<PathNode, "state"> & {
  /** Set on landmarks: their state comes from the save, not the marker. */
  isEarned?: boolean;
};

/**
 * Settles each node's state from the marker's index and puts `commander`
 * on the node a win would reach (the marker's own when none is left).
 */
function settle(
  drafts: readonly Draft[],
  at: number,
  commander: CommanderId
): PathNode[] {
  const next = drafts.findIndex((d, i) => i > at && d.kind !== "landmark");
  const foeAt = next === -1 ? at : next;
  return drafts.map(({ isEarned, ...draft }, i) => {
    const state: PathNodeState =
      draft.kind === "landmark"
        ? isEarned
          ? "done"
          : "ahead"
        : i < at
          ? "done"
          : i === at
            ? "current"
            : "ahead";
    return i === foeAt ? { ...draft, state, commander } : { ...draft, state };
  });
}

function trainingPath(save: SaveData, faction: FactionId): Path {
  const lesson = nextDrill(save.drills);
  const drafts: Draft[] = [];
  let at = 0;
  for (let i = 0; i < LESSON_COUNT; i += 1) {
    for (const stage of stagesOf(i)) {
      if (i === lesson && stage === save.drills.stage) at = drafts.length;
      const isFirst = stage === "problem";
      drafts.push({
        id: isFirst ? `drill-${i}` : `drill-${i}-${stage}`,
        kind: isFirst ? "drill" : "star",
        label: isFirst
          ? drillName(i)
          : `${drillName(i)}, ${STAGE_NAMES[stage].toLowerCase()}`,
        ...(isFirst ? { number: i + 1 } : {}),
      });
    }
  }
  if (lesson >= LESSON_COUNT) at = drafts.length;
  drafts.push({
    id: GRADUATION_ID,
    kind: "graduation",
    label: drillName(LESSON_COUNT),
  });
  return {
    nodes: settle(drafts, at, drillCommander(lesson, faction)),
    at,
    stretch: "training",
    faction,
  };
}

/** The whole ladder as nodes, and the marker's index in it. */
function ladderLine(
  save: SaveData,
  faction: FactionId
): { drafts: Draft[]; at: number } {
  const ladder = save.career.ladders[faction];
  const drafts: Draft[] = [];
  if (isGraduated(save.drills)) {
    drafts.push({
      id: GRADUATION_ID,
      kind: "graduation",
      label: drillName(LESSON_COUNT),
    });
  }
  let at = 0;
  for (let rank = 0; rank <= TOP_RANK; rank += 1) {
    for (const landmark of LANDMARKS) {
      if (landmark.rank !== rank) continue;
      drafts.push({
        id: `landmark-${landmark.unlock}`,
        kind: "landmark",
        label: landmark.label,
        unlock: landmark.unlock,
        isEarned: hasUnlock(save, landmark.unlock),
      });
    }
    const name = rankName(rank);
    if (rank === ladder.rank && ladder.stars === 0) at = drafts.length;
    drafts.push({
      id: `rank-${rank}`,
      kind: "rank",
      label: name,
      rank,
      hardpoint: hardpointAt(rank).name,
    });
    for (let star = 1; star <= starsFor(rank); star += 1) {
      if (rank === ladder.rank && star === ladder.stars) at = drafts.length;
      drafts.push({
        id: `rank-${rank}-star-${star}`,
        kind: "star",
        label: `${name}, star ${star}`,
        rank,
      });
    }
  }
  return { drafts, at };
}

function rankedPath(save: SaveData, faction: FactionId): Path {
  const { drafts, at } = ladderLine(save, faction);
  const size = PATH_WINDOW.behind + PATH_WINDOW.ahead + 1;
  // A full window wherever it can be: near either end it slides inwards.
  const start = Math.max(
    0,
    Math.min(at - PATH_WINDOW.behind, drafts.length - size)
  );
  const end = Math.min(drafts.length, start + size);
  const nodes = settle(
    drafts,
    at,
    nextFoe(save.career, faction, save.vs)
  ).slice(start, end);
  return { nodes, at: at - start, stretch: "ranked", faction };
}

/**
 * Where `save` stands on the path, playing `faction` (the one it plays
 * ranked now by default; training is always your first faction's).
 */
export function pathOf(
  save: SaveData,
  faction: FactionId = activeFaction(save)
): Path {
  return isTrainingOver(save.drills)
    ? rankedPath(save, faction)
    : trainingPath(save, save.career.first ?? "brass");
}
