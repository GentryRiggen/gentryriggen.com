import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  arrival,
  diveInput,
  findsFor,
  partArrivals,
  resetDiveInput,
  sightStop,
  type PlacedSight,
} from "@/lib/shipwreck/dive";
import { createPlaybackStore, type DiveState } from "@/lib/shipwreck/playback";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { buildDive } from "@/components/shipwreck/scene/diveCamera";
import {
  createSceneRuntime,
  type SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import DiveHud, { metresText, tripText } from "../DiveHud";

// jsdom has no PointerEvent: a MouseEvent with a pointer id stands in.
class TestPointerEvent extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
  }
}
if (typeof window.PointerEvent === "undefined")
  (window as unknown as { PointerEvent: unknown }).PointerEvent =
    TestPointerEvent;

/** The Titanic broken in two on her floor: a hand-made last frame. */
function brokenOnFloor(): SimTrack {
  const floor = -titanic.seaDepthM;
  const body = (part: BodyPose["part"], x: number): BodyPose => ({
    part,
    x,
    y: 0,
    z: floor,
    pitch: 0,
    roll: 0,
    yaw: 0,
  });
  return {
    frames: [
      {
        t: 9000,
        realT: 9000,
        bodies: [body("stern", -200), body("bow", 600)],
        water: [],
        waterAboardT: 0,
        trimDeg: 0,
        listDeg: 0,
        power: 0,
        groundedParts: [],
      },
    ],
    events: [],
    outcome: "sank",
    sankAtT: 0,
    brokeAtT: 0,
    breakX: -27,
    endT: 9000,
  };
}

const FINDS = findsFor("titanic");
const [A, B, C, D] = FINDS;

/**
 * A dive on the Titanic's broken wreck: the sub where the way down
 * leaves it, and four finds placed ahead of it (40, 60, 80 and 100 m).
 */
function setup(dive: Partial<DiveState> = {}) {
  const store = createPlaybackStore();
  store.setState({
    dive: {
      phase: "on",
      from: "end",
      seq: 1,
      found: [],
      lastFound: null,
      ...dive,
    },
  });
  const runtime: SceneRuntime = createSceneRuntime();
  const built = buildDive(
    brokenOnFloor(),
    titanic,
    store.getState().dive.found
  );
  const d = built.runtime;
  d.sub.x = 0;
  d.sub.y = 0;
  d.sub.z = -3700;
  d.depthM = 3700;
  d.sub.yaw = 0;
  d.sub.pitch = 0;
  d.targets = [A, B, C, D].map((f, i) => ({
    id: f.id,
    look: f.look,
    pos: [40 + 20 * i, 0, -3700],
  }));
  runtime.dive = d;
  const onLeave = jest.fn();
  render(
    <DiveHud store={store} runtime={runtime} ship="titanic" onLeave={onLeave} />
  );
  return { store, runtime, onLeave };
}

afterEach(() => resetDiveInput());

