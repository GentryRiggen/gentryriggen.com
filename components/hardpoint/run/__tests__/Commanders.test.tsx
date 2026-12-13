import { act, fireEvent, render, screen } from "@testing-library/react";
import { battle, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import { COMMANDER_VOICES } from "@/lib/hardpoint/run/commanderLines";
import { COMMANDERS } from "@/lib/hardpoint/run/commanders";
import type { RunState } from "@/lib/hardpoint/run/types";
import { SAVE_KEY, emptySave } from "@/lib/hardpoint/save";
import Battle from "../../battle/Battle";
import Hardpoint from "../../Hardpoint";
import { resetHardpointSaveStore } from "../../useHardpointSave";

jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: false, update: () => {} }),
}));

interface Hooks {
  newRun: (seed: number) => void;
  advance: (rows: number) => void;
  getRun: () => RunState | null;
  setRun: (run: RunState | null) => void;
  showEntrance: () => void;
  defeatScene: () => void;
  gloatScene: () => void;
}

const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;

const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");

/** A save that has already shown the How to play guide. */
function seenGuide() {
  const save = emptySave();
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ ...save, settings: { ...save.settings, seenHowTo: true } })
  );
}

beforeEach(() => {
  resetHardpointSaveStore();
  localStorage.clear();
});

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

describe("a commander's entrance", () => {
  it("plays when you tap Fight, and one tap goes to the battle", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    goFight();
    const entrance = screen.getByTestId("hp-entrance");
    expect(entrance).toHaveAttribute("data-boss", "false");
    expect(entrance).toHaveTextContent("Sergeant");
    expect(entrance).toHaveTextContent("Brix");
    expect(screen.getByTestId("hp-entrance-hull")).toHaveTextContent("10");
    const line = screen
      .getByTestId("hp-entrance-line")
      .getAttribute("aria-label");
    expect(COMMANDER_VOICES.brix.lines.intro).toContain(line);
    fireEvent.click(entrance);
    expect(screen.queryByTestId("hp-entrance")).toBeNull();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.getByTestId("hp-commander-chip")).toHaveAttribute(
      "data-expression",
      "smug"
    );
  });

  it("doesn't replay when a battle resumes after a reload", () => {
    seenGuide();
    const first = render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    goFight();
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-entrance")).toBeNull();
  });

  it("the Warlord arrives under a WARLORD banner", () => {
    render(<Hardpoint />);
    act(() => hooks().newRun(3));
    act(() => hooks().advance(5));
    expect(hooks().getRun()).toMatchObject({ phase: "map", stage: 5 });
    act(() => hooks().showEntrance());
    expect(screen.getByTestId("hp-entrance")).toHaveAttribute(
      "data-boss",
      "true"
    );
    expect(screen.getByTestId("hp-entrance-warlord")).toHaveTextContent(
      "WARLORD"
    );
    expect(screen.getByTestId("hp-entrance")).toHaveTextContent("Kessra");
  });
});

describe("the Commander chatter setting", () => {
  it("switches from the title and is saved", () => {
    render(<Hardpoint />);
    const chatter = screen.getByTestId("hp-chatter");
    expect(chatter).toHaveAttribute("aria-checked", "true");
    fireEvent.click(chatter);
    expect(chatter).toHaveAttribute("aria-checked", "false");
    expect(stored().settings.isChatterOn).toBe(false);
  });
});

describe("commanders in battle", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  /** Your Brawler can fire at their face-up Scout, which it destroys. */
  function destroyTheirScout(isChatterOn: boolean) {
    const okoro = COMMANDERS[1];
    render(
      <Battle
        initial={battle(
          { 0: mech("brawler") },
          { 0: mech("scout", { revealed: true }) }
        )}
        enemyName={okoro.name}
        commander={okoro}
        isChatterOn={isChatterOn}
        doneLabel="Pick a reward"
        onDone={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("hp-slot-player-0"));
    fireEvent.click(screen.getByTestId("hp-slot-enemy-0"));
  }

  it("they react to losing a mech, with a face and a line", () => {
    destroyTheirScout(true);
    expect(screen.getByTestId("hp-commander-chip")).toHaveAttribute(
      "data-expression",
      "angry"
    );
    const speech = screen.getByTestId("hp-speech");
    expect(COMMANDER_VOICES.okoro.lines.playerDestroysMech).toContain(
      speech.textContent
    );
    // Taps go through it to the board.
    expect(speech.className).toContain("pointer-events-none");
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.queryByTestId("hp-speech")).toBeNull();
    expect(screen.getByTestId("hp-commander-chip")).toHaveAttribute(
      "data-expression",
      "smug"
    );
  });

  it("with chatter off the face still changes, but nothing is said", () => {
    destroyTheirScout(false);
    expect(screen.getByTestId("hp-commander-chip")).toHaveAttribute(
      "data-expression",
      "angry"
    );
    expect(screen.queryByTestId("hp-speech")).toBeNull();
  });

  it("tapping their face shows who they are", () => {
    const rook = COMMANDERS[2];
    render(
      <Battle
        initial={battle()}
        enemyName={rook.name}
        commander={rook}
        doneLabel="Pick a reward"
        onDone={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("hp-commander-chip"));
    const card = screen.getByTestId("hp-speech");
    expect(card).toHaveAttribute("data-kind", "card");
    expect(card).toHaveTextContent("Major Rook");
    expect(card).toHaveTextContent(rook.taunt);
    fireEvent.click(screen.getByTestId("hp-commander-chip"));
    expect(screen.queryByTestId("hp-speech")).toBeNull();
  });

  it("their Walker blows up, they say their last words, then the stamp", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().newRun(3));
    act(() => hooks().defeatScene());
    expect(screen.getByTestId("hp-walker-blast")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    const scene = screen.getByTestId("hp-defeat");
    expect(screen.getByTestId("hp-defeat-speech")).toHaveAttribute(
      "aria-label",
      COMMANDER_VOICES.brix.defeat.join("\n")
    );
    expect(screen.queryByTestId("hp-defeat-stamp")).toBeNull();
    // The first tap skips to the end, the next moves on.
    fireEvent.click(scene);
    expect(screen.getByTestId("hp-defeat-stamp")).toHaveTextContent(
      /Brix\s*defeated/i
    );
    fireEvent.click(scene);
    expect(screen.getByTestId("hp-reward")).toBeInTheDocument();
  });

  it("when you lose, they gloat", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => hooks().newRun(3));
    act(() => hooks().gloatScene());
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    const gloat = screen.getByTestId("hp-gloat");
    expect(
      COMMANDER_VOICES.brix.victory.some((l) => gloat.textContent?.includes(l))
    ).toBe(true);
    expect(screen.getByTestId("hp-end")).toHaveTextContent("DEFEATED");
  });
});
