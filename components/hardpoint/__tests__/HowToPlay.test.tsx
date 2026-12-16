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
  it("never opens by itself, even over the first battle", () => {
    render(<Hardpoint />);
    fight();
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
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
    expect(page).toHaveTextContent(/20 cards, at most 2 of each/);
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

  it("the pause menu opens it, and closing it comes back to the menu", () => {
    render(<Hardpoint />);
    fight();
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    const round = stored().match.battle.round;
    fireEvent.click(screen.getByTestId("hp-pause"));
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    expect(screen.getByTestId("hp-howto")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    expect(screen.getByTestId("hp-pause-menu")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("hp-pause-menu")).toBeNull();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().match.battle.round).toBe(round);
  });
});
