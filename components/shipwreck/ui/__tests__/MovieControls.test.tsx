import { act, fireEvent, render, screen } from "@testing-library/react";
import { createSceneRuntime } from "@/components/shipwreck/scene/runtime";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import type { SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import { CONTROLS_IDLE_MS } from "../MovieControls";
import MovieOverlay from "../MovieOverlay";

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

function night(): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= 3000; t += 10) frames.push(frame(t));
  return {
    frames,
    events: [{ kind: "collision", t: 0, realT: 0 }],
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 3000,
  };
}

/** The movie playing at ×30, a few minutes in. */
function setup() {
  const store = createPlaybackStore();
  act(() => {
    store.setState({ track: night(), done: true, computedT: 3000, t: 300 });
    store.getState().setSpeed(30, -Infinity);
    store.getState().play();
    store.getState().setMovie(true);
  });
  render(<MovieOverlay store={store} runtime={createSceneRuntime()} />);
  return store;
}

/** A pointer event with its fields (jsdom has no PointerEvent). */
function pointer(
  el: Element,
  type: string,
  init: { clientX?: number; pointerType?: string; pointerId?: number }
) {
  const e = new MouseEvent(type, { bubbles: true, clientX: init.clientX });
  Object.defineProperty(e, "pointerType", { value: init.pointerType ?? "" });
  Object.defineProperty(e, "pointerId", { value: init.pointerId ?? 1 });
  act(() => {
    el.dispatchEvent(e);
  });
}

const bar = () => screen.getByTestId("shipwreck-movie-controls");
const strip = () => screen.getByTestId("shipwreck-movie-controls-strip");

/** Still the movie: movie on, the cinematic camera. */
function stillMovie(store: ReturnType<typeof createPlaybackStore>) {
  expect(store.getState().movie).toBe(true);
  expect(store.getState().camera).toBe("cinematic");
  expect(screen.getByTestId("shipwreck-movie-bars")).toBeTruthy();
}

describe("MovieControls (movie mode's control bar)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("the speeds set the pace and the movie goes on", () => {
    const store = setup();
    expect(screen.getByTestId("shipwreck-movie-speed-30")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.pointerDown(screen.getByTestId("shipwreck-movie-speed-100"));
    fireEvent.click(screen.getByTestId("shipwreck-movie-speed-100"));
    expect(store.getState().speed).toBe(100);
    expect(screen.getByTestId("shipwreck-movie-speed-100")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    stillMovie(store);
  });

  it("scrubbing seeks and keeps the movie", () => {
    const store = setup();
    const slider = screen.getByTestId("shipwreck-timeline");
    slider.getBoundingClientRect = () =>
      ({ left: 0, width: 300, top: 0, height: 44 }) as DOMRect;
    const snap = store.getState().snapId;
    pointer(slider, "pointerdown", { clientX: 150 });
    expect(store.getState().t).toBeCloseTo(1500);
    expect(store.getState().snapId).toBe(snap + 1);
    stillMovie(store);
    // The keys too.
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(store.getState().t).toBeCloseTo(1560);
    stillMovie(store);
  });

  it("pause and play", () => {
    const store = setup();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(store.getState().playing).toBe(false);
    stillMovie(store);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(store.getState().playing).toBe(true);
    stillMovie(store);
  });

  it("says Slow motion while a window holds the pace, the chosen speed still picked", () => {
    const store = setup();
    expect(screen.queryByTestId("shipwreck-movie-slowmo")).toBeNull();
    act(() => store.setState({ slowMo: true }));
    expect(screen.getByTestId("shipwreck-movie-slowmo").textContent).toBe(
      "Slow motion"
    );
    expect(screen.getByTestId("shipwreck-movie-speed-30")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    act(() => store.setState({ slowMo: false }));
    expect(screen.queryByTestId("shipwreck-movie-slowmo")).toBeNull();
  });

  it("fades after the idle time; a tap on its strip brings it back, never ends the movie", () => {
    const store = setup();
    expect(bar().dataset.shown).toBe("true");
    act(() => {
      jest.advanceTimersByTime(CONTROLS_IDLE_MS - 200);
    });
    expect(bar().dataset.shown).toBe("true");
    // A touch on the bar waits again.
    fireEvent.pointerDown(screen.getByTestId("shipwreck-movie-speed-10"));
    act(() => {
      jest.advanceTimersByTime(CONTROLS_IDLE_MS - 200);
    });
    expect(bar().dataset.shown).toBe("true");
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(bar().dataset.shown).toBe("false");
    expect(bar().className).toMatch(/pointer-events-none/);
    expect(bar().className).toMatch(/opacity-0/);
    // Tucked away: a tap on the strip only shows it.
    fireEvent.pointerDown(strip());
    fireEvent.click(strip());
    expect(bar().dataset.shown).toBe("true");
    stillMovie(store);
    expect(store.getState().speed).toBe(30);
  });

  it("stays up while paused", () => {
    const store = setup();
    act(() => store.getState().pause());
    act(() => {
      jest.advanceTimersByTime(CONTROLS_IDLE_MS * 3);
    });
    expect(bar().dataset.shown).toBe("true");
    act(() => store.getState().play());
    act(() => {
      jest.advanceTimersByTime(CONTROLS_IDLE_MS + 100);
    });
    expect(bar().dataset.shown).toBe("false");
  });

  it("a touch on the picture still hands control back; a mouse moving over it shows the bar", () => {
    const store = setup();
    act(() => {
      jest.advanceTimersByTime(CONTROLS_IDLE_MS + 100);
    });
    expect(bar().dataset.shown).toBe("false");
    const touch = screen.getByTestId("shipwreck-movie-touch");
    pointer(touch, "pointermove", { pointerType: "mouse" });
    expect(bar().dataset.shown).toBe("true");
    fireEvent.pointerDown(touch);
    expect(store.getState().movie).toBe(false);
    expect(store.getState().camera).toBe("orbit");
  });
});
