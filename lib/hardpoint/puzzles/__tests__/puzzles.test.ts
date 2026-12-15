import { chooseAction } from "../../battle/ai";
import { UNITS, unitsCosting } from "../../battle/cards";
import { apply } from "../../battle/engine";
import { overdriveStatus } from "../../battle/overdrive";
import type { BattleState } from "../../battle/types";
import { publicView } from "../../battle/view";
import {
  ARM_LENGTH,
  LAST_PUZZLE,
  PUZZLES,
  PUZZLE_ARMS,
  armOf,
  puzzleBattle,
  puzzleState,
  puzzlesBefore,
} from "../puzzles";
import { solvePuzzle } from "../solve";

/** The plain AI's turn: what "hit the hardest thing you can" does. */
function greedy(start: BattleState): BattleState {
  let state = start;
  while (!state.winner) {
    const action = chooseAction(publicView(state, "player"));
    if (action.type === "end") break;
    state = apply(state, action).state;
  }
  return state;
}

describe.each(PUZZLES.map((p) => [p.name, p] as const))("%s", (_name, p) => {
  it("can be won this turn, and only just", () => {
    const start = puzzleBattle(p);
    expect(start.winner).toBeNull();
    expect(start.active).toBe("player");
    const solution = solvePuzzle(start);
    expect(solution).not.toBeNull();
    // It plays out through the rules, not only in the search.
    const end = (solution ?? []).reduce((s, a) => apply(s, a).state, start);
    expect(end.winner).toBe("player");
    // One more hull and nothing would do it: no damage to spare.
    const harder = puzzleBattle({ ...p, walker: p.walker + 1 });
    expect(solvePuzzle(harder)).toBeNull();
  });

  it("is too much for the plain AI", () => {
    expect(greedy(puzzleBattle(p)).winner).toBeNull();
  });

  it("hides nothing you can't work out", () => {
    const { sides } = puzzleBattle(p);
    sides.enemy.board.forEach((mech, slot) => {
      if (!mech || mech.revealed) return;
      // Whatever its cost says it could be, there is a way through.
      for (const unit of unitsCosting(UNITS[mech.unit].cost, p.foe)) {
        const start = puzzleBattle(p);
        const { atk, hull } = UNITS[unit];
        start.sides.enemy.board[slot] = {
          ...mech,
          unit,
          atk,
          hull,
          maxHull: hull,
        };
        expect([unit, solvePuzzle(start) !== null]).toEqual([unit, true]);
      }
    });
    expect(overdriveStatus(sides.player)).toBe(
      p.hasOverdrive ? "ready" : "off"
    );
  });
});

describe("the map", () => {
  it("is four arms and a middle, each arm its faction's", () => {
    expect(PUZZLES).toHaveLength(PUZZLE_ARMS.length * ARM_LENGTH + 1);
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length);
    for (const faction of PUZZLE_ARMS) {
      for (const p of armOf(faction)) expect(p.faction).toBe(faction);
    }
  });

  it("opens along each arm, and the middle once all four are done", () => {
    const [first, second] = armOf("quiet");
    expect(puzzleState(first.id, [])).toBe("open");
    expect(puzzleState(second.id, [])).toBe("shut");
    expect(puzzleState(second.id, [first.id])).toBe("open");
    expect(puzzleState(first.id, [first.id])).toBe("solved");
    const ends = puzzlesBefore(LAST_PUZZLE);
    expect(ends).toHaveLength(4);
    expect(puzzleState(LAST_PUZZLE, ends.slice(1))).toBe("shut");
    expect(puzzleState(LAST_PUZZLE, ends)).toBe("open");
  });
});
