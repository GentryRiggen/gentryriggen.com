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
import { MAX_FRAME_MS } from "../MovieControls";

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
    expect(chapter()?.textContent).toBe("11:40 PM — Iceberg!");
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
    expect(chapter()?.textContent).toBe("11:50 PM — Rockets in the sky");
    act(() => {
      // Counted from its first drawn frame (16 ms frames).
      jest.advanceTimersByTime(CHAPTER_IN_MS + CHAPTER_HOLD_MS + 50);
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

  /** Reduced motion asked for (or not) through matchMedia. */
  function reducedMotion(on: boolean) {
    window.matchMedia = jest.fn((query: string) => ({
      matches: on && query.includes("reduce"),
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    })) as unknown as typeof window.matchMedia;
  }

  describe.each([
    ["normal motion", false],
    ["reduced motion", true],
  ])("the first card holds (%s)", (_name, reduced) => {
    const media = window.matchMedia;
    afterEach(() => {
      window.matchMedia = media;
    });

    it("is there and visible 2 s after it comes, gone by 3.6 s", () => {
      reducedMotion(reduced);
      // The night as Watch the movie starts it: a new run (snapId bumped,
      // the track still being computed), the cinematic camera, playing.
      const store = createPlaybackStore();
      render(<MovieOverlay store={store} runtime={createSceneRuntime()} />);
      act(() => {
        store.setState({ track: null, t: 0, snapId: 4, done: false });
        store.getState().setCamera("cinematic");
        store.getState().setSpeed(30, -Infinity);
        store.getState().play();
        store.getState().setMovie(true);
      });
      // The runner's first pumps: the track grows, t still 0.
      act(() => store.setState({ track: night(), computedT: 100 }));
      act(() => store.setState({ track: night(), computedT: 200 }));
      expect(chapter()?.textContent).toBe("11:40 PM — Iceberg!");
      act(() => {
        jest.advanceTimersByTime(2000);
      });
      act(() => store.setState({ track: night(), computedT: 300 }));
      expect(chapter()).not.toBeNull();
      expect(chapter()?.className).toMatch(/opacity-100/);
      act(() => {
        jest.advanceTimersByTime(1600);
      });
      expect(chapter()).toBeNull();
    });
  });

  it("a stall (one frame seconds long) counts as one short frame: the card stays", () => {
    const frames: FrameRequestCallback[] = [];
    const raf = jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((cb) => {
        frames.push(cb);
        return frames.length;
      });
    try {
      const { store } = setup();
      act(() => store.getState().setMovie(true));
      const step = (ts: number) =>
        act(() => {
          const due = frames.splice(0);
          for (const cb of due) cb(ts);
        });
      step(0);
      // The scene's first build: 6.4 s of wall time with no frame drawn
      // (a wall-clock timer would have spent the card's whole life here).
      act(() => {
        jest.advanceTimersByTime(6400);
      });
      step(6400);
      expect(chapter()?.className).toMatch(/opacity-100/);
      // Counted only MAX_FRAME_MS: still held for the rest of its time.
      let ts = 6400;
      while (ts < 6400 + CHAPTER_IN_MS + CHAPTER_HOLD_MS - MAX_FRAME_MS - 50) {
        ts += 16;
        step(ts);
      }
      expect(chapter()?.className).toMatch(/opacity-100/);
      for (let i = 0; i < 80; i++) step((ts += 16));
      expect(chapter()).toBeNull();
    } finally {
      raf.mockRestore();
    }
  });

  it("a seek drops the card; only a chapter right where it lands shows", () => {
    const { store } = setup();
    act(() => store.setState({ t: 550 }));
    act(() => store.getState().setMovie(true));
    act(() => store.setState({ t: 601 }));
    expect(chapter()?.textContent).toMatch(/Rockets/);
    // A small scrub forward (well under CHAPTER_SEEK_S), past nothing.
    act(() => store.getState().seek(650));
    expect(chapter()).toBeNull();
    // Scrubbed forward over the lights: no card for what it skipped.
    act(() => store.getState().seek(1520));
    expect(chapter()).toBeNull();
    expect(store.getState().movie).toBe(true);
    // Back to the very start: the first chapter is right there.
    act(() => store.getState().seek(0));
    expect(chapter()?.textContent).toMatch(/Iceberg/);
  });

  it("bars: thin in portrait, 8vh in landscape, each padded by its inset", () => {
    const { store } = setup();
    act(() => store.getState().setMovie(true));
    for (const edge of ["top", "bottom"]) {
      const bar = screen.getByTestId(`shipwreck-movie-bar-${edge}`);
      expect(bar.className).toContain(
        `h-[calc(8vh+env(safe-area-inset-${edge}))]`
      );
      expect(bar.className).toContain(
        `portrait:h-[calc(1.5rem+env(safe-area-inset-${edge}))]`
      );
    }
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
