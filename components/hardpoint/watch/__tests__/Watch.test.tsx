import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { UNITS } from "@/lib/hardpoint/battle/cards";
import { isUnseen } from "@/lib/hardpoint/battle/view";
import { SAVE_KEY } from "@/lib/hardpoint/save";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import { watchOf } from "@/lib/hardpoint/watch/watch";
import { resetDuelStore } from "../../duel/duelStore";
import Hardpoint from "../../Hardpoint";
import { resetHardpointSaveStore } from "../../useHardpointSave";

type Hooks = {
  startBattle: (seed: number, commander?: string) => boolean;
  startRanked: (seed?: number) => boolean;
  startDraftRun: (faction?: string, seed?: number) => unknown;
  draftCards: () => unknown;
  startDraftBattle: () => boolean;
  startDrill: (i: number, seed: number, isCard: boolean) => boolean;
  startDuel: (seed?: number) => boolean;
  finishBattle: () => void;
  openDuels: () => void;
  getDuels: () => { foe: unknown };
  defeatScene: () => void;
};
const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;
const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY) ?? "{}");
const replay = () => within(screen.getByTestId("hp-watch"));
const click = (id: string) => fireEvent.click(replay().getByTestId(id));
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

/** To the result, past the fall and the last words. */
function toResult() {
  for (let i = 0; i < 12; i += 1) {
    wait(1500);
    const skip =
      screen.queryByTestId("hp-defeat-skip") ??
      screen.queryByTestId("hp-end-title");
    if (skip) fireEvent.click(skip);
  }
}

function open(start: () => void) {
  render(<Hardpoint />);
  act(start);
  act(() => hooks().finishBattle());
  toResult();
}

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  localStorage.setItem(SAVE_KEY, JSON.stringify(veteranSave()));
  resetHardpointSaveStore();
});
afterEach(() => jest.useRealTimers());

