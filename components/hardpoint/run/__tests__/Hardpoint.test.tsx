import { act, fireEvent, render, screen } from "@testing-library/react";
import Hardpoint from "../../Hardpoint";
import { resetHardpointSaveStore } from "../../useHardpointSave";
import { ladderRun } from "@/lib/hardpoint/run/testing/runs";
import type { RunState } from "@/lib/hardpoint/run/types";
import { SAVE_KEY, emptySave } from "@/lib/hardpoint/save";
import { LOCK_KEY } from "@/lib/hardpoint/tabLock";

let mockUpdateReady = false;
jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: mockUpdateReady, update: () => {} }),
}));

interface Hooks {
  winBattle: () => void;
  loseBattle: () => void;
  takeReward: (index: number) => void;
  takeModule: (index?: number) => void;
  advance: (rows: number) => void;
  setRun: (run: RunState | null) => void;
  getRun: () => RunState | null;
}

const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;

function stored() {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
}

beforeEach(() => {
  resetHardpointSaveStore();
  localStorage.clear();
  mockUpdateReady = false;
});

/** Another tab's fresh heartbeat. */
function otherTabLock() {
  localStorage.setItem(
    LOCK_KEY,
    JSON.stringify({ id: "other-tab", at: Date.now() })
  );
}

/** A new run opens on the starter module pick: fit the first offer. */
function fitStarter() {
  fireEvent.click(screen.getByTestId("hp-module-offer-0"));
  fireEvent.click(screen.getByTestId("hp-take-module"));
}

/** On the map, takes the first stop on the bottom row (always a battle). */
function goFight() {
  fireEvent.click(screen.getByTestId("hp-map-node-0-0"));
  fireEvent.click(screen.getByTestId("hp-go"));
}

describe("Hardpoint runs", () => {
  it("new run → map → battle saved as it goes", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    expect(screen.getByTestId("hp-map-node-0-0")).toHaveAttribute(
      "data-state",
      "reachable"
    );
    expect(screen.getByTestId("hp-map-node-5-0")).toHaveAttribute(
      "data-state",
      "ahead"
    );
    // Nothing to confirm until a stop is tapped; tapping it shows what it is.
    expect(screen.getByTestId("hp-go")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-map-node-0-0"));
    expect(screen.getByTestId("hp-node-preview")).toHaveTextContent(
      "Sergeant Brix"
    );
    expect(screen.getByTestId("hp-go")).toHaveTextContent(
      "Fight Sergeant Brix"
    );
    // The boss can be read from afar, but not gone to.
    fireEvent.click(screen.getByTestId("hp-map-node-5-0"));
    expect(screen.getByTestId("hp-node-preview")).toHaveTextContent(
      /Warlord Kessra.*Out of reach/
    );
    expect(screen.getByTestId("hp-go")).toBeDisabled();
    goFight();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().run.phase).toBe("battle");
    expect(stored().run.battle.round).toBe(1);
    expect(stored().runsStarted).toBe(1);
  });

  it("a win offers rewards; taking one returns to the map one row up", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-reward")).toBeInTheDocument();
    const take = screen.getByTestId("hp-take-reward");
    expect(take).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-reward-0"));
    expect(take).toBeEnabled();
    fireEvent.click(take);
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    expect(screen.getByTestId("hp-map-node-0-0")).toHaveAttribute(
      "data-state",
      "current"
    );
    expect(stored().run.stage).toBe(1);
    expect(stored().run.path).toEqual([0]);
  });

  it("resumes a saved run straight into it after a reload", () => {
    const first = render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    goFight();
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
  });

  it("a loss shows the summary and records the best run", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    act(() => hooks().winBattle());
    act(() => hooks().takeReward(0));
    act(() => hooks().loseBattle());
    expect(screen.getByTestId("hp-summary")).toHaveAttribute(
      "data-result",
      "lost"
    );
    expect(screen.getByTestId("hp-best")).toHaveTextContent(/new best/i);
    expect(stored().best).toMatchObject({ won: false, battlesWon: 1, rows: 1 });
    fireEvent.click(screen.getByTestId("hp-summary-title"));
    expect(screen.getByTestId("hp-new-run")).toBeInTheDocument();
    expect(stored().run).toBeNull();
  });

  it("abandoning asks first", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    fireEvent.click(screen.getByRole("button", { name: /title/i }));
    fireEvent.click(screen.getByTestId("hp-abandon"));
    fireEvent.click(screen.getByRole("button", { name: "Keep my run" }));
    expect(screen.getByTestId("hp-continue")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-abandon"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(screen.getByTestId("hp-new-run")).toBeInTheDocument();
    expect(stored().run).toBeNull();
  });

  it("beating the Warlord at the top of the map is a victory", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    act(() => hooks().advance(5));
    expect(screen.getByTestId("hp-map-node-5-0")).toHaveAttribute(
      "data-state",
      "reachable"
    );
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-summary")).toHaveAttribute(
      "data-result",
      "won"
    );
    expect(screen.getByText("WARLORD DOWN")).toBeInTheDocument();
    expect(stored()).toMatchObject({ runsWon: 1, best: { won: true } });
  });

  it("a new run opens on a pick of 2 modules; the one fitted shows on the ladder", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    expect(screen.getByTestId("hp-module-pick")).toHaveAttribute(
      "data-start",
      "true"
    );
    expect(screen.queryByTestId("hp-module-offer-2")).toBeNull();
    const take = screen.getByTestId("hp-take-module");
    expect(take).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-module-offer-1"));
    fireEvent.click(take);
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    const fitted = stored().run.modules;
    expect(fitted).toHaveLength(1);
    fireEvent.click(screen.getByTestId(`hp-modules-${fitted[0]}`));
    expect(screen.getByTestId("hp-module-read")).toHaveTextContent(":");
  });

  it("marks the elite fights, and beating one offers a module after the reward", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    const map = hooks().getRun()!.map;
    map.rows.forEach((row, r) =>
      row.forEach((node, i) =>
        expect(screen.getByTestId(`hp-map-node-${r}-${i}`)).toHaveAttribute(
          "data-elite",
          String(node.kind === "elite")
        )
      )
    );
    // On the 0.10.0 ladder, row 2 is an elite.
    act(() => hooks().setRun(ladderRun(5)));
    act(() => hooks().winBattle());
    act(() => hooks().takeReward(0));
    // Brix isn't elite: straight back to the map.
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    act(() => hooks().winBattle());
    act(() => hooks().takeReward(0));
    expect(screen.getByTestId("hp-module-pick")).toHaveAttribute(
      "data-start",
      "false"
    );
    expect(screen.getByTestId("hp-module-offer-2")).toBeInTheDocument();
    fitStarter();
    expect(stored().run.modules).toHaveLength(1);
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
  });

  it("shows the deck sheet", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    fireEvent.click(screen.getByTestId("hp-view-deck"));
    expect(screen.getByTestId("hp-deck")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem", { name: /scout/i })).toHaveLength(3);
    fireEvent.click(screen.getByTestId("hp-deck-close"));
    expect(screen.queryByTestId("hp-deck")).toBeNull();
  });
});

