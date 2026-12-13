import { act, fireEvent, render, screen } from "@testing-library/react";
import Hardpoint from "../../Hardpoint";
import { resetHardpointSaveStore } from "../../useHardpointSave";
import { SAVE_KEY } from "@/lib/hardpoint/save";

interface Hooks {
  winBattle: () => void;
  loseBattle: () => void;
  takeReward: (index: number) => void;
  getRun: () => { phase: string; stage: number; deck: unknown[] } | null;
}

const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;

function stored() {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
}

beforeEach(() => {
  localStorage.clear();
  resetHardpointSaveStore();
});

describe("Hardpoint runs", () => {
  it("new run → ladder → battle saved as it goes", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    expect(screen.getByTestId("hp-ladder")).toBeInTheDocument();
    expect(screen.getByTestId("hp-node-0")).toHaveAttribute(
      "data-state",
      "current"
    );
    expect(screen.getByTestId("hp-node-5")).toHaveAttribute(
      "data-state",
      "locked"
    );
    fireEvent.click(screen.getByTestId("hp-fight"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().run.phase).toBe("battle");
    expect(stored().run.battle.round).toBe(1);
    expect(stored().runsStarted).toBe(1);
  });

  it("a win offers rewards; taking one returns to the ladder one rung up", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-reward")).toBeInTheDocument();
    const take = screen.getByTestId("hp-take-reward");
    expect(take).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-reward-0"));
    expect(take).toBeEnabled();
    fireEvent.click(take);
    expect(screen.getByTestId("hp-ladder")).toBeInTheDocument();
    expect(screen.getByTestId("hp-node-0")).toHaveAttribute(
      "data-state",
      "done"
    );
    expect(stored().run.stage).toBe(1);
  });

  it("resumes a saved run straight into it after a reload", () => {
    const first = render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fireEvent.click(screen.getByTestId("hp-fight"));
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
  });

  it("a loss shows the summary and records the best run", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    act(() => hooks().winBattle());
    act(() => hooks().takeReward(0));
    act(() => hooks().loseBattle());
    expect(screen.getByTestId("hp-summary")).toHaveAttribute(
      "data-result",
      "lost"
    );
    expect(screen.getByTestId("hp-best")).toHaveTextContent(/new best/i);
    expect(stored().best).toMatchObject({ won: false, battlesWon: 1 });
    fireEvent.click(screen.getByTestId("hp-summary-title"));
    expect(screen.getByTestId("hp-new-run")).toBeInTheDocument();
    expect(stored().run).toBeNull();
  });

  it("abandoning asks first", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fireEvent.click(screen.getByRole("button", { name: /title/i }));
    fireEvent.click(screen.getByTestId("hp-abandon"));
    fireEvent.click(screen.getByRole("button", { name: "Keep my run" }));
    expect(screen.getByTestId("hp-continue")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-abandon"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(screen.getByTestId("hp-new-run")).toBeInTheDocument();
    expect(stored().run).toBeNull();
  });

  it("beating all six is a victory", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    for (let i = 0; i < 5; i += 1) {
      act(() => hooks().winBattle());
      act(() => hooks().takeReward(0));
    }
    act(() => hooks().winBattle());
    expect(screen.getByTestId("hp-summary")).toHaveAttribute(
      "data-result",
      "won"
    );
    expect(screen.getByText("WARLORD DOWN")).toBeInTheDocument();
    expect(stored()).toMatchObject({ runsWon: 1, best: { won: true } });
  });

  it("shows the deck sheet", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fireEvent.click(screen.getByTestId("hp-view-deck"));
    expect(screen.getByTestId("hp-deck")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem", { name: /scout/i })).toHaveLength(3);
    fireEvent.click(screen.getByTestId("hp-deck-close"));
    expect(screen.queryByTestId("hp-deck")).toBeNull();
  });
});
