import { act, render } from "@testing-library/react";
import { diveInput, inBeam } from "@/lib/shipwreck/dive";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { simulate, type SimTrack } from "@/lib/shipwreck/sim";
import type { SimRunner } from "@/lib/shipwreck/sim/run";
import { walkInput } from "@/lib/shipwreck/walk";
import { LEAD_IN_S } from "../diveCamera";
import DiveRunner from "../DiveRunner";
import { createSceneRuntime } from "../runtime";
import { sceneHooks } from "../sceneHooks";

/**
 * The dive runner on the real Titanic night's wreck, its frame loop
 * driven by hand (useFrame mocked, as WalkRunner.test.tsx).
 */

type FrameFn = (state: { clock: { elapsedTime: number } }, dt: number) => void;
const mockFrames: FrameFn[] = [];
jest.mock("@react-three/fiber", () => ({
  useFrame: (fn: FrameFn) => {
    mockFrames.push(fn);
  },
}));

let track: SimTrack;
beforeAll(() => {
  track = simulate(titanic, titanic.realNight);
});
beforeEach(() => {
  mockFrames.length = 0;
});
afterEach(() => {
  walkInput.forward = 0;
  walkInput.strafe = 0;
  diveInput.rise = 0;
});

function setup() {
  const runner: SimRunner = {
    advance: () => true,
    done: true,
    progress: () => 1,
    track: () => track,
  };
  const store = createPlaybackStore({ createRunner: () => runner });
  store.getState().start(titanic, titanic.realNight);
  store.getState().pump();
  const runtime = createSceneRuntime();
  const view = render(
    <DiveRunner store={store} runtime={runtime} spec={titanic} />
  );
  const frame = (dt = 1 / 30) => {
    const fn = mockFrames[mockFrames.length - 1];
    fn({ clock: { elapsedTime: 0 } }, dt);
  };
  return { store, runtime, frame, hooks: sceneHooks(store, runtime), view };
}

describe("DiveRunner", () => {
  it("does nothing until a dive starts", () => {
    const { runtime, frame } = setup();
    frame();
    expect(runtime.dive).toBeNull();
    expect(runtime.walker).toBeNull();
  });

  it("sinks down the way in over 6 s, then dives", () => {
    const { store, runtime, frame, hooks } = setup();
    expect(hooks.startDive()).toBe(true);
    frame();
    const d = runtime.dive!;
    expect(d).not.toBeNull();
    expect(d.site.story).toBe("titanic");
    expect(d.targets.length).toBeGreaterThan(0);
    const top = d.sub.z;
    // The eyes in three.js axes: earth z up is three y.
    expect(runtime.walker!.pos[1]).toBeCloseTo(top, 6);
    for (let i = 0; i < 30 * 3; i += 1) frame();
    expect(store.getState().dive.phase).toBe("down");
    expect(runtime.dive!.sub.z).toBeLessThan(top);
    expect(runtime.dive!.arrivingS).toBeGreaterThan(2);
    for (let i = 0; i < 30 * 3 + 2; i += 1) frame();
    expect(store.getState().dive.phase).toBe("on");
    expect(runtime.dive!.arrivingS).toBe(0);
    const info = hooks.getDive()!;
    expect(info.phase).toBe("on");
    expect(info.depthM).toBeCloseTo(-info.z, 9);
    expect(info.site).toBe("titanic");
    expect(info.nearest).not.toBeNull();
    expect(LEAD_IN_S).toBe(6);
  });

  it("skips the way down, moves with the stick and the up button", () => {
    const { runtime, frame, hooks } = setup();
    hooks.startDive();
    frame();
    hooks.skipDiveDown();
    frame();
    const at = { ...runtime.dive!.sub };
    hooks.setDiveInput(0, 0, 1);
    for (let i = 0; i < 60; i += 1) frame();
    expect(runtime.dive!.sub.z).toBeGreaterThan(at.z + 0.3);
    hooks.setDiveInput(0, 0, 0);
    expect(diveInput.rise).toBe(0);
  });

  it("finds a find held in the beam and tells the store once", () => {
    const { store, runtime, frame, hooks } = setup();
    hooks.startDive();
    frame();
    hooks.skipDiveDown();
    frame();
    const t = runtime.dive!.targets.find((k) => k.id === "anchors")!;
    // 8 m off, level with it, looking straight at it.
    const p = [t.pos[0] + 8, t.pos[1], t.pos[2]];
    hooks.placeDive(p[0], p[1], p[2], Math.PI, 0);
    frame();
    const sub = runtime.dive!.sub;
    expect(inBeam([sub.x, sub.y, sub.z], sub.yaw, sub.pitch, t.pos, 12)).toBe(
      true
    );
    for (let i = 0; i < 30; i += 1) frame();
    expect(store.getState().dive.found).toContain("anchors");
    expect(store.getState().dive.lastFound).toEqual({ id: "anchors", n: 1 });
    expect(hooks.getDive()!.found).toContain("anchors");
  });

  it("clears the dive and its eyes when it ends", () => {
    const { store, runtime, frame, hooks } = setup();
    hooks.startDive();
    frame();
    act(() => store.getState().leaveDive());
    frame();
    expect(runtime.dive).toBeNull();
    expect(runtime.walker).toBeNull();
    expect(hooks.getDive()).toBeNull();
    // A fresh dive is built afresh.
    hooks.startDive();
    frame();
    expect(runtime.dive!.arrivingS).toBeCloseTo(LEAD_IN_S - 1 / 30, 6);
    act(() => store.getState().seek(0));
    frame();
    expect(runtime.dive).toBeNull();
  });
});
