import { act, fireEvent, render, screen } from "@testing-library/react";
import { battle, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import { RECOGNISED } from "@/lib/hardpoint/commander/storyLines";
import { COMMANDER_VOICES } from "@/lib/hardpoint/commander/commanderLines";
import {
  COMMANDERS,
  type CommanderId,
} from "@/lib/hardpoint/commander/commanders";
import { SAVE_KEY } from "@/lib/hardpoint/save";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import Battle from "../battle/Battle";
import { GUARD_MS } from "../cinema/useBeats";
import Hardpoint from "../Hardpoint";
import { resetHardpointSaveStore } from "../useHardpointSave";

jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: false, update: () => {} }),
}));

interface Hooks {
  startBattle: (seed: number, commander?: CommanderId) => boolean;
  showEntrance: (commander?: CommanderId) => void;
  defeatScene: () => void;
  gloatScene: () => void;
}

const hooks = () => (window as unknown as { __hardpoint: Hooks }).__hardpoint;

const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");

/** A save that has already shown the How to play guide. */
function seenGuide() {
  const save = veteranSave();
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ ...save, settings: { ...save.settings, seenHowTo: true } })
  );
}

beforeEach(() => {
  resetHardpointSaveStore();
  localStorage.clear();
});

/** Title → Battle → pick `foe` → Fight. */
function pickAndFight(foe: CommanderId) {
  fireEvent.click(screen.getByTestId("hp-battle-open"));
  fireEvent.click(screen.getByTestId(`hp-setup-foe-${foe}`));
  fireEvent.click(screen.getByTestId("hp-fight"));
}

describe("a commander's entrance", () => {
  it("plays when you tap Fight, and only its own Fight goes to the battle", () => {
    seenGuide();
    render(<Hardpoint />);
    pickAndFight("brix");
    const entrance = screen.getByTestId("hp-entrance");
    expect(entrance).toHaveAttribute("data-boss", "false");
    expect(entrance).toHaveTextContent("Sergeant");
    expect(entrance).toHaveTextContent("Brix");
    // Brix's smaller Walker is in plain sight.
    expect(screen.getByTestId("hp-entrance-hull")).toHaveTextContent("11");
    expect(screen.getByTestId("hp-entrance-faction")).toHaveTextContent(
      /Red Rattlers.*Hot Start/
    );
    const line = screen
      .getByTestId("hp-entrance-line")
      .getAttribute("aria-label");
    // The first time you meet, it's your Walker Brix notices (0.45.0).
    expect(line).toBe(RECOGNISED.brix?.line);
    // A tap anywhere else leaves you watching (0.51.0).
    fireEvent.click(entrance);
    expect(screen.getByTestId("hp-entrance")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    expect(screen.queryByTestId("hp-entrance")).toBeNull();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.getByTestId("hp-commander-chip")).toHaveAttribute(
      "data-expression",
      "smug"
    );
  });

  it("the Warlord arrives named as one", () => {
    seenGuide();
    render(<Hardpoint />);
    pickAndFight("kessra");
    expect(screen.getByTestId("hp-entrance")).toHaveAttribute(
      "data-boss",
      "true"
    );
    expect(screen.getByTestId("hp-entrance-warlord")).toHaveTextContent(
      "Warlord"
    );
    expect(screen.getByTestId("hp-entrance")).toHaveTextContent("Kessra");
  });
});

describe("the Commander chatter setting", () => {
  it("switches from the gear on the title and is saved", () => {
    seenGuide();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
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
        doneLabel="Back to battles"
        onDone={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("hp-slot-player-0"));
    fireEvent.click(screen.getByTestId("hp-slot-enemy-0"));
    // They react when the shot lands, not when it is fired.
    act(() => {
      jest.advanceTimersByTime(400);
    });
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
        doneLabel="Back to battles"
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
    act(() => {
      hooks().startBattle(3);
    });
    act(() => hooks().defeatScene());
    expect(screen.getByTestId("hp-walker-blast")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    // Then the Walker falls; there is nothing to draw on here, so at once.
    expect(screen.getByTestId("hp-fall")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(10);
    });
    const scene = screen.getByTestId("hp-defeat");
    expect(screen.getByTestId("hp-defeat-speech")).toHaveAttribute(
      "aria-label",
      COMMANDER_VOICES.brix.defeat.join("\n")
    );
    expect(screen.queryByTestId("hp-defeat-stamp")).toBeNull();
    // Beats (0.64.0), and no bar across the top (0.65.3).
    expect(screen.queryByTestId("hp-beat-bar")).toBeNull();
    expect(scene).toHaveAttribute("data-beat-at", "break");
    // A tap the moment it comes up was meant for the fall.
    fireEvent.click(scene);
    expect(scene).toHaveAttribute("data-beat-at", "break");
    act(() => {
      jest.advanceTimersByTime(GUARD_MS);
    });
    // A tap ends the face; their words, like a game's text box, take two:
    // the first shows them whole, the next moves on.
    fireEvent.click(scene);
    expect(scene).toHaveAttribute("data-beat-at", "words");
    expect(screen.queryByTestId("hp-face-film")).toBeNull();
    const speech = screen.getByTestId("hp-defeat-speech");
    expect(speech.querySelector("span")).not.toBeNull();
    fireEvent.click(scene);
    expect(scene).toHaveAttribute("data-beat-at", "words");
    expect(speech.querySelector("span")).toBeNull();
    // Said whole, it waits for the next tap, however long that takes.
    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(scene).toHaveAttribute("data-beat-at", "words");
    fireEvent.click(scene);
    expect(scene).toHaveAttribute("data-beat-at", "stamp");
    expect(screen.getByTestId("hp-defeat-speech").textContent).toContain(
      COMMANDER_VOICES.brix.defeat[0]
    );
    expect(screen.getByTestId("hp-defeat-stamp")).toHaveTextContent(
      /Brix\s*defeated/i
    );
    expect(screen.queryByTestId("hp-defeat-skip")).toBeNull();
    // The last beat waits for its buttons.
    fireEvent.click(scene);
    expect(screen.queryByTestId("hp-setup")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-end-done"));
    expect(screen.getByTestId("hp-setup")).toBeInTheDocument();
    expect(stored().vs.brix).toEqual({ won: 1, lost: 0 });
  });

  it("Skip jumps to the stamp, with their last words all there", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => {
      hooks().startBattle(3);
    });
    act(() => hooks().defeatScene());
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    act(() => {
      jest.advanceTimersByTime(10);
    });
    fireEvent.click(screen.getByTestId("hp-defeat-skip"));
    expect(screen.getByTestId("hp-defeat")).toHaveAttribute(
      "data-beat-at",
      "stamp"
    );
    expect(screen.getByTestId("hp-defeat-speech").textContent).toContain(
      COMMANDER_VOICES.brix.defeat[0]
    );
    expect(screen.getByTestId("hp-defeat-stamp")).toBeInTheDocument();
  });

  it("when you lose, they gloat", () => {
    seenGuide();
    render(<Hardpoint />);
    act(() => {
      hooks().startBattle(3);
    });
    act(() => hooks().gloatScene());
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    // Then the Walker falls; there is nothing to draw on here, so at once.
    expect(screen.getByTestId("hp-fall")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(10);
    });
    const gloat = screen.getByTestId("hp-gloat");
    expect(
      COMMANDER_VOICES.brix.victory.some((l) => gloat.textContent?.includes(l))
    ).toBe(true);
    expect(screen.getByTestId("hp-end")).toHaveTextContent("Defeated");
  });
});
