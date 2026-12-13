import { fireEvent, render, screen } from "@testing-library/react";
import { SAVE_KEY } from "@/lib/hardpoint/save";
import Hardpoint from "../../Hardpoint";
import { resetHardpointSaveStore } from "../../useHardpointSave";

function stored() {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
}

beforeEach(() => {
  localStorage.clear();
  resetHardpointSaveStore();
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

describe("How to play", () => {
  it("opens by itself over the first battle, once", () => {
    const first = render(<Hardpoint />);
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    goFight();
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
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-howto")).toBeNull();
  });

  it("pages through every panel to Got it", () => {
    render(<Hardpoint />);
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
    fireEvent.click(screen.getByTestId("hp-howto-open"));
    fireEvent.click(screen.getByTestId("hp-howto-next"));
    fireEvent.click(screen.getByTestId("hp-howto-next"));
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
    fireEvent.click(screen.getByTestId("hp-new-run"));
    fitStarter();
    goFight();
    fireEvent.click(screen.getByTestId("hp-entrance-go"));
    fireEvent.click(screen.getByTestId("hp-howto-close"));
    const round = stored().run.battle.round;
    fireEvent.click(screen.getByTestId("hp-help"));
    expect(screen.getByTestId("hp-howto")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("hp-howto")).toBeNull();
    expect(screen.getByTestId("hp-battle")).toBeInTheDocument();
    expect(stored().run.battle.round).toBe(round);
  });
});
