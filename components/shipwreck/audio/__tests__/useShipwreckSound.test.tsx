import { act, render } from "@testing-library/react";
import { createFakeAudio } from "@/components/game-audio/testing/fakeAudio";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { concordia } from "@/lib/shipwreck/ships/concordia";
import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { createSceneRuntime } from "@/components/shipwreck/scene/runtime";
import type { SceneRuntime } from "@/components/shipwreck/scene/runtime";
import { buildDive } from "@/components/shipwreck/scene/diveCamera";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { playDiveCue } from "../dive";
import { useShipwreckSound } from "../useShipwreckSound";
import { playCue } from "../voices";

jest.mock("../dive", () => {
  const actual = jest.requireActual("../dive");
  return { ...actual, playDiveCue: jest.fn(actual.playDiveCue) };
});

jest.mock("../voices", () => {
  const actual = jest.requireActual("../voices");
  return { ...actual, playCue: jest.fn(actual.playCue) };
});

const audio = createFakeAudio();
let current: VoiceEngine | null = null;
const listeners: ((e: VoiceEngine) => void)[] = [];
const fakeResilient = {
  isSupported: () => true,
  engine: () => current,
  onEngine: (l: (e: VoiceEngine) => void) => {
    listeners.push(l);
    return () => {};
  },
};
jest.mock("@/components/game-audio/useResilientAudio", () => ({
  useResilientAudio: () => fakeResilient,
}));

function makeEngine(): VoiceEngine {
  const ctx = new (
    window as unknown as { AudioContext: new () => AudioContext }
  ).AudioContext();
  return {
    ctx,
    bus: ctx.createGain(),
    white: ctx.createBuffer(1, 1, 100),
    brown: ctx.createBuffer(1, 1, 100),
  };
}

interface ProbeProps {
  store: ReturnType<typeof createPlaybackStore>;
  active: boolean;
  enabled: boolean;
  runtime?: SceneRuntime;
}
function Probe({ store, active, enabled, runtime }: ProbeProps) {
  useShipwreckSound(store, active, enabled, runtime);
  return null;
}