describe("DiveHud", () => {
  it("shows the depth and Back up leaves", () => {
    const { onLeave } = setup();
    expect(screen.getByTestId("shipwreck-dive-depth")).toHaveTextContent(
      "3700 m"
    );
    fireEvent.click(screen.getByTestId("shipwreck-dive-leave"));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("says what a sight by the sub is, and Go takes the sub to one", async () => {
    const { runtime } = setup();
    const sight: PlacedSight = {
      sight: {
        id: "bus",
        look: "bus",
        name: "The bus",
        line: "The real lake has a whole bus on the bottom.",
        ahead: 0,
        side: -8,
        turn: 0,
        long: 9.6,
        wide: 2.5,
        high: 2.9,
      },
      pos: [10, -8, -3800],
      yaw: 0,
    };
    const d = runtime.dive!;
    d.sights = [sight];
    expect(screen.queryByTestId("shipwreck-dive-sight")).toBeNull();
    d.sight = sight;
    await waitFor(() =>
      expect(screen.getByTestId("shipwreck-dive-sight")).toHaveTextContent(
        "The real lake has a whole bus on the bottom."
      )
    );
    fireEvent.click(screen.getByTestId("shipwreck-dive-found"));
    fireEvent.click(screen.getByTestId("shipwreck-dive-go-bus"));
    const stop = sightStop(sight, d.lie.centre);
    expect(runtime.divePlace).toMatchObject({ x: stop.to[0], y: stop.to[1] });
  });

  it("holds the up and down buttons while pressed, and lets go anywhere", () => {
    setup();
    fireEvent.pointerDown(screen.getByTestId("shipwreck-dive-up"));
    expect(diveInput.rise).toBe(1);
    fireEvent.pointerUp(window);
    expect(diveInput.rise).toBe(0);
    fireEvent.pointerDown(screen.getByTestId("shipwreck-dive-down"));
    expect(diveInput.rise).toBe(-1);
    fireEvent.pointerCancel(window);
    expect(diveInput.rise).toBe(0);
  });

  it("ignores a mouse's right or middle button", () => {
    setup();
    const up = screen.getByTestId("shipwreck-dive-up");
    fireEvent.pointerDown(up, { button: 2, pointerType: "mouse" });
    expect(diveInput.rise).toBe(0);
    fireEvent.pointerDown(up, { button: 1, pointerType: "mouse" });
    expect(diveInput.rise).toBe(0);
    fireEvent.pointerDown(up, { button: 0, pointerType: "mouse" });
    expect(diveInput.rise).toBe(1);
  });

  it("keeps holding when another finger lifts; only the pressing one lets go", () => {
    setup();
    fireEvent.pointerDown(screen.getByTestId("shipwreck-dive-up"), {
      pointerId: 2,
    });
    expect(diveInput.rise).toBe(1);
    // The stick's finger lifts: still rising.
    fireEvent.pointerUp(window, { pointerId: 1 });
    fireEvent.pointerCancel(window, { pointerId: 3 });
    expect(diveInput.rise).toBe(1);
    fireEvent.pointerUp(window, { pointerId: 2 });
    expect(diveInput.rise).toBe(0);
    // A lift of the old finger later does nothing to a new hold.
    fireEvent.pointerDown(screen.getByTestId("shipwreck-dive-down"), {
      pointerId: 4,
    });
    fireEvent.pointerUp(window, { pointerId: 2 });
    expect(diveInput.rise).toBe(-1);
    fireEvent.pointerCancel(window, { pointerId: 4 });
    expect(diveInput.rise).toBe(0);
  });

  it("lets go when the page loses focus or is hidden (no lift ever comes)", () => {
    setup();
    fireEvent.pointerDown(screen.getByTestId("shipwreck-dive-up"), {
      pointerId: 1,
    });
    fireEvent.blur(window);
    expect(diveInput.rise).toBe(0);
    fireEvent.pointerDown(screen.getByTestId("shipwreck-dive-down"), {
      pointerId: 1,
    });
    const hidden = jest
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");
    try {
      fireEvent(document, new Event("visibilitychange"));
    } finally {
      hidden.mockRestore();
    }
    expect(diveInput.rise).toBe(0);
  });

  it("a keyboard nudge stops on its own, and a new one restarts the clock", () => {
    jest.useFakeTimers();
    try {
      setup();
      const up = screen.getByTestId("shipwreck-dive-up");
      fireEvent.click(up, { detail: 0 });
      expect(diveInput.rise).toBe(1);
      act(() => jest.advanceTimersByTime(400));
      fireEvent.click(up, { detail: 0 });
      // The first nudge's timer would have stopped it here.
      act(() => jest.advanceTimersByTime(400));
      expect(diveInput.rise).toBe(1);
      act(() => jest.advanceTimersByTime(300));
      expect(diveInput.rise).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it("counts only the finds this wreck can show", () => {
    // One placed find found, and one the wreck cannot show (not counted).
    setup({ found: [A.id, "not-on-this-wreck"] });
    expect(screen.getByTestId("shipwreck-dive-found")).toHaveTextContent(
      "★ 1 of 4"
    );
    fireEvent.click(screen.getByTestId("shipwreck-dive-found"));
    const list = screen.getByTestId("shipwreck-dive-list");
    expect(list).toHaveTextContent(A.name);
    expect(screen.getByTestId(`shipwreck-dive-item-${B.id}`)).toHaveTextContent(
      "?"
    );
  });

  it("slides up a find's card with its name, line and fact; a tap puts it away", () => {
    const { store } = setup();
    expect(screen.queryByTestId("shipwreck-find-card")).toBeNull();
    act(() => store.getState().foundDive(B.id));
    const card = screen.getByTestId("shipwreck-find-card");
    expect(card).toHaveTextContent(B.name);
    expect(card).toHaveTextContent(B.line);
    expect(card).toHaveTextContent(B.fact);
    fireEvent.click(card);
    expect(screen.queryByTestId("shipwreck-find-card")).toBeNull();
    // The next find brings a new card.
    act(() => store.getState().foundDive(C.id));
    expect(screen.getByTestId("shipwreck-find-card")).toHaveTextContent(C.name);
  });

  it("puts the card away once the sub has moved on 20 m", async () => {
    const { store, runtime } = setup();
    act(() => store.getState().foundDive(A.id));
    expect(screen.getByTestId("shipwreck-find-card")).toBeInTheDocument();
    // Let the frame loop see where it was found.
    await act(() => new Promise((r) => setTimeout(r, 50)));
    runtime.dive!.sub.x += 25;
    await waitFor(() =>
      expect(screen.queryByTestId("shipwreck-find-card")).toBeNull()
    );
  });

  it("pings the sonar: an arrow with how far, or 'You found them all!'", () => {
    const { store, runtime } = setup();
    fireEvent.click(screen.getByTestId("shipwreck-dive-sonar"));
    const arrow = screen.getByTestId("shipwreck-dive-arrow");
    expect(arrow).toHaveTextContent("40 m");
    expect(arrow).toHaveAttribute("data-pointing", "true");
    expect(runtime.dive!.pings).toBe(1);
    for (const f of [A, B, C, D]) runtime.dive!.found.add(f.id);
    act(() => store.getState().foundDive(A.id));
    fireEvent.click(screen.getByTestId("shipwreck-dive-sonar"));
    expect(screen.getByTestId("shipwreck-dive-arrow")).toHaveTextContent(
      "You found them all!"
    );
    expect(runtime.dive!.pings).toBe(2);
  });

  it("turns the sonar's arrow toward the find before its first paint", () => {
    const { runtime } = setup();
    // Facing left (a quarter turn to port): the find ahead on x is to the
    // right on screen.
    runtime.dive!.sub.yaw = Math.PI / 2;
    fireEvent.click(screen.getByTestId("shipwreck-dive-sonar"));
    expect(
      screen.getByTestId("shipwreck-dive-sonar-arrow").style.transform
    ).toBe("rotate(90deg)");
  });

  it("closes the found list when a find's card arrives", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("shipwreck-dive-found"));
    expect(screen.getByTestId("shipwreck-dive-list")).toBeInTheDocument();
    act(() => store.getState().foundDive(A.id));
    expect(screen.getByTestId("shipwreck-find-card")).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-dive-list")).toBeNull();
  });

  it("a Go on the way down arrives first, so the place is not lost", () => {
    const { store, runtime } = setup({ phase: "down" });
    fireEvent.click(screen.getByTestId("shipwreck-dive-found"));
    fireEvent.click(screen.getByTestId("shipwreck-dive-go-stern"));
    expect(store.getState().dive.phase).toBe("on");
    expect(runtime.divePlace).not.toBeNull();
  });

  it("a Go on the way down times the trip from the arrival, not the sub on its way", () => {
    const { runtime } = setup({ phase: "down" });
    const d = runtime.dive!;
    // Mid-descent, far above where it will arrive.
    d.sub.z = -1500;
    const lie = d.lie;
    const vis = d.site.water.visibilityM;
    const stern = partArrivals(lie, titanic, vis).find(
      (p) => p.id === "stern"
    )!;
    const at = arrival(lie, titanic, vis).to;
    fireEvent.click(screen.getByTestId("shipwreck-dive-found"));
    fireEvent.click(screen.getByTestId("shipwreck-dive-go-stern"));
    expect(screen.getByTestId("shipwreck-dive-trip")).toHaveTextContent(
      tripText(
        Math.hypot(
          stern.to[0] - at[0],
          stern.to[1] - at[1],
          stern.to[2] - at[2]
        )
      )
    );
  });

  it("goes to a part of the wreck from the list, saying how long the real drive is", () => {
    const { runtime } = setup();
    fireEvent.click(screen.getByTestId("shipwreck-dive-found"));
    expect(screen.getByTestId("shipwreck-dive-go-bow")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-dive-go-stern")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-dive-go-debris")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("shipwreck-dive-go-stern"));
    const place = runtime.divePlace;
    expect(place).not.toBeNull();
    // The stern part lies about 200 m aft of the sub: some minutes away.
    expect(place!.x).toBeLessThan(-100);
    expect(screen.getByTestId("shipwreck-dive-trip")).toHaveTextContent(
      /^About \d+ minutes at full speed\.$/
    );
    expect(screen.getByTestId("shipwreck-dive-go-fade")).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-dive-list")).toBeNull();
  });

  it("on the way down: the real trip's time, and a tap skips it", () => {
    const { store } = setup({ phase: "down" });
    expect(screen.getByTestId("shipwreck-dive-lead-in")).toHaveTextContent(
      "The real trip down takes about 2 hours."
    );
    expect(screen.queryByTestId("shipwreck-dive-sonar")).toBeNull();
    fireEvent.click(screen.getByTestId("shipwreck-dive-skip"));
    expect(store.getState().dive.phase).toBe("on");
    expect(screen.getByTestId("shipwreck-dive-sonar")).toBeInTheDocument();
  });

  it("shows nothing when the dive is off", () => {
    setup({ phase: "off" });
    expect(screen.queryByTestId("shipwreck-dive-hud")).toBeNull();
  });
});

describe("the dive's words", () => {
  it("rounds metres kindly", () => {
    expect(metresText(3.4)).toBe("3 m");
    expect(metresText(0.2)).toBe("1 m");
    expect(metresText(41)).toBe("40 m");
    expect(metresText(43)).toBe("45 m");
    expect(metresText(Number.NaN)).toBe("1 m");
  });

  it("says how long a drive takes at full speed (1 m/s)", () => {
    expect(tripText(20)).toBe("Less than a minute at full speed.");
    expect(tripText(70)).toBe("About a minute at full speed.");
    expect(tripText(780)).toBe("About 13 minutes at full speed.");
  });
});
