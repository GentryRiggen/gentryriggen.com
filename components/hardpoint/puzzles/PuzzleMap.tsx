import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import {
  LAST_PUZZLE,
  PUZZLES,
  PUZZLE_ARMS,
  type PuzzleDef,
  type PuzzleState,
  armOf,
  puzzleById,
  puzzleState,
  puzzlesBefore,
} from "@/lib/hardpoint/puzzles/puzzles";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import FactionEmblem from "../faction/FactionEmblem";
import { NEON_TEXT, SIDE_NEON } from "../faction/factionStyle";
import { FOCUS, MUTED } from "../menu/look";
import ScreenHeader from "../menu/ScreenHeader";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";

interface PuzzleMapProps {
  /** The ids solved. */
  solved: readonly string[];
  /** The one just solved, so what it opened can arrive. */
  justSolved?: string | null;
  onPick: (id: string) => void;
  onBack: () => void;
}

interface Place {
  /** Its middle, as a share of the map (the wires). */
  x: number;
  y: number;
  /** The same place, for its tile. */
  at: string;
}

/** Each arm from its corner in. A name hangs under its tile, so the low
 * arms sit a little higher than the mirror of the top ones. */
const ARMS: Readonly<Record<FactionId, readonly Place[]>> = {
  brass: [
    { x: 13, y: 8, at: "top-[8%] left-[13%]" },
    { x: 36, y: 17, at: "top-[17%] left-[36%]" },
    { x: 13, y: 28, at: "top-[28%] left-[13%]" },
    { x: 28, y: 40, at: "top-[40%] left-[28%]" },
  ],
  rattlers: [
    { x: 87, y: 8, at: "top-[8%] left-[87%]" },
    { x: 64, y: 17, at: "top-[17%] left-[64%]" },
    { x: 87, y: 28, at: "top-[28%] left-[87%]" },
    { x: 72, y: 40, at: "top-[40%] left-[72%]" },
  ],
  quiet: [
    { x: 13, y: 89, at: "top-[89%] left-[13%]" },
    { x: 36, y: 80, at: "top-[80%] left-[36%]" },
    { x: 13, y: 69, at: "top-[69%] left-[13%]" },
    { x: 28, y: 57, at: "top-[57%] left-[28%]" },
  ],
  overwatch: [
    { x: 87, y: 89, at: "top-[89%] left-[87%]" },
    { x: 64, y: 80, at: "top-[80%] left-[64%]" },
    { x: 87, y: 69, at: "top-[69%] left-[87%]" },
    { x: 72, y: 57, at: "top-[57%] left-[72%]" },
  ],
};

const MIDDLE: Place = { x: 50, y: 48.5, at: "top-[48.5%] left-1/2" };

function placeOf(puzzle: PuzzleDef): Place {
  return puzzle.id === LAST_PUZZLE
    ? MIDDLE
    : ARMS[puzzle.faction][armOf(puzzle.faction).indexOf(puzzle)];
}

const SPOKEN: Record<PuzzleState, string> = {
  solved: "solved",
  open: "not solved yet",
  shut: "locked",
};

/**
 * The puzzle map (0.34.0): four arms, one a faction, meeting at the last
 * puzzle in the middle. A solved one shows its commander beaten and lights
 * the wire to the next; one still shut is only an empty frame. A phone on
 * its side scrolls it.
 */