describe("Watch it back (0.98.0)", () => {
  it("steps through a battle and leaves the result and the save alone", () => {
    open(() => hooks().startBattle(3, "brix"));
    const before = localStorage.getItem(SAVE_KEY);
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "Round 1, your turn"
    );
    expect(replay().getByTestId("hp-watch-previous")).toBeDisabled();
    click("hp-watch-next");
    wait(1000);
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "After move 1"
    );
    click("hp-watch-next-turn");
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "Round 1, their turn"
    );
    // Not your turn: nothing to play on.
    expect(replay().getByTestId("hp-watch-play-on")).toBeDisabled();
    // To the very end, and nothing falls or speaks again.
    for (let i = 0; i < 60; i += 1) {
      const next = replay().getByTestId("hp-watch-next-turn");
      if ((next as HTMLButtonElement).disabled) break;
      fireEvent.click(next);
    }
    wait(5000);
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "Walker is down"
    );
    expect(replay().queryByTestId("hp-end")).toBeNull();
    expect(replay().queryByTestId("hp-defeat")).toBeNull();
    click("hp-watch-exit");
    expect(screen.queryByTestId("hp-watch")).toBeNull();
    expect(localStorage.getItem(SAVE_KEY)).toBe(before);
    // The result still does what it did.
    fireEvent.click(screen.getByTestId("hp-end-done"));
    expect(stored().match).toBeNull();
    const { wins, losses } = stored().stats;
    const was = veteranSave().stats;
    expect(wins + losses).toBe(was.wins + was.losses + 1);
  });

  it("plays on from your turn against the same opponent, for nothing", () => {
    open(() => hooks().startRanked(5));
    const before = localStorage.getItem(SAVE_KEY);
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    click("hp-watch-next-turn");
    click("hp-watch-next-turn");
    const at = screen.getByTestId("hp-watch").dataset.at;
    click("hp-watch-play-on");
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "Nothing here counts"
    );
    // Turn after turn with nothing done: they win it.
    for (let i = 0; i < 400; i += 1) {
      const end = replay().queryByTestId("hp-end-turn");
      if (end && !(end as HTMLButtonElement).disabled) fireEvent.click(end);
      wait(800);
      if (
        /went down/.test(
          replay().getByTestId("hp-watch-place").textContent ?? ""
        )
      )
        break;
    }
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "Your Walker went down"
    );
    expect(replay().queryByTestId("hp-end")).toBeNull();
    click("hp-sandbox-back");
    expect(screen.getByTestId("hp-watch").dataset.at).toBe(at);
    expect(replay().getByTestId("hp-watch-place")).toHaveTextContent(
      "Round 2, your turn"
    );
    expect(localStorage.getItem(SAVE_KEY)).toBe(before);
  });

  it("only looks: a tap on a ready card or mech plays nothing", () => {
    open(() => hooks().startBattle(3, "brix"));
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    const card = replay().getAllByTestId(/^hp-hand-/)[0];
    fireEvent.click(card);
    for (const slot of [0, 1, 2, 3, 4, 5])
      fireEvent.click(replay().getByTestId(`hp-slot-player-${slot}`));
    expect(replay().getAllByTestId(/^hp-hand-/)[0]).toBe(card);
    expect(replay().getByTestId("hp-info").textContent).toBe(
      "Tap anything to read it."
    );
  });

  it("keeps its keys from the result under it", () => {
    open(() => hooks().startBattle(3, "brix"));
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(screen.getByTestId("hp-watch").dataset.at).toBe("1");
    fireEvent.keyDown(document.body, { key: "ArrowLeft" });
    expect(screen.getByTestId("hp-watch").dataset.at).toBe("0");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByTestId("hp-watch")).toBeNull();
    expect(stored().match).not.toBeNull();
  });

  it("is there in the Scrapyard, and not in training or without moves", () => {
    open(() => {
      hooks().startDraftRun("brass", 2);
      hooks().draftCards();
      hooks().startDraftBattle();
    });
    const { run } = stored().draft;
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    click("hp-watch-play-on");
    click("hp-watch-exit");
    click("hp-watch-exit");
    expect(stored().draft.run).toEqual(run);
    // A staged end: its moves don't lead there.
    act(() => hooks().startBattle(3, "brix"));
    act(() => hooks().defeatScene());
    toResult();
    expect(screen.queryByTestId("hp-watch-back")).toBeNull();
    act(() => hooks().startDrill(0, 1, false));
    act(() => hooks().finishBattle());
    toResult();
    expect(screen.queryByTestId("hp-watch-back")).toBeNull();
  });

  it("watches a duel back, and the duel still counts once after", async () => {
    resetDuelStore();
    render(<Hardpoint />);
    act(() => hooks().openDuels());
    await act(() => jest.advanceTimersByTimeAsync(10_000));
    expect(hooks().getDuels().foe).not.toBeNull();
    act(() => {
      hooks().startDuel(4);
    });
    act(() => hooks().finishBattle());
    toResult();
    const record = localStorage.getItem("hardpoint:duels:v1");
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    click("hp-watch-play-on");
    click("hp-sandbox-back");
    click("hp-watch-exit");
    expect(localStorage.getItem("hardpoint:duels:v1")).toBe(record);
    fireEvent.click(screen.getByTestId("hp-end-done"));
    expect(localStorage.getItem("hardpoint:duels:v1")).not.toBe(record);
    expect(stored().match).toBeNull();
  });

  it("says nothing the player couldn't see at the time", () => {
    // The Quiet: face-down and unseen mechs all through.
    open(() => hooks().startBattle(3, "okoro"));
    const watch = watchOf(stored().match);
    fireEvent.click(screen.getByTestId("hp-watch-back"));
    let hidden = 0;
    let unseen = 0;
    for (let i = 0; i < 80; i += 1) {
      const at = Number(screen.getByTestId("hp-watch").dataset.at);
      const { battle } = watch!.positions[at];
      battle.sides.enemy.board.forEach((mech, slot) => {
        if (!mech || mech.revealed) return;
        hidden += 1;
        const cell = replay().getByTestId(`hp-slot-enemy-${slot}`);
        const said = `${cell.getAttribute("aria-label")} ${cell.textContent}`;
        expect(said).not.toContain(UNITS[mech.unit].name);
        expect(cell.innerHTML).not.toContain(`slot-${mech.unit}`);
        if (!isUnseen(mech)) return;
        // One face-down says its cost; an unseen one is an empty slot.
        unseen += 1;
        expect(said).toMatch(/empty/i);
        fireEvent.click(cell);
        expect(replay().getByTestId("hp-info").textContent).toBe(
          "Tap anything to read it."
        );
      });
      const next = replay().getByTestId("hp-watch-next-turn");
      if ((next as HTMLButtonElement).disabled) break;
      fireEvent.click(next);
    }
    expect(hidden).toBeGreaterThan(3);
    expect(unseen).toBeGreaterThan(0);
  });
});
