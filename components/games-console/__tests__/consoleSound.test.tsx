import { fireEvent, render, screen } from "@testing-library/react";
import { createFakeAudio } from "@/components/game-audio/testing/fakeAudio";
import { buildShelf } from "@/lib/games-console/shelf";
import GamesConsole from "../GamesConsole";

type Nav = Navigator & { audioSession?: { type: string } };

const fake = createFakeAudio();
const shelf = buildShelf();
const button = () => screen.getByRole("switch", { name: "Sound" });

/** An iPhone has an audio session and a finger for a pointer. */
function beAnIPhone() {
  (navigator as Nav).audioSession = { type: "auto" };
  window.matchMedia = jest.fn((query: string) => ({
    matches: query === "(pointer: coarse)",
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })) as unknown as typeof window.matchMedia;
}

const matchMedia = window.matchMedia;
beforeEach(() => {
  localStorage.clear();
  fake.reset();
  fake.install();
});
afterEach(() => {
  fake.uninstall();
  delete (navigator as Nav).audioSession;
  window.matchMedia = matchMedia;
});

it("starts on where nothing can silence it", () => {
  render(<GamesConsole shelf={shelf} />);
  expect(button()).toBeChecked();
});

it("starts off on an iPhone, and leaves the player's music alone", () => {
  beAnIPhone();
  render(<GamesConsole shelf={shelf} />);
  expect(button()).not.toBeChecked();
  fireEvent.keyDown(window, { key: "ArrowRight" });
  fireEvent.click(screen.getByRole("heading", { level: 1 }));
  expect(fake.contexts).toHaveLength(0);
});

it("turned on, plays at once, on silent too; turned off, lets go", () => {
  beAnIPhone();
  render(<GamesConsole shelf={shelf} />);
  fireEvent.click(button());
  expect(button()).toBeChecked();
  expect((navigator as Nav).audioSession?.type).toBe("playback");
  expect(
    fake.sources.filter((s) => s.start.mock.calls.length)
  ).not.toHaveLength(0);
  fireEvent.click(button());
  expect(fake.contexts[0].close).toHaveBeenCalled();
  expect((navigator as Nav).audioSession?.type).toBe("ambient");
});