export default function PuzzleMap({
  solved,
  justSolved = null,
  onPick,
  onBack,
}: PuzzleMapProps) {
  return (
    <main
      data-testid="hp-puzzles"
      className={`flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex min-h-full w-full max-w-5xl flex-col gap-2">
        <ScreenHeader title="Puzzles" onBack={onBack}>
          <p
            data-testid="hp-puzzles-solved"
            aria-label={`${solved.length} of ${PUZZLES.length} solved`}
            className={`${DISPLAY} text-2xl leading-none font-semibold tabular-nums md:text-4xl ${MUTED}`}
          >
            <span className="text-white">{solved.length}</span>/{PUZZLES.length}
          </p>
        </ScreenHeader>
        <div className="relative min-h-[35rem] flex-1 shrink-0">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {PUZZLES.flatMap((puzzle) =>
              puzzlesBefore(puzzle.id).map((from) => (
                <Wire
                  key={`${from}-${puzzle.id}`}
                  from={puzzleById(from)}
                  to={puzzle}
                  isLit={solved.includes(from)}
                  isNew={from === justSolved}
                />
              ))
            )}
          </svg>
          {PUZZLE_ARMS.flatMap((faction) => armOf(faction))
            .concat(puzzleById(LAST_PUZZLE))
            .map((puzzle) => (
              <PuzzleNode
                key={puzzle.id}
                puzzle={puzzle}
                state={puzzleState(puzzle.id, solved)}
                isNew={
                  justSolved !== null &&
                  (puzzle.id === justSolved ||
                    puzzlesBefore(puzzle.id).includes(justSolved))
                }
                onPick={onPick}
              />
            ))}
        </div>
      </div>
    </main>
  );
}

interface WireProps {
  from: PuzzleDef;
  to: PuzzleDef;
  isLit: boolean;
  isNew: boolean;
}

/** The line from one puzzle to the next: dark until the first is solved. */
function Wire({ from, to, isLit, isNew }: WireProps) {
  const a = placeOf(from);
  const b = placeOf(to);
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      vectorEffect="non-scaling-stroke"
      strokeWidth={isLit ? 2.5 : 1.5}
      className={
        isLit
          ? `${SIDE_NEON[from.faction]} stroke-[var(--hp-neon,#f2c14e)] ${isNew ? "hp-fade" : ""}`
          : "stroke-[#2a303a]"
      }
    />
  );
}

interface PuzzleNodeProps {
  puzzle: PuzzleDef;
  state: PuzzleState;
  /** Just solved, or just opened by it: it arrives. */
  isNew: boolean;
  onPick: (id: string) => void;
}

/** A puzzle on the map: whose Walker it is, and who you bring it down as. */
function PuzzleNode({ puzzle, state, isNew, onPick }: PuzzleNodeProps) {
  const isLast = puzzle.id === LAST_PUZZLE;
  const commander = commanderById(puzzle.commander);
  const size = isLast
    ? "size-[4.5rem] md:size-32 [@media(max-height:700px)]:size-16"
    : "size-14 md:size-20 [@media(max-height:700px)]:size-12";
  return (
    <button
      type="button"
      data-testid={`hp-puzzle-${puzzle.id}`}
      data-state={state}
      disabled={state === "shut"}
      aria-label={
        state === "shut"
          ? "Locked puzzle"
          : `${puzzle.name}: ${FACTIONS[puzzle.faction].name} against ${surnameOf(commander)}, ${SPOKEN[state]}`
      }
      onClick={() => onPick(puzzle.id)}
      className={`group absolute ${placeOf(puzzle).at} -translate-x-1/2 -translate-y-1/2 touch-manipulation rounded-[6px] ${FOCUS} ${SIDE_NEON[puzzle.faction]}`}
    >
      <span
        className={`relative block ${size} ${isNew && state !== "shut" ? "hp-land" : ""}`}
      >
        <span
          className={`absolute inset-0 overflow-hidden rounded-[6px] border-2 bg-[#0b1118] ${
            state === "solved"
              ? "border-[var(--hp-neon,#f2c14e)]"
              : state === "open"
                ? "border-white group-active:border-[var(--hp-neon,#f2c14e)]"
                : "border-white/15"
          }`}
        >
          {state !== "shut" && (
            <Portrait
              id={puzzle.commander}
              expression={state === "solved" ? "defeated" : "smug"}
              // Close in on the face: the tile is small.
              className={`${PORTRAIT_FILL} origin-[50%_42%] scale-[1.45] ${
                state === "solved" ? "brightness-[2]" : "brightness-150"
              }`}
            />
          )}
        </span>
        <span
          className={`absolute -right-2 -bottom-2 flex size-6 items-center justify-center rounded-[4px] bg-[#0b1118] md:size-8 ${
            state === "shut" ? "text-white/25" : NEON_TEXT
          }`}
        >
          <FactionEmblem
            faction={puzzle.faction}
            className="size-5 md:size-7"
          />
        </span>
      </span>
      {state !== "shut" && (
        <span
          className={`${DISPLAY} pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 bg-[#0b1118] px-1 py-0.5 text-[15px] leading-none font-semibold whitespace-nowrap md:text-xl ${
            state === "solved" ? MUTED : "text-white"
          }`}
        >
          {puzzle.name}
        </span>
      )}
    </button>
  );
}
