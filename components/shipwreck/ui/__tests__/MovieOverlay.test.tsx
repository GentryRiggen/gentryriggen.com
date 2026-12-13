import { act, fireEvent, render, screen } from "@testing-library/react";
import { createSceneRuntime } from "@/components/shipwreck/scene/runtime";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import MovieOverlay, {
  CHAPTER_HOLD_MS,
  CHAPTER_IN_MS,
  CHAPTER_OUT_MS,
  CutDip,
} from "../MovieOverlay";

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}

const ev = (kind: SimEvent["kind"], t: number, index?: number): SimEvent =>
  index === undefined ? { kind, t, realT: t } : { kind, t, realT: t, index };

/** A short Titanic-shaped night (the store's ship is the Titanic). */
function night(): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= 3000; t += 10) frames.push(frame(t));
  return {
    frames,
    events: [
      ev("collision", 0),
      ev("rocket", 600, 0),
      ev("lights-out", 1500),
      ev("breakup", 2500),
    ],
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 3000,
  };
}

function setup() {
  const store = createPlaybackStore();
  act(() =>
    store.setState({ track: night(), done: true, computedT: 3000, t: 0 })
  );
  const runtime = createSceneRuntime();
  render(<MovieOverlay store={store} runtime={runtime} />);
  return { store, runtime };
}

const chapter = () => screen.queryByTestId("shipwreck-movie-chapter");

describe("MovieOverlay", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("shows the bars and the touch layer only in movie mode", () => {
    const { store } = setup();
    expect(screen.queryByTestId("shipwreck-movie-bars")).toBeNull();
    expect(screen.queryByTestId("shipwreck-movie-touch")).toBeNull();
    act(() => store.getState().setMovie(true));
    expect(screen.getByTestId("shipwreck-movie-bar-top")).toBeTruthy();
    expect(screen.getByTestId("shipwreck-movie-bar-bottom")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Stop the movie" })).toBeTruthy();
    act(() => store.getState().setMovie(false));
    expect(screen.queryByTestId("shipwreck-movie-bars")).toBeNull();
  });

  it("starting at the hit, shows its card first", () => {
    const { store } = setup();
    act(() => store.getState().setMovie(true));
    expect(chapter()?.textContent).toBe("11:40 PMIceberg!");
  });

  it("shows a card as playback passes a chapter, then lets it go", () => {
    const { store } = setup();
    act(() => store.setState({ t: 100 }));
    act(() => store.getState().setMovie(true));
    // Mid-run: nothing until the next chapter comes.
    expect(chapter()).toBeNull();
    act(() => store.setState({ t: 590 }));
    expect(chapter()).toBeNull();
    act(() => store.setState({ t: 601 }));
    expect(chapter()?.textContent).toBe("11:50 PMRockets in the sky");
    act(() => {
      jest.advanceTimersByTime(CHAPTER_IN_MS + CHAPTER_HOLD_MS);
    });
    expect(chapter()?.className).toMatch(/opacity-0/);
    act(() => {
      jest.advanceTimersByTime(CHAPTER_OUT_MS + 10);
    });
    expect(chapter()).toBeNull();
  });

  it("a newer card replaces the current one; a seek shows nothing stale", () => {
    const { store } = setup();
    act(() => store.setState({ t: 550 }));
    act(() => store.getState().setMovie(true));
    act(() => store.setState({ t: 601 }));
    expect(chapter()?.textContent).toMatch(/Rockets/);
    act(() => store.setState({ t: 650 }));
    act(() => store.setState({ t: 700 }));
    act(() => store.setState({ t: 1450 }));
    // A jump forward past the lights is a seek: no card for it.
    act(() => store.setState({ t: 1600 }));
    expect(chapter()).toBeNull();
    // Back before the rocket: nothing.
    act(() => store.setState({ t: 300 }));
    expect(chapter()).toBeNull();
    // Played forward over the break: its card.
    act(() => store.setState({ t: 2450 }));
    for (let t = 2460; t <= 2510; t += 10) act(() => store.setState({ t }));
    expect(chapter()?.textContent).toMatch(/She breaks in two/);
  });

  it("any touch, or Escape, hands control back", () => {
    const { store } = setup();
    act(() => store.getState().setMovie(true));
    expect(store.getState().camera).toBe("cinematic");
    fireEvent.pointerDown(screen.getByTestId("shipwreck-movie-touch"));
    expect(store.getState().camera).toBe("orbit");
    expect(store.getState().movie).toBe(false);
    expect(screen.queryByTestId("shipwreck-movie-bars")).toBeNull();

    act(() => store.getState().setMovie(true));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(store.getState().movie).toBe(false);
  });
});

describe("CutDip", () => {
  it("follows the runtime's dip each frame", () => {
    const frames: FrameRequestCallback[] = [];
    const raf = jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((cb) => {
        frames.push(cb);
        return frames.length;
      });
    const runtime = createSceneRuntime();
    render(<CutDip runtime={runtime} />);
    const el = screen.getByTestId("shipwreck-cut-dip");
    const step = () => act(() => frames.shift()?.(0));
    step();
    expect(el.style.opacity).toBe("0");
    runtime.movieDip = 0.6;
    step();
    expect(el.style.opacity).toBe("0.6");
    runtime.movieDip = 0;
    step();
    expect(el.style.opacity).toBe("0");
    raf.mockRestore();
  });
});
