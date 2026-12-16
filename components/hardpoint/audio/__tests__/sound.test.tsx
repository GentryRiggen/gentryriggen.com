import { act, fireEvent, render, screen } from "@testing-library/react";
import { createFakeAudio } from "@/components/game-audio/testing/fakeAudio";
import SoundToggles from "../../menu/SoundToggles";
import { startScore } from "../scorePlayer";
import { hardpointChannels, keepOldMute } from "../sound";
import { useHardpointSound } from "../useHardpointSound";

jest.mock("../scorePlayer", () => ({ startScore: jest.fn(() => jest.fn()) }));

const fake = createFakeAudio();
beforeEach(() => {
  window.localStorage.clear();
  (startScore as jest.Mock).mockClear();
  fake.reset();
  fake.install();
});
afterEach(() => fake.uninstall());

function Game() {
  useHardpointSound({ mood: "menu", faction: "brass" }, true);
  return <SoundToggles />;
}

describe("music and sound effects", () => {
  it("are switched one at a time, and remembered", () => {
    render(<Game />);
    const music = screen.getByRole("button", { name: "Music" });
    const effects = screen.getByRole("button", { name: "Sound effects" });
    expect(music).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(music);
    expect(music).toHaveAttribute("aria-pressed", "false");
    expect(effects).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("hardpoint:ui:music")).toBe("off");
  });

  it("keep the music going with sound effects off", () => {
    render(<Game />);
    expect(startScore).toHaveBeenCalledTimes(1);
    const stop = (startScore as jest.Mock).mock.results[0].value as jest.Mock;
    fireEvent.click(screen.getByRole("button", { name: "Sound effects" }));
    expect(stop).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Music" }));
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("stay quiet for someone who had sound off before they were split", () => {
    act(() => hardpointChannels.effects.set(false));
    keepOldMute();
    expect(hardpointChannels.music.get()).toBe(false);
    // Only once: turning music on again sticks.
    hardpointChannels.music.set(true);
    keepOldMute();
    expect(hardpointChannels.music.get()).toBe(true);
  });
});
