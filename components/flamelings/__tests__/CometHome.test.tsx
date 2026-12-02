import { act, fireEvent, render, screen } from "@testing-library/react";
import { createPet, emptySave } from "@/lib/flamelings/actions";
import { resetClock, setNow } from "@/lib/flamelings/clock";
import {
  finishComet,
  resetPlayTuning,
  tunePlay,
} from "@/lib/flamelings/playTuning";
import { writeSave } from "@/lib/flamelings/save";
import { useFlamelings } from "@/lib/flamelings/store";
import type { Memorial, Pet } from "@/lib/flamelings/types";
import CometHome from "../CometHome";
import MemoryGrove from "../MemoryGrove";

jest.mock("canvas-confetti", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("@/lib/analytics/trackGame", () => ({ trackGame: jest.fn() }));

const NOON = new Date(2026, 10, 17, 12).getTime();
const look = { colour: "ember", shape: "flame", eyes: "round" } as const;
const pet = (patch: Partial<Pet> = {}): Pet => ({
  ...createPet({ id: "p1", name: "Pip", look, now: NOON }),
  ...patch,
});
const grave: Memorial = {
  id: "gone",
  name: "Wisp",
  look,
  worn: { hat: null, face: null, neck: null },
  level: 4,
  form: null,
  daysLived: 6,
  bornAt: NOON - 12 * 86_400_000,
  outAt: NOON - 86_400_000,
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOON });
  window.localStorage.clear();
  resetClock();
  setNow(NOON);
  useFlamelings.setState(useFlamelings.getInitialState(), true);
});
afterEach(() => {
  jest.useRealTimers();
  resetClock();
  resetPlayTuning();
});

/** Lets the game run for `seconds` of (fake) time, a frame at a time. */
function run(seconds: number) {
  act(() => {
    jest.advanceTimersByTime(seconds * 1000);
  });
}

describe("Comet Home", () => {
  it("plays all the way through untouched and calls onDone with the stars", () => {
    tunePlay({ comet: 20 });
    const onDone = jest.fn();
    const onClose = jest.fn();
    render(
      <CometHome
        hero={pet()}
        friends={[pet({ id: "f1", name: "Fizz" })]}
        onDone={onDone}
        onClose={onClose}
      />
    );
    const game = screen.getByRole("dialog", { name: "Comet Home" });
    expect(game).toHaveAttribute("data-phase", "intro");
    expect(screen.getAllByTestId("comet-friend")).toHaveLength(1);
    // Steering is optional, but works with a finger anywhere.
    fireEvent.pointerDown(game, { clientX: 300, clientY: 400 });
    run(0.3);
    expect(game).toHaveAttribute("data-phase", "rise");
    run(5);
    expect(game).toHaveAttribute("data-phase", "boom");
    expect(screen.getByTestId("comet-fireworks")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Welcome home, Pip!" }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(expect.any(Number));
    expect(onClose).not.toHaveBeenCalled();
    // A second tap does not count twice.
    fireEvent.click(screen.getByTestId("comet-done"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("can be skipped to the finale by the test hook", () => {
    const onDone = jest.fn();
    render(<CometHome hero={pet()} onDone={onDone} onClose={jest.fn()} />);
    act(() => {
      expect(finishComet()).toBe(true);
    });
    expect(screen.getByTestId("comet-home")).toHaveAttribute(
      "data-phase",
      "boom"
    );
    run(3);
    fireEvent.click(screen.getByTestId("comet-done"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("the X leaves without relighting before the landing", () => {
    const onDone = jest.fn();
    const onClose = jest.fn();
    render(<CometHome hero={pet()} onDone={onDone} onClose={onClose} />);
    run(2);
    fireEvent.click(screen.getByRole("button", { name: "Stop and go back" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe("bringing a flameling back from the Memory Grove", () => {
  it("flies it home, puts it on the shelf and opens its screen with a card", () => {
    writeSave({ ...emptySave(NOON), memorial: [grave] });
    useFlamelings.getState().init();
    useFlamelings.getState().go({ screen: "grove" });
    render(<MemoryGrove />);
    fireEvent.click(screen.getByRole("button", { name: "Bring Wisp back" }));
    act(() => {
      finishComet();
    });
    run(3);
    fireEvent.click(
      screen.getByRole("button", { name: "Welcome home, Wisp!" })
    );
    const state = useFlamelings.getState();
    expect(state.save.memorial).toEqual([]);
    expect(state.save.pets[0]).toMatchObject({
      id: "gone",
      name: "Wisp",
      level: 4,
      state: "alive",
    });
    expect(state.view).toEqual({ screen: "pet", petId: "gone" });
    expect(state.celebrations).toContainEqual({
      kind: "relit",
      petId: "gone",
    });
  });

  it("cannot bring one back while the shelf is full", () => {
    const pets = Array.from({ length: 8 }, (_, i) => pet({ id: `p${i}` }));
    useFlamelings.setState({
      ready: true,
      save: { ...emptySave(NOON), pets, memorial: [grave] },
    });
    render(<MemoryGrove />);
    expect(
      screen.getByRole("button", { name: "Bring Wisp back" })
    ).toBeDisabled();
    expect(screen.getByTestId("shelf-full")).toBeInTheDocument();
  });

  it("relights an ember through the store, like the third feed", () => {
    writeSave({
      ...emptySave(NOON),
      pets: [pet({ state: "ember", emberAt: NOON, glow: 0, fuel: 0 })],
    });
    useFlamelings.getState().init();
    const events = useFlamelings.getState().relight("p1");
    expect(events).toContainEqual({ type: "state", to: "relit" });
    expect(events).toContainEqual({ type: "care", action: "relight" });
    expect(useFlamelings.getState().save.pets[0].state).toBe("alive");
    expect(useFlamelings.getState().celebrations).toContainEqual({
      kind: "relit",
      petId: "p1",
    });
  });
});