describe("useShipwreckSound", () => {
  beforeEach(() => {
    audio.install();
    audio.reset();
    current = makeEngine();
  });
  afterEach(() => audio.uninstall());

  /** The night bus: the first gain wired straight into the engine's bus. */
  function nightBus(engine: VoiceEngine) {
    return audio.nodes.find((n) =>
      n.connect.mock.calls.some((c: unknown[]) => c[0] === engine.bus)
    );
  }

  it("silences everything at once when sound goes off, and back on", () => {
    const engine = current!;
    const store = createPlaybackStore();
    const { rerender } = render(<Probe store={store} active enabled />);
    act(() => store.getState().start(titanic, titanic.realNight));
    act(() => store.getState().pump(20));
    const bus = nightBus(engine);
    expect(bus).toBeTruthy();
    rerender(<Probe store={store} active enabled={false} />);
    const off = bus!.gain.setTargetAtTime.mock.calls.at(-1);
    expect(off?.[0]).toBe(0);
    rerender(<Probe store={store} active enabled />);
    const on = bus!.gain.setTargetAtTime.mock.calls.at(-1);
    expect(on?.[0]).toBe(1);
  });

  it("keeps the beds through a hidden spell and refreshes them on show", () => {
    const store = createPlaybackStore();
    render(<Probe store={store} active enabled />);
    act(() => store.getState().start(titanic, titanic.realNight));
    act(() => store.getState().pump(20));
    const sources = audio.sources.length;
    expect(sources).toBeGreaterThan(0);
    const engine = current;
    // Hidden: the kit hands out no engine; a store change lands meanwhile.
    current = null;
    // Past the beds' 0.2 s update gap, so this change reaches them.
    const now = jest
      .spyOn(performance, "now")
      .mockReturnValue(performance.now() + 10_000);
    act(() => store.getState().pause());
    now.mockRestore();
    for (const s of audio.sources) expect(s.stop).not.toHaveBeenCalled();
    // Shown again with the same context: nothing rebuilt, nothing stopped.
    current = engine;
    jest.useFakeTimers();
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      jest.runAllTimers();
    });
    jest.useRealTimers();
    expect(audio.sources.length).toBe(sources);
    for (const s of audio.sources) expect(s.stop).not.toHaveBeenCalled();
  });

  it("plays her afternoon's cues and engines bed for the Lusitania", () => {
    const store = createPlaybackStore();
    render(<Probe store={store} active enabled />);
    act(() => store.getState().start(lusitania, lusitania.realNight));
    const before = audio.sources.length;
    act(() => store.getState().pump(1));
    // The torpedo thud (t = 0) sounds, with beds built on the same engine.
    expect(audio.sources.length).toBeGreaterThan(before);
  });

  it("hears the walk: a splash on going in, even while paused", () => {
    jest.useFakeTimers();
    try {
      const mock = playCue as jest.Mock;
      const store = createPlaybackStore();
      const runtime = createSceneRuntime();
      render(<Probe store={store} active enabled runtime={runtime} />);
      act(() => store.getState().start(titanic, titanic.realNight));
      act(() => store.getState().pump(20));
      act(() => store.getState().pause());
      act(() => store.getState().startWalk());
      mock.mockClear();
      const cues = () => mock.mock.calls.map((c) => c[1]);
      // Paused: the walk timer hears it.
      runtime.walkSplash += 1;
      act(() => store.getState().wentInWater());
      act(() => jest.advanceTimersByTime(1000));
      expect(cues().filter((c) => c === "splash")).toHaveLength(1);
      // Walk off: no more walk cues.
      act(() => store.getState().leaveWalk());
      mock.mockClear();
      runtime.walkSplash += 1;
      act(() => jest.advanceTimersByTime(5000));
      expect(cues()).not.toContain("splash");
    } finally {
      jest.useRealTimers();
    }
  });

  it("passes where the walker is and how wet it is: far creaks inside her over 15°", () => {
    jest.useFakeTimers();
    try {
      const mock = playCue as jest.Mock;
      const store = createPlaybackStore();
      const runtime = createSceneRuntime();
      render(<Probe store={store} active enabled runtime={runtime} />);
      act(() => store.getState().start(concordia, concordia.realNight));
      act(() => store.getState().pump(100000));
      act(() => store.getState().pause());
      // About 25° of heel (her real night, before the rooms close).
      act(() => store.getState().seek(3500));
      act(() => store.getState().startWalk());
      const cues = () => mock.mock.calls.map((c) => c[1]);
      // On her open deck: no groans from inside.
      mock.mockClear();
      runtime.walkInside = false;
      runtime.walkWet = 1;
      act(() => jest.advanceTimersByTime(2000));
      expect(cues()).not.toContain("creakFar");
      // Inside her: the hull groans around them.
      runtime.walkInside = true;
      act(() => jest.advanceTimersByTime(2000));
      expect(cues()).toContain("creakFar");
    } finally {
      jest.useRealTimers();
    }
  });

  it("builds the storm beds and plays her swell at t = 0 for the Fitzgerald", () => {
    const mock = playCue as jest.Mock;
    const store = createPlaybackStore();
    render(<Probe store={store} active enabled />);
    act(() => store.getState().start(fitzgerald, fitzgerald.realNight));
    mock.mockClear();
    const before = audio.sources.length;
    act(() => store.getState().pump(1));
    expect(audio.sources.length).toBeGreaterThan(before);
    expect(store.getState().t).toBe(0);
    // Her collision event at t = 0 is the storm's swell, once playback moves.
    act(() => store.getState().play());
    act(() => store.getState().tick(0.1, 0));
    expect(mock.mock.calls.map((c) => c[1])).toContain("swell");
  });

  it("hears the dive (R28): a thud, a chime and a ping once each, silent with sound off", () => {
    jest.useFakeTimers();
    try {
      const mock = playDiveCue as jest.Mock;
      const store = createPlaybackStore();
      const runtime = createSceneRuntime();
      const { rerender } = render(
        <Probe store={store} active enabled runtime={runtime} />
      );
      const track: SimTrack = {
        frames: [
          {
            t: 9000,
            realT: 9000,
            bodies: [
              {
                part: "whole",
                x: 0,
                y: 0,
                z: -titanic.seaDepthM,
                pitch: 0,
                roll: 0,
                yaw: 0,
              },
            ],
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
        brokeAtT: null,
        breakX: null,
        endT: 9000,
      };
      act(() => store.getState().start(titanic, titanic.realNight));
      act(() => store.getState().pump(20));
      runtime.dive = buildDive(track, titanic, []).runtime;
      act(() =>
        store.setState({
          camera: "dive",
          playing: false,
          dive: {
            phase: "on",
            from: "end",
            seq: 1,
            found: [],
            lastFound: null,
          },
        })
      );
      act(() => jest.advanceTimersByTime(300));
      mock.mockClear();
      const cues = () => mock.mock.calls.map((c) => c[1]);
      runtime.dive.bumps += 1;
      runtime.dive.finds += 1;
      runtime.dive.pings += 1;
      act(() => jest.advanceTimersByTime(300));
      expect(cues().sort()).toEqual(["chime", "ping", "thud"]);
      // Sound off: nothing plays.
      rerender(
        <Probe store={store} active enabled={false} runtime={runtime} />
      );
      mock.mockClear();
      runtime.dive.bumps += 1;
      runtime.dive.pings += 1;
      act(() => jest.advanceTimersByTime(3000));
      expect(cues()).toEqual([]);
      // The dive over: no more dive cues.
      rerender(<Probe store={store} active enabled runtime={runtime} />);
      act(() => store.getState().leaveDive());
      runtime.dive.bumps += 1;
      act(() => jest.advanceTimersByTime(3000));
      expect(cues()).toEqual([]);
    } finally {
      jest.useRealTimers();
    }
  });
});
