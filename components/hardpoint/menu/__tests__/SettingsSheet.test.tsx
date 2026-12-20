import { fireEvent, render, screen } from "@testing-library/react";
import { playOnSilent } from "@/components/game-audio/audioSession";
import { hardpointOnSilent } from "../../audio/onSilent";
import SettingsSheet from "../SettingsSheet";

type Nav = Navigator & { audioSession?: { type: string } };

function renderSheet(onOpening: () => void = () => undefined) {
  render(
    <SettingsSheet
      isQuickEnemy={false}
      isChatterOn
      onToggleQuick={() => undefined}
      onToggleChatter={() => undefined}
      onHowTo={() => undefined}
      email={null}
      onAccount={() => undefined}
      onOpening={onOpening}
      onClose={() => undefined}
    />
  );
}

describe("SettingsSheet: Watch the opening (0.87.0)", () => {
  it("is there from the start, before training, and plays it", () => {
    const onOpening = jest.fn();
    // A fresh save: no training row, no Start over.
    renderSheet(onOpening);
    expect(screen.queryByTestId("hp-training-open")).toBeNull();
    const row = screen.getByTestId("hp-settings-opening");
    expect(row).toHaveTextContent("Watch the opening");
    fireEvent.click(row);
    expect(onOpening).toHaveBeenCalledTimes(1);
  });
});

describe("SettingsSheet: Play on silent", () => {
  beforeEach(() => {
    window.localStorage.clear();
    hardpointOnSilent.resetMemory();
    playOnSilent.resetMemory();
    (navigator as Nav).audioSession = { type: "auto" };
  });
  afterEach(() => {
    delete (navigator as Nav).audioSession;
  });

  it("is on by default and says how to turn it off", () => {
    renderSheet();
    expect(screen.getByTestId("hp-on-silent")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("hp-on-silent-hint")).toHaveTextContent(
      /plays even with your iPhone on silent.*Turn it off/
    );
  });

  it("turns off and on, stores both choices and sets the session at once", () => {
    renderSheet();
    const toggle = screen.getByTestId("hp-on-silent");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect((navigator as Nav).audioSession?.type).toBe("ambient");
    expect(window.localStorage.getItem("hardpoint:ui:playOnSilent")).toBe(
      "off"
    );
    expect(screen.getByTestId("hp-on-silent-hint")).toHaveTextContent(
      /silent switch mutes the game/
    );
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect((navigator as Nav).audioSession?.type).toBe("playback");
    expect(window.localStorage.getItem("hardpoint:ui:playOnSilent")).toBe("on");
  });

  it("leaves the other games' shared setting alone", () => {
    renderSheet();
    fireEvent.click(screen.getByTestId("hp-on-silent"));
    fireEvent.click(screen.getByTestId("hp-on-silent"));
    expect(playOnSilent.get()).toBe(false);
    expect(
      window.localStorage.getItem("game-audio:ui:playOnSilent")
    ).toBeNull();
  });

  it("is hidden where the browser can't play on silent (desktop, old iPads)", () => {
    delete (navigator as Nav).audioSession;
    renderSheet();
    expect(screen.queryByTestId("hp-on-silent")).toBeNull();
    expect(screen.getByTestId("hp-sound")).toBeInTheDocument();
  });
});
