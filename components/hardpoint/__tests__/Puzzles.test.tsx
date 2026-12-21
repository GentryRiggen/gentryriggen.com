import { act, fireEvent, render, screen } from "@testing-library/react";
import { apply } from "@/lib/hardpoint/battle/engine";
import type { Action, BattleState } from "@/lib/hardpoint/battle/types";
import {
  PUZZLES,
  puzzleBattle,
  puzzleById,
} from "@/lib/hardpoint/puzzles/puzzles";
import { solvePuzzle } from "@/lib/hardpoint/puzzles/solve";
import { SAVE_KEY } from "@/lib/hardpoint/save";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import Hardpoint from "../Hardpoint";
import { resetHardpointSaveStore } from "../useHardpointSave";

const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY) ?? "{}");

/** Plays attacks and gun shots by tapping, as a player would. */
function tap(action: Action) {
  if (action.type === "gun") {
    click("hp-walker-player");
    click(`hp-slot-enemy-${action.slot}`);
  } else if (action.type === "attack") {
    click(`hp-slot-player-${action.from}`);
    click(
      action.target.kind === "walker"
        ? "hp-walker-enemy"
        : `hp-slot-enemy-${action.target.slot}`
    );
  } else {
    throw new Error(`Not in this puzzle: ${action.type}`);
  }
}

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  localStorage.setItem(SAVE_KEY, JSON.stringify(veteranSave()));
  resetHardpointSaveStore();
});
afterEach(() => jest.useRealTimers());