describe("Hardpoint in two tabs", () => {
  it("shows 'open in another tab' while another tab plays, and Play here takes over", () => {
    const save = { ...emptySave(), runsStarted: 1, run: ladderRun(4) };
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    otherTabLock();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-tab-locked")).toHaveTextContent(
      "Hardpoint is open in another tab"
    );
    expect(screen.queryByTestId("hp-new-run")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-play-here"));
    expect(screen.queryByTestId("hp-tab-locked")).toBeNull();
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(LOCK_KEY)!).id).not.toBe(
      "other-tab"
    );
  });

  it("locks itself, without writing, when another tab takes over mid-run", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    const before = localStorage.getItem(SAVE_KEY);
    otherTabLock();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: LOCK_KEY }));
    });
    expect(screen.getByTestId("hp-tab-locked")).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(localStorage.getItem(SAVE_KEY)).toBe(before);
  });

  it("a stale tab adopts newer progress instead of writing over it", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    // Another tab (say, after this one's lock went stale while hidden)
    // moved on: a different run, further along.
    const newer = {
      ...emptySave(),
      runsStarted: 5,
      run: { ...ladderRun(77), stage: 2, path: [0, 0] },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(newer));
    // This tab's next move must not clobber it.
    goFight();
    expect(stored()).toEqual(newer);
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    expect(screen.getByTestId("hp-map-node-2-0")).toHaveAttribute(
      "data-state",
      "reachable"
    );
  });
});

describe("Hardpoint save notices", () => {
  it("says calmly on the title when a save had to start fresh", () => {
    localStorage.setItem(
      SAVE_KEY,
      '{"v":1,"best":{"won":false,"battlesWon":3,"mechsDestroyed":8},"run":{"seed'
    );
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      "Your save couldn't be read, so it started fresh. Your best run was kept."
    );
    expect(screen.getByTestId("hp-title-best")).toHaveTextContent(
      "row 3 of 6 cleared"
    );
  });

  it("says so when progress can't be written", () => {
    render(<Hardpoint />);
    const setItem = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    fireEvent.click(screen.getByTestId("hp-quick"));
    setItem.mockRestore();
    expect(screen.getByTestId("hp-save-notice")).toHaveTextContent(
      /can't be saved right now/
    );
    // A later write that works clears it.
    fireEvent.click(screen.getByTestId("hp-quick"));
    expect(screen.queryByTestId("hp-save-notice")).toBeNull();
  });
});

describe("the update pill", () => {
  it("waits while the How to play guide is open", () => {
    mockUpdateReady = true;
    render(<Hardpoint />);
    expect(screen.getByTestId("hardpoint-update")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    expect(screen.getByTestId("hp-howto")).toBeInTheDocument();
    expect(screen.queryByTestId("hardpoint-update")).toBeNull();
  });
});
