import { apply, legalActions } from "../../battle/engine";
import type { BattleState } from "../../battle/types";
import { hintLine, nextHint } from "../hints";
import { positionKey } from "../position";
import { PUZZLES, puzzleBattle, puzzleById } from "../puzzles";

const puzzle = puzzleById("o1");
const start = puzzleBattle(puzzle);
const line = hintLine(start, puzzle.solution);
const total = puzzle.solution.length;

/** A copy that is the same position but not the same object. */
const copyOf = (state: BattleState): BattleState =>
  JSON.parse(JSON.stringify(state));

/** A move off the line from `state`: one the solution doesn't take. */
function offLine(state: BattleState): BattleState {
  const onLine = new Set(line.map(positionKey));
  for (const action of legalActions(state)) {
    if (action.type === "end") continue;
    const next = apply(state, action).state;
    if (!onLine.has(positionKey(next))) return next;
  }
  throw new Error("No move off the line");
}

describe("hints a move at a time (0.94.0)", () => {
  it("the first move plays from the start where the player is", () => {
    const next = nextHint(line, puzzle.solution, 0, copyOf(start));
    expect(next).toMatchObject({ step: 1, total, at: 0, isReset: false });
    expect(next?.move).toEqual(puzzle.solution[0]);
    expect(next?.isLast).toBe(false);
  });

  it("then the next one, from the same position by value", () => {
    const now = copyOf(line[1]);
    const next = nextHint(line, puzzle.solution, 1, now);
    expect(next).toMatchObject({ step: 2, isReset: false });
    expect(next?.from).toBe(now);
    expect(next?.move).toEqual(puzzle.solution[1]);
  });

  it("goes back to where the hints left off when the board moved off", () => {
    const now = offLine(line[1]);
    const next = nextHint(line, puzzle.solution, 1, now);
    expect(next).toMatchObject({ step: 2, at: 1, isReset: true });
    expect(next?.from).toBe(line[1]);
    // Off the line from the start too: the first move starts again.
    const first = nextHint(line, puzzle.solution, 0, offLine(start));
    expect(first).toMatchObject({ step: 1, isReset: true });
    expect(first?.from).toBe(start);
  });

  it("carries on from the player's own moves along the line", () => {
    const next = nextHint(line, puzzle.solution, 1, copyOf(line[2]));
    expect(next).toMatchObject({ step: 3, isReset: false });
  });

  it("knows the last move, and that nothing is left after it", () => {
    const last = nextHint(line, puzzle.solution, total - 1, line[total - 1]);
    expect(last).toMatchObject({ step: total, isLast: true });
    expect(
      apply(line[total - 1], puzzle.solution[total - 1]).state.winner
    ).toBe("player");
    expect(nextHint(line, puzzle.solution, total, line[total])).toBeNull();
  });

  it.each(PUZZLES.map((p) => p.id))(
    "%s: a move at a time from the start wins on the last",
    (id) => {
      const p = puzzleById(id);
      const its = hintLine(puzzleBattle(p), p.solution);
      let now = its[0];
      for (let shown = 0; shown < p.solution.length; shown++) {
        const next = nextHint(its, p.solution, shown, now);
        expect(next).toMatchObject({ step: shown + 1, isReset: false });
        expect(next?.isLast).toBe(shown === p.solution.length - 1);
        now = apply(now, next!.move).state;
      }
      expect(now.winner).toBe("player");
    }
  );
});