describe("the puzzles (0.35.0)", () => {
  it("solving one from the map keeps it and opens the next", () => {
    render(<Hardpoint />);
    click("hp-puzzles-open");
    expect(screen.getByTestId("hp-puzzle-o2")).toBeDisabled();
    click("hp-puzzle-o1");
    expect(screen.queryByTestId("hp-end-turn")).toBeNull();

    const start = puzzleBattle(puzzleById("o1"));
    let state = start;
    for (const action of solvePuzzle(start) ?? []) {
      tap(action);
      state = apply(state, action).state;
      act(() => jest.advanceTimersByTime(1000));
    }
    expect(state.winner).toBe("player");
    expect(stored().puzzles).toEqual(["o1"]);
    // It counted nowhere else.
    expect(stored().stats).toEqual(veteranSave().stats);
    expect(stored().match).toBeNull();

    act(() => jest.advanceTimersByTime(5000));
    // Then the Walker falls; there is nothing to draw on here, so at once.
    expect(screen.getByTestId("hp-fall")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(10);
    });
    click("hp-end-done");
    expect(screen.getByTestId("hp-puzzle-o1")).toHaveAttribute(
      "data-state",
      "solved"
    );
    expect(screen.getByTestId("hp-puzzle-o2")).toBeEnabled();
  });

  it("starts over as it was, and leaves for the map unsolved", () => {
    render(<Hardpoint />);
    click("hp-puzzles-open");
    click("hp-puzzle-o1");
    expect(screen.getByTestId("hp-puzzle-reset")).toBeDisabled();
    // The Spotter shoots the wrecker: not enough, and one shot gone.
    tap({ type: "attack", from: 0, target: { kind: "mech", slot: 0 } });
    act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByTestId("hp-puzzle-reset")).toBeEnabled();
    click("hp-puzzle-reset");
    expect(screen.getByTestId("hp-puzzle-reset")).toBeDisabled();
    click("hp-puzzle-exit");
    expect(screen.getByTestId("hp-puzzles-solved")).toHaveTextContent(
      `0/${PUZZLES.filter((p) => p.set === 1).length}`
    );
    expect(stored().puzzles).toEqual([]);
  });

  it("takes back one move at a time, exactly as it was (0.89.0)", () => {
    let now: BattleState | null = null;
    render(<Hardpoint />);
    click("hp-puzzles-open");
    click("hp-puzzle-o1");
    const hooks = (
      window as unknown as { __hardpoint: { getPuzzle: () => BattleState } }
    ).__hardpoint;
    const start = hooks.getPuzzle();
    expect(screen.getByTestId("hp-puzzle-undo")).toBeDisabled();
    const [first, second] = solvePuzzle(puzzleBattle(puzzleById("o1"))) ?? [];
    tap(first);
    act(() => jest.advanceTimersByTime(1000));
    const afterFirst = hooks.getPuzzle();
    tap(second);
    act(() => jest.advanceTimersByTime(1000));
    expect(hooks.getPuzzle()).not.toEqual(afterFirst);

    click("hp-puzzle-undo");
    now = hooks.getPuzzle();
    expect(now).toEqual(afterFirst);
    click("hp-puzzle-undo");
    expect(hooks.getPuzzle()).toEqual(start);
    expect(screen.getByTestId("hp-puzzle-undo")).toBeDisabled();
    expect(screen.getByTestId("hp-puzzle-reset")).toBeDisabled();

    // And the whole way through again from there still wins.
    let state = start;
    for (const action of solvePuzzle(start) ?? []) {
      tap(action);
      state = apply(state, action).state;
      act(() => jest.advanceTimersByTime(1000));
    }
    expect(state.winner).toBe("player");
    expect(stored().puzzles).toEqual(["o1"]);
  });

  it("hints in three taps, and watching it doesn't solve it (0.93.0)", () => {
    render(<Hardpoint />);
    click("hp-puzzles-open");
    click("hp-puzzle-o1");
    const hooks = (
      window as unknown as { __hardpoint: { getPuzzle: () => BattleState } }
    ).__hardpoint;
    const puzzle = puzzleById("o1");
    const start = puzzleBattle(puzzle);
    // A move of the player's own first: the first move starts from scratch.
    tap({ type: "attack", from: 0, target: { kind: "mech", slot: 0 } });
    act(() => jest.advanceTimersByTime(1000));

    // One: the nudge, in words.
    click("hp-puzzle-hint");
    expect(screen.getByTestId("hp-hint-text")).toHaveTextContent(puzzle.hint);
    // Two: the first move, played on the board from the start.
    click("hp-hint-first");
    expect(screen.queryByTestId("hp-hint-sheet")).toBeNull();
    for (let i = 0; i < 10; i++) act(() => jest.advanceTimersByTime(1000));
    expect(hooks.getPuzzle()).toEqual(apply(start, puzzle.solution[0]).state);
    expect(screen.queryByTestId("hp-hint-playing")).toBeNull();
    // It can be taken back like any move.
    expect(screen.getByTestId("hp-puzzle-undo")).toBeEnabled();

    // Three: the whole of it, then the start again, unsolved.
    click("hp-puzzle-hint");
    click("hp-hint-whole");
    expect(screen.getByTestId("hp-hint-playing")).toBeInTheDocument();
    for (let i = 0; i < 20; i++) act(() => jest.advanceTimersByTime(1000));
    expect(screen.queryByTestId("hp-hint-playing")).toBeNull();
    expect(hooks.getPuzzle()).toEqual(start);
    expect(screen.getByTestId("hp-info")).toHaveTextContent("Now you do it.");
    expect(screen.queryByTestId("hp-fall")).toBeNull();
    expect(stored().puzzles).toEqual([]);

    // Then the player does it, and that counts.
    let state = start;
    for (const action of puzzle.solution) {
      tap(action);
      state = apply(state, action).state;
      act(() => jest.advanceTimersByTime(1000));
    }
    expect(state.winner).toBe("player");
    expect(stored().puzzles).toEqual(["o1"]);
  });

  it("hints a move at a time, from where they left off (0.94.0)", () => {
    render(<Hardpoint />);
    click("hp-puzzles-open");
    click("hp-puzzle-o1");
    const hooks = (
      window as unknown as { __hardpoint: { getPuzzle: () => BattleState } }
    ).__hardpoint;
    const puzzle = puzzleById("o1");
    const total = puzzle.solution.length;
    const line = [puzzleBattle(puzzle)];
    for (const move of puzzle.solution) {
      line.push(apply(line[line.length - 1], move).state);
    }
    const settle = () => {
      for (let i = 0; i < 10; i++) act(() => jest.advanceTimersByTime(1000));
    };

    click("hp-puzzle-hint");
    expect(screen.queryByTestId("hp-hint-whole")).toBeNull();
    expect(screen.getByTestId("hp-hint-step")).toHaveTextContent(
      `Move 1 of ${total}`
    );
    click("hp-hint-first");
    settle();
    expect(hooks.getPuzzle()).toEqual(line[1]);

    // Move two, straight on from here.
    click("hp-puzzle-hint");
    expect(screen.getByTestId("hp-hint-whole")).toBeInTheDocument();
    expect(screen.getByTestId("hp-hint-step")).toHaveTextContent(
      `Move 2 of ${total}, played on the board.`
    );
    click("hp-hint-next");
    settle();
    expect(hooks.getPuzzle()).toEqual(line[2]);
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      `Move 2 of ${total}.`
    );

    // A move of the player's own, off the line: back to move two's end.
    click("hp-puzzle-undo");
    click("hp-puzzle-undo");
    tap({ type: "attack", from: 0, target: { kind: "mech", slot: 0 } });
    act(() => jest.advanceTimersByTime(1000));
    click("hp-puzzle-hint");
    expect(screen.getByTestId("hp-hint-step")).toHaveTextContent(
      "From where the hints left off."
    );
    click("hp-hint-next");
    settle();
    expect(hooks.getPuzzle()).toEqual(line[3]);
    // The line's moves can be taken back like any.
    click("hp-puzzle-undo");
    expect(hooks.getPuzzle()).toEqual(line[2]);
    // Behind where the hints are: back to move three's end for move four.
    click("hp-puzzle-hint");
    expect(screen.getByTestId("hp-hint-step")).toHaveTextContent(
      `Move 4 of ${total}. From where the hints left off.`
    );
    click("hp-hint-next");
    settle();
    expect(hooks.getPuzzle()).toEqual(line[4]);

    // Every move to the last: it wins on screen, but only watched.
    for (let step = 5; step <= total; step++) {
      click("hp-puzzle-hint");
      expect(screen.getByTestId("hp-hint-step")).toHaveTextContent(
        `Move ${step} of ${total}`
      );
      click("hp-hint-next");
      settle();
    }
    expect(hooks.getPuzzle()).toEqual(line[0]);
    expect(screen.getByTestId("hp-info")).toHaveTextContent("Now you do it.");
    expect(screen.queryByTestId("hp-fall")).toBeNull();
    expect(stored().puzzles).toEqual([]);
  });

  it("a move or two of help, then the rest yourself, counts (0.94.0)", () => {
    render(<Hardpoint />);
    click("hp-puzzles-open");
    click("hp-puzzle-o1");
    const puzzle = puzzleById("o1");
    let state = puzzleBattle(puzzle);
    click("hp-puzzle-hint");
    click("hp-hint-first");
    for (let i = 0; i < 10; i++) act(() => jest.advanceTimersByTime(1000));
    state = apply(state, puzzle.solution[0]).state;
    for (const action of puzzle.solution.slice(1)) {
      tap(action);
      state = apply(state, action).state;
      act(() => jest.advanceTimersByTime(1000));
    }
    expect(state.winner).toBe("player");
    expect(stored().puzzles).toEqual(["o1"]);
  });
});
