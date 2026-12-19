import { act, fireEvent, render, screen } from "@testing-library/react";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import { setSpeaker } from "../../audio/commanderVoice";
import { setSoundSink } from "../../audio/sound";
import { GUARD_MS } from "../../cinema/useBeats";
import { forceEntries } from "../../matchup/arrivals";
import { CUT_AT, forcePilotWay } from "../../matchup/pilots";
import type { Pilot } from "../../duel/pilot";
import CommanderEntrance from "../CommanderEntrance";

const brix = commanderById("brix");
const LINE = "You picked the wrong hangar today.";
const scene = () => screen.getByTestId("hp-entrance");
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
/** Lets pending promises settle. */
const settle = () => act(async () => Promise.resolve());

function show(
  props: { onDone?: () => void; onBack?: () => void; pilot?: Pilot } = {}
) {
  return render(
    <CommanderEntrance
      commander={brix}
      pilot={props.pilot}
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
    forceEntries({ theirs: "slam", yours: "scan" });
    forcePilotWay("dark");
    setSpeaker({
      speak: () => null,
      load() {},
      hush() {},
      isTalking: () => false,
    });
  });
  afterEach(() => {
    forceEntries(null);
    forcePilotWay(null);
    setSpeaker(null);
    setSoundSink(null);
    jest.useRealTimers();
  });

  it("the painted Walkers arrive their own ways (0.71.0)", async () => {
    show();
    wait(1000);
    await settle();
    expect(scene()).toHaveAttribute("data-beat-at", "arrive");
    expect(scene().querySelector('[data-entry="slam"]')).not.toBeNull();
    expect(scene().querySelector('[data-entry="scan"]')).not.toBeNull();
    wait(GUARD_MS);
    fireEvent.click(scene());
    expect(scene()).toHaveAttribute("data-beat-at", "line");
    // Their line: the first tap shows it whole, the next moves on.
    const said = screen.getByTestId("hp-entrance-line");
    expect(said.querySelector("span")).not.toBeNull();
    fireEvent.click(scene());
    expect(said.querySelector("span")).toBeNull();
    fireEvent.click(scene());
    expect(scene()).toHaveAttribute("data-beat-at", "fight");
  });

  it("the arrivals play on by themselves when nobody taps", async () => {
    show();
    wait(1000);
    await settle();
    wait(10_000);
    expect(scene()).not.toHaveAttribute("data-beat-at", "arrive");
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

  it("the pilots square up in front of their Walkers (0.80.0)", async () => {
    show();
    wait(1000);
    await settle();
    const theirs = screen.getByTestId("hp-duelist-theirs");
    const yours = screen.getByTestId("hp-duelist-yours");
    expect(theirs).toHaveAttribute("data-way", "dark");
    expect(yours).toHaveAttribute("data-way", "dark");
    expect(theirs.querySelector("img")?.getAttribute("src")).toContain(
      "duel-brix"
    );
    expect(yours.querySelector("img")?.getAttribute("src")).toContain(
      "duel-you-"
    );
  });

  it("the light comes up on them, and a tap brings it up at once (0.80.4)", async () => {
    show();
    wait(1000);
    await settle();
    expect(scene()).toHaveAttribute("data-way", "dark");
    // Silhouettes against their Walkers' floodlights first.
    for (const side of ["theirs", "yours"]) {
      const pilot = screen.getByTestId(`hp-duelist-${side}`);
      expect(pilot.querySelector(".hp-duo-dark")).not.toBeNull();
      expect(pilot.querySelector(".hp-duo-bloom")).not.toBeNull();
    }
    const camera = scene().querySelector(".hp-cam-near");
    const light = scene().querySelector(".hp-show-dim");
    expect(camera).not.toHaveClass("hp-beat-cut");
    wait(GUARD_MS);
    fireEvent.click(scene());
    expect(camera).toHaveClass("hp-beat-cut");
    expect(light?.closest(".hp-beat-cut")).not.toBeNull();
  });

  it("the hard cut lands on a hit", async () => {
    forcePilotWay("cut");
    // Walkers that make no stomp of their own.
    forceEntries({ theirs: "seam", yours: "scan" });
    const heard: string[] = [];
    setSoundSink((name) => heard.push(name));
    show();
    wait(1000);
    await settle();
    expect(scene().querySelector(".hp-show-black")).not.toBeNull();
    expect(scene().querySelector(".hp-duo-dark")).toBeNull();
    wait(CUT_AT * 1000 + 50);
    expect(heard).toContain("stomp");
  });

  it("another player is shown as nobody in particular", async () => {
    const pilot: Pilot = {
      name: "Copper Gull",
      faction: "quiet",
      rank: 4,
      stage: "armed",
      who: "them-quiet",
      noise: 0.2,
      isSharp: false,
      paint: null,
      look: "",
      note: "Another player built this deck.",
      trophy: null,
      wears: null,
    };
    show({ pilot });
    wait(1000);
    await settle();
    const src = screen
      .getByTestId("hp-duelist-theirs")
      .querySelector("img")
      ?.getAttribute("src");
    expect(src).toContain("duel-anyone-quiet");
    expect(screen.getByText("Copper Gull")).toBeInTheDocument();
  });
});
