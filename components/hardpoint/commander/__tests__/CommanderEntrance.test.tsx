import { act, fireEvent, render, screen } from "@testing-library/react";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import { setSpeaker } from "../../audio/commanderVoice";
import { GUARD_MS } from "../../cinema/useBeats";
import { forceEntries } from "../../matchup/arrivals";
import CommanderEntrance from "../CommanderEntrance";

/** The 3D, stood in for: what the matchup asks of it. */
const wake = { rush: jest.fn(), close: jest.fn() };
const openWake = jest.fn((options: unknown) => {
  void options;
  return wake;
});
jest.mock("../../matchup/wakeStage", () => ({
  openWake: (options: unknown) => openWake(options),
}));

const brix = commanderById("brix");
const LINE = "You picked the wrong hangar today.";
const scene = () => screen.getByTestId("hp-entrance");
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
/** Lets the 3D's code come down (a dynamic import). */
const settle = () => act(async () => Promise.resolve());

function show(props: { onDone?: () => void; onBack?: () => void } = {}) {
  return render(
    <CommanderEntrance
      commander={brix}
      faction="brass"
      hull={20}
      line={LINE}
      onDone={props.onDone ?? jest.fn()}
      onBack={props.onBack}
    />
  );
}

describe("the matchup's beats (0.64.0, 0.65.3)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
    wake.rush.mockClear();
    openWake.mockClear();
    forceEntries({ theirs: "drop", yours: "march" });
    setSpeaker({
      speak: () => null,
      load() {},
      hush() {},
      isTalking: () => false,
    });
  });
  afterEach(() => {
    forceEntries(null);
    setSpeaker(null);
    jest.useRealTimers();
  });

  it("a tap on the arrivals rushes the 3D to its end, once", async () => {
    show();
    // The pictures are in (or given up on), and the 3D opens.
    wait(1000);
    await settle();
    expect(openWake).toHaveBeenCalledTimes(1);
    expect(scene()).toHaveAttribute("data-beat-at", "arrive");
    wait(GUARD_MS);
    fireEvent.click(scene());
    expect(scene()).toHaveAttribute("data-beat-at", "line");
    expect(wake.rush).toHaveBeenCalledTimes(1);
    // Their line: the first tap shows it whole, the next moves on. Nothing
    // more for the 3D to do.
    const said = screen.getByTestId("hp-entrance-line");
    expect(said.querySelector("span")).not.toBeNull();
    fireEvent.click(scene());
    expect(scene()).toHaveAttribute("data-beat-at", "line");
    expect(said.querySelector("span")).toBeNull();
    fireEvent.click(scene());
    expect(scene()).toHaveAttribute("data-beat-at", "fight");
    expect(wake.rush).toHaveBeenCalledTimes(1);
  });

  it("a rush asked for before the 3D is up happens as it opens", async () => {
    show();
    wait(1000);
    // Skip before the 3D's code is down.
    fireEvent.click(screen.getByTestId("hp-entrance-skip"));
    expect(scene()).toHaveAttribute("data-beat-at", "fight");
    expect(wake.rush).not.toHaveBeenCalled();
    await settle();
    expect(openWake).toHaveBeenCalledTimes(1);
    expect(wake.rush).toHaveBeenCalledTimes(1);
  });

  it("the arrivals play on by themselves when nobody taps", async () => {
    show();
    wait(1000);
    await settle();
    wait(10_000);
    expect(scene()).not.toHaveAttribute("data-beat-at", "arrive");
    expect(wake.rush).not.toHaveBeenCalled();
  });

  it("Enter fights only once the last beat is live; Escape skips, then fights", async () => {
    const onDone = jest.fn();
    show({ onDone });
    wait(1000);
    await settle();
    wait(GUARD_MS);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(scene()).toHaveAttribute("data-beat-at", "fight");
    // Pressed through fast: not the Fight it lands on.
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onDone).not.toHaveBeenCalled();
    wait(GUARD_MS);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onDone).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it("in training (Back, no Skip) Escape goes back", async () => {
    const onBack = jest.fn();
    const onDone = jest.fn();
    show({ onBack, onDone });
    wait(1000);
    await settle();
    wait(GUARD_MS);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });
});
