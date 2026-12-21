import { chooseAction } from "../../battle/ai";
import { UNITS, isArsenal, isCombo, unitsCosting } from "../../battle/cards";
import { apply, isLegal } from "../../battle/engine";
import { overdriveStatus } from "../../battle/overdrive";
import type { BattleState, CardId } from "../../battle/types";
import { publicView } from "../../battle/view";
import {
  ARM_LENGTH,
  LAST_PUZZLE,
  PUZZLES,
  PUZZLE_ARMS,
  PUZZLE_SETS,
  type PuzzleDef,
  armOf,
  middleOf,
  puzzleBattle,
  puzzleState,
  puzzlesBefore,
  setOf,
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

  it("its stored solution (the Hint's, 0.93.0) still wins", () => {
    let state = puzzleBattle(p);
    for (const action of p.solution) {
      // Every move legal where it is played, and nobody wins early.
      expect(state.winner).toBeNull();
      expect(isLegal(state, action)).toBe(true);
      state = apply(state, action).state;
    }
    expect(state.winner).toBe("player");
    // More than one move, so the first move alone gives nothing away.
    expect(p.solution.length).toBeGreaterThan(1);
    expect(p.hint.length).toBeGreaterThan(10);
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

describe("the second set (0.89.0)", () => {
  const cardsOf = (rows: PuzzleDef["yours"] | PuzzleDef["theirs"]) =>
    rows.flat().flatMap((c) => (c ? [typeof c === "string" ? c : c[0]] : []));

  it.each(setOf(2).map((p) => [p.name, p] as const))(
    "%s plays a combo card, one copy of each special at most",
    (_name, p) => {
      const yours: CardId[] = [...cardsOf(p.yours), ...p.hand];
      expect(yours.some(isCombo)).toBe(true);
      for (const rows of [yours, cardsOf(p.theirs)]) {
        const special = rows.filter(isArsenal);
        expect(new Set(special).size).toBe(special.length);
      }
    }
  );
});

describe("the map", () => {
  it("is two sets of four arms and a middle, each arm its faction's", () => {
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length);
    for (const set of PUZZLE_SETS) {
      expect(setOf(set)).toHaveLength(PUZZLE_ARMS.length * ARM_LENGTH + 1);
      for (const faction of PUZZLE_ARMS) {
        for (const p of armOf(faction, set)) expect(p.faction).toBe(faction);
      }
    }
    // The first set's ids never change: saves hold them.
    expect(setOf(1).map((p) => p.id)).toEqual([
      ..."b1 b2 b3 b4 r1 r2 r3 r4 q1 q2 q3 q4 o1 o2 o3 o4 z1".split(" "),
    ]);
    expect(LAST_PUZZLE).toBe("z1");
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

  it("opens a second-set arm once the same arm of the first is done", () => {
    const firstArm = armOf("overwatch", 1);
    const [start, next] = armOf("overwatch", 2);
    const armDone = firstArm.map((p) => p.id);
    expect(puzzleState(start.id, armDone.slice(0, -1))).toBe("shut");
    expect(puzzleState(start.id, armDone)).toBe("open");
    expect(puzzleState(next.id, armDone)).toBe("shut");
    // Someone who has solved the whole first set has four open at once.
    const all = setOf(1).map((p) => p.id);
    const open = setOf(2).filter((p) => puzzleState(p.id, all) === "open");
    expect(open.map((p) => p.faction)).toEqual(PUZZLE_ARMS);
    const middle = middleOf(2);
    expect(puzzlesBefore(middle)).toEqual(
      PUZZLE_ARMS.map((f) => armOf(f, 2)[ARM_LENGTH - 1].id)
    );
  });
});
