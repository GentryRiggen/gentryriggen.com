import { act, fireEvent, render, screen } from "@testing-library/react";
import { trackGame } from "@/lib/analytics/trackGame";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { simulate, type SimTrack } from "@/lib/shipwreck/sim";
import type { SimRunner } from "@/lib/shipwreck/sim/run";
import { resetWalkInput } from "@/lib/shipwreck/walk";
import { SHIP_WALKS } from "@/lib/shipwreck/walk/registry";
import { TITANIC_WALK } from "@/lib/shipwreck/walk/titanicDecks";
import { createSceneRuntime } from "@/components/shipwreck/scene/runtime";
import Hud from "../Hud";
import WalkHud from "../WalkHud";

/** Places (1.19): the walk's Places button and its panel. */

jest.mock("@/lib/analytics/trackGame", () => ({ trackGame: jest.fn() }));

const tracks = new Map<string, SimTrack>();
beforeAll(() => {
  // Every walkable ship has places now: stand a spotless stand-in beside her.
  SHIP_WALKS.fitzgerald = { deck: { ...TITANIC_WALK, ship: "fitzgerald" } };
  for (const s of [titanic, fitzgerald])
    tracks.set(s.id, simulate(s, s.realNight));
});
beforeEach(() => {
  jest.useFakeTimers();
  resetWalkInput();
  window.localStorage.clear();
  (trackGame as jest.Mock).mockClear();
});
afterAll(() => {
  delete SHIP_WALKS.fitzgerald;
});
afterEach(() => {
  jest.useRealTimers();
});

function setup(spec: ShipSpec = titanic) {
  const track = tracks.get(spec.id) as SimTrack;
  const runner: SimRunner = {
    advance: () => true,
    done: true,
    progress: () => 1,
    track: () => track,
  };
  const store = createPlaybackStore({ createRunner: () => runner });
  store.getState().start(spec, spec.realNight);
  store.getState().pump();
  const runtime = createSceneRuntime();
  render(
    <>
      <WalkHud store={store} runtime={runtime} />
      <Hud store={store} onBack={() => {}} runId={1} runtime={runtime} />
    </>
  );
  fireEvent.click(screen.getByTestId("shipwreck-walk"));
  return { store, runtime };
}

const placesButton = () => screen.queryByTestId("shipwreck-walk-places");
const panel = () => screen.queryByTestId("shipwreck-places-panel");

describe("the Places button", () => {
  it("shows only on her deck", () => {
    const { store } = setup();
    expect(placesButton()).toBeInTheDocument();
    act(() => store.getState().wentInWater());
    expect(placesButton()).toBeNull();
    act(() => store.getState().backOnDeck());
    expect(placesButton()).toBeInTheDocument();
    act(() => store.getState().boardBoat(3));
    expect(placesButton()).toBeNull();
  });

  it("is absent on a ship with no places", () => {
    setup(fitzgerald);
    expect(screen.getByTestId("shipwreck-walk-stick")).toBeInTheDocument();
    expect(placesButton()).toBeNull();
  });

  it("closes the panel when you leave her deck", () => {
    const { store } = setup();
    fireEvent.click(placesButton()!);
    expect(panel()).toBeInTheDocument();
    act(() => store.getState().wentInWater());
    act(() => store.getState().backOnDeck());
    expect(panel()).toBeNull();
  });
});

describe("the Places panel", () => {
  it("lists room and deck pictures with Go to labels, words only in the label", () => {
    setup();
    fireEvent.click(placesButton()!);
    const buttons = screen.getAllByTestId(/^shipwreck-place-(?!wipe)/);
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Go to: Grand Staircase",
      "Go to: Suite",
      "Go to: Third class cabin",
      "Go to: Scotland Road",
      "Go to: Bow",
      "Go to: Lifeboats",
      "Go to: Stern",
    ]);
    for (const b of buttons) {
      expect(b.textContent).toBe("");
      expect(b.querySelector("svg")).not.toBeNull();
    }
  });

  it("closes on a second tap of Places and on Escape", () => {
    setup();
    fireEvent.click(placesButton()!);
    fireEvent.click(placesButton()!);
    expect(panel()).toBeNull();
    fireEvent.click(placesButton()!);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(panel()).toBeNull();
  });

  it("picking a place requests the walk place, closes the panel and shows the wipe", () => {
    const { runtime } = setup();
    fireEvent.click(placesButton()!);
    fireEvent.click(screen.getByTestId("shipwreck-place-stern"));
    expect(runtime.walkPlace).toMatchObject({ area: "poop" });
    expect(runtime.walkPlace?.x).toBeCloseTo(-133);
    expect(panel()).toBeNull();
    expect(screen.getByTestId("shipwreck-walk-place-wipe")).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(1100));
    expect(screen.queryByTestId("shipwreck-walk-place-wipe")).toBeNull();
  });

  it("picking a room asks for that room", () => {
    const { runtime } = setup();
    fireEvent.click(placesButton()!);
    fireEvent.click(screen.getByTestId("shipwreck-place-grand-staircase"));
    expect(runtime.walkPlace?.area).toBe("gs-boat");
  });

  it("a place that closed since the panel drew does nothing", () => {
    const { store, runtime } = setup();
    fireEvent.click(placesButton()!);
    const room = screen.getByTestId("shipwreck-place-grand-staircase");
    // The night moves on to after the break before the panel redraws.
    act(() => {
      store.getState().seek(tracks.get("titanic")!.brokeAtT! + 60);
      fireEvent.click(room);
    });
    expect(runtime.walkPlace).toBeNull();
    expect(panel()).toBeNull();
    expect(screen.queryByTestId("shipwreck-walk-place-wipe")).toBeNull();
  });

  it("drops a room from the panel once she breaks", () => {
    const { store } = setup();
    fireEvent.click(placesButton()!);
    act(() => store.getState().seek(tracks.get("titanic")!.brokeAtT! + 60));
    expect(screen.queryByTestId("shipwreck-place-grand-staircase")).toBeNull();
    expect(screen.getByTestId("shipwreck-place-stern")).toBeInTheDocument();
  });
});
