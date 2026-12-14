import { fireEvent, render, screen } from "@testing-library/react";
import { SAVE_KEY } from "@/lib/hardpoint/save";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import Hardpoint from "../Hardpoint";
import { resetHardpointSaveStore } from "../useHardpointSave";

function stored() {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
}

beforeEach(() => {
  localStorage.clear();
  resetHardpointSaveStore();
  // Past the faction pick, the guide not seen yet.
  localStorage.setItem(SAVE_KEY, JSON.stringify(veteranSave()));
});

/** Title → Battle → Brix → Fight. */
function fight() {
  fireEvent.click(screen.getByTestId("hp-battle-open"));
  fireEvent.click(screen.getByTestId("hp-setup-foe-brix"));
  fireEvent.click(screen.getByTestId("hp-fight"));
}

describe("How to play", () => {
  it("opens by itself over the first battle, once", () => {
    const first = render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-battle-open"));
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-setup-foe-brix"));
    fireEvent.click(screen.getByTestId("hp-fight"));
    // The commander's entrance first; the guide waits for it.
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-entrance"));
    expect(screen.getByTestId("hp-howto")).toBeInTheDocument();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hp-howto-close"));
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    expect(stored().settings.seenHowTo).toBe(true);
    first.unmount();
    resetHardpointSaveStore();
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-continue"));
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-howto")).toBeNull();
  });

  it("explains the deck rules and the factions", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    fireEvent.click(screen.getByTestId("hp-howto-next"));
    const page = screen.getByTestId("hp-howto-page");
    expect(page).toHaveAttribute("data-panel", "decks");
    expect(page).toHaveTextContent(/15 cards, at most 2 of each/);
    expect(page).toHaveTextContent(/one faction plus Neutral/);
    expect(page).not.toHaveTextContent(/doctrine/i);
    expect(screen.getByTestId("hp-guide-faction-brass")).toHaveTextContent(
      /Dug In/
    );
    expect(screen.getByTestId("hp-guide-faction-brass")).toHaveTextContent(
      /Bulwark/
    );
    expect(screen.getByTestId("hp-guide-faction-quiet")).toHaveTextContent(
      /Fade/
    );
    expect(screen.getByTestId("hp-guide-faction-overwatch")).toHaveTextContent(
      /Watchtower/
    );
    expect(screen.getByTestId("hp-guide-faction-neutral")).toHaveTextContent(
      /Flare/
    );
  });

  it("pages through every panel to Got it", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    const ids: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const page = screen.queryByTestId("hp-howto-page");
      if (!page) break;
      ids.push(page.getAttribute("data-panel") ?? "");
      fireEvent.click(screen.getByTestId("hp-howto-next"));
    }
    expect(ids).toEqual([
      "goal",
      "decks",
      "turn",
      "reach",
      "orders",
      "guard",
      "walker",
      "cloaked",
    ]);
    expect(screen.queryByTestId("hp-howto")).toBeNull();
  });

  it("lists every unit with its reach", () => {
    render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-settings-open"));
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    fireEvent.click(screen.getByTestId("hp-howto-next"));
    fireEvent.click(screen.getByTestId("hp-howto-next"));
    fireEvent.click(screen.getByTestId("hp-howto-next"));
    expect(screen.getByTestId("hp-guide-unit-strider")).toHaveTextContent(
      /legs/i
    );
    expect(screen.getByTestId("hp-guide-unit-artillery")).toHaveTextContent(
      /any lane/i
    );
    expect(screen.getByTestId("hp-guide-unit-lancer")).toHaveTextContent(
      /own lane/i
    );
    expect(screen.getByTestId("hp-guide-unit-decoy")).toHaveTextContent(
      /never fires/i
    );
  });

  it("the battle's ? button opens it without leaving the battle", () => {
    render(<Hardpoint />);
    fight();
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    fireEvent.click(screen.getByTestId("hp-howto-close"));
    const round = stored().match.battle.round;
    fireEvent.click(screen.getByTestId("hp-help"));
    expect(screen.getByTestId("hp-howto")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().match.battle.round).toBe(round);
  });
});
