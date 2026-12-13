import { act, fireEvent, render, screen } from "@testing-library/react";
import type { EventId } from "@/lib/hardpoint/run/events";
import type { RunState } from "@/lib/hardpoint/run/types";
import { SAVE_KEY, emptySave } from "@/lib/hardpoint/save";
import Hardpoint from "../../Hardpoint";
import { resetHardpointSaveStore } from "../../useHardpointSave";

jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: false, update: () => {} }),
}));

interface Hooks {
  newRun: (seed: number) => void;
  getRun: () => RunState | null;
  setRun: (run: RunState | null) => void;
  showEvent: (id: EventId) => void;
  showDepot: () => void;
  showCache: () => void;
  advance: (rows: number) => void;
}

const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;
const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");

beforeEach(() => {
  resetHardpointSaveStore();
  localStorage.clear();
  const save = emptySave();
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ ...save, settings: { ...save.settings, seenHowTo: true } })
  );
});

/** A run on row 2 of its map, its Walker at `walker`. */
function onRowTwo(walker = 10) {
  render(<Hardpoint />);
  act(() => hooks().newRun(5));
  act(() => hooks().advance(1));
  act(() => hooks().setRun({ ...hooks().getRun()!, walker }));
}

describe("an event", () => {
  it("shows both choices with their costs; tap one, confirm, see what happened", () => {
    onRowTwo(10);
    act(() => hooks().showEvent("ammoDump"));
    expect(screen.getByTestId("hp-event")).toHaveTextContent(
      "Burning ammo dump"
    );
    expect(screen.getByTestId("hp-event-choice-0")).toHaveTextContent(
      "Costs 2 Walker hull"
    );
    expect(screen.getByTestId("hp-event-choice-1")).toHaveTextContent(
      "No cost"
    );
    const take = screen.getByTestId("hp-event-take");
    expect(take).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-event-choice-1"));
    fireEvent.click(take);
    expect(screen.getByTestId("hp-event-result")).toHaveTextContent(
      "Walker +3 hull"
    );
    expect(stored().run.walker).toBe(13);
    fireEvent.click(screen.getByTestId("hp-event-continue"));
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    expect(stored().run).toMatchObject({ phase: "map", stage: 2 });
  });

  it("a choice you can't afford is greyed out and says why", () => {
    onRowTwo(3);
    act(() => hooks().showEvent("deserter"));
    const pay = screen.getByTestId("hp-event-choice-0");
    expect(pay).toBeDisabled();
    expect(pay).toHaveTextContent("Your Walker needs more than 4 hull");
    expect(screen.getByTestId("hp-event-choice-1")).toBeEnabled();
  });

  it("the drone swarm leads into a short fight", () => {
    onRowTwo(15);
    act(() => hooks().showEvent("swarm"));
    fireEvent.click(screen.getByTestId("hp-event-choice-0"));
    fireEvent.click(screen.getByTestId("hp-event-take"));
    fireEvent.click(screen.getByTestId("hp-event-continue"));
    expect(screen.getByTestId("hp-entrance")).toHaveTextContent(
      "Scrap drone swarm"
    );
    expect(stored().run.phase).toBe("battle");
    expect(stored().run.battle.sides.enemy.walker).toBe(7);
  });
});

describe("a depot", () => {
  it("removes the card you pick", () => {
    onRowTwo(10);
    act(() => hooks().showDepot());
    const before = hooks().getRun()!.deck;
    fireEvent.click(screen.getByTestId("hp-depot-remove"));
    expect(screen.getByTestId("hp-depot")).toHaveAttribute(
      "data-mode",
      "remove"
    );
    const decoy = before.find((c) => c.unit === "decoy")!;
    fireEvent.click(screen.getByTestId(`hp-depot-card-${decoy.id}`));
    const take = screen.getByTestId("hp-depot-take");
    expect(take).toHaveTextContent("Remove Holo Decoy");
    fireEvent.click(take);
    expect(screen.getByTestId("hp-map")).toBeInTheDocument();
    expect(stored().run.deck).toHaveLength(before.length - 1);
  });

  it("upgrades the card and track you pick, or repairs", () => {
    onRowTwo(10);
    act(() => hooks().showDepot());
    const brawler = hooks()
      .getRun()!
      .deck.find((c) => c.unit === "brawler")!;
    fireEvent.click(screen.getByTestId("hp-depot-upgrade"));
    fireEvent.click(screen.getByTestId(`hp-depot-card-${brawler.id}`));
    fireEvent.click(screen.getByTestId("hp-depot-track-plating"));
    fireEvent.click(screen.getByTestId("hp-depot-take"));
    const card = stored().run.deck.find(
      (c: { id: number }) => c.id === brawler.id
    );
    expect(card.plating).toBe(brawler.plating + 1);
  });

  it("a whole Walker can't take the repair", () => {
    onRowTwo(20);
    act(() => hooks().showDepot());
    expect(screen.getByTestId("hp-depot-repair")).toBeDisabled();
  });
});

describe("a supply cache", () => {
  it("offers a pick of two, no fight", () => {
    onRowTwo(10);
    act(() => hooks().showCache());
    expect(screen.getByTestId("hp-reward")).toHaveTextContent("Supply cache");
    expect(screen.getByTestId("hp-reward-1")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-reward-2")).toBeNull();
  });
});
