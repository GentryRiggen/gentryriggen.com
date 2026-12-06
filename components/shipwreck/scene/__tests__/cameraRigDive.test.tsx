import { act, render } from "@testing-library/react";
import { PerspectiveCamera } from "three";
import { DIVE_SITES, diveInput } from "@/lib/shipwreck/dive";
import { createLightUniforms } from "@/components/shipwreck/model/materials";
import type { TitanicHandles } from "@/components/shipwreck/model/shipModel";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { simulate, type SimTrack } from "@/lib/shipwreck/sim";
import type { SimRunner } from "@/lib/shipwreck/sim/run";
import { walkInput } from "@/lib/shipwreck/walk";
import CameraRig from "../CameraRig";
import { nearFor, SCENE_LENS } from "../cameraMath";
import { DIVE_FOV, DIVE_NEAR_M, diveFar } from "../diveCamera";
import DiveRunner from "../DiveRunner";
import { createSceneRuntime } from "../runtime";
import { sceneHooks } from "../sceneHooks";

/**
 * The camera rig's lens through a dive on the real Titanic night's wreck
 * (spec R20, plan Review Focus 2): the dive's lens while diving, the
 * scene's own (the Canvas's) once it ends, however it ends. useFrame and
 * useThree are mocked; frames run in priority order (the dive runner at
 * −1.5 before the rig at −1), as the Canvas runs them.
 */

type FrameFn = (state: { clock: { elapsedTime: number } }, dt: number) => void;
const mockFrames: { fn: FrameFn; priority: number }[] = [];
const mockThree: { camera: PerspectiveCamera | null; gl: unknown } = {
  camera: null,
  gl: null,
};
jest.mock("@react-three/fiber", () => ({
  useFrame: (fn: FrameFn, priority = 0) => {
    mockFrames.push({ fn, priority });
  },
  useThree: () => mockThree,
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
  const camera = new PerspectiveCamera(
    SCENE_LENS.fov,
    1,
    SCENE_LENS.near,
    SCENE_LENS.far
  );
  mockThree.camera = camera;
  mockThree.gl = { domElement: document.createElement("canvas") };
  render(
    <>
      <DiveRunner store={store} runtime={runtime} spec={titanic} />
      <CameraRig store={store} runtime={runtime} spec={titanic} />
    </>
  );
  const frame = (dt = 1 / 30) => {
    // The latest registration of each priority (React may render twice).
    const latest = new Map<number, FrameFn>();
    for (const f of mockFrames) latest.set(f.priority, f.fn);
    const order = [...latest.entries()].sort((a, b) => a[0] - b[0]);
    for (const [, fn] of order) fn({ clock: { elapsedTime: 0 } }, dt);
  };
  return { store, runtime, camera, frame, hooks: sceneHooks(store, runtime) };
}

/** The orbit camera's near plane once the dive's eyes are left behind. */
const orbitNear = nearFor(10);

describe("DiveRunner ages her models (R18)", () => {
  it("sets uWreck from her site's age while diving and puts it back after", () => {
    const { store, runtime, frame, hooks } = setup();
    const light = createLightUniforms();
    const splitWood = jest.fn();
    runtime.split = {
      light,
      setWoodGone: splitWood,
    } as unknown as TitanicHandles;
    frame();
    expect(light.uWreck.value).toBe(0);
    hooks.startDive();
    frame();
    const site = DIVE_SITES.titanic!;
    expect(light.uWreck.value).toBe(site.age);
    expect(light.uWreckSilt.value.getHex()).toBe(site.sediment);
    // The noise measured from her middle, in three.js axes.
    const c = runtime.dive!.lie.centre;
    expect(light.uWreckOrigin.value.toArray()).toEqual([c[0], c[2], -c[1]]);
    // Her wooden wheelhouse is gone (her site says so).
    expect(site.woodGone).toBe(true);
    expect(splitWood).toHaveBeenLastCalledWith(true);
    // A model built mid-dive is aged too.
    const whole = createLightUniforms();
    const wholeWood = jest.fn();
    runtime.whole = {
      light: whole,
      setWoodGone: wholeWood,
    } as unknown as TitanicHandles;
    frame();
    expect(whole.uWreck.value).toBe(site.age);
    expect(wholeWood).toHaveBeenLastCalledWith(true);
    act(() => store.getState().leaveDive());
    frame();
    expect(light.uWreck.value).toBe(0);
    expect(whole.uWreck.value).toBe(0);
    expect(splitWood).toHaveBeenLastCalledWith(false);
    expect(wholeWood).toHaveBeenLastCalledWith(false);
  });
});

describe("CameraRig through a dive", () => {
  it("uses the dive's lens while diving, far from the water's visibility", () => {
    const { runtime, camera, frame, hooks } = setup();
    expect(hooks.startDive()).toBe(true);
    frame();
    frame();
    expect(camera.near).toBe(DIVE_NEAR_M);
    expect(camera.fov).toBe(DIVE_FOV);
    expect(camera.far).toBe(diveFar(runtime.dive!.water.visibilityM));
    expect(camera.far).toBeGreaterThanOrEqual(120);
  });

  it("puts the eyes where the sub is placed, in three.js axes", () => {
    const { runtime, camera, frame, hooks } = setup();
    hooks.startDive();
    frame();
    hooks.skipDiveDown();
    frame();
    const t = runtime.dive!.targets[0];
    hooks.placeDive(t.pos[0] + 10, t.pos[1], t.pos[2], Math.PI, 0);
    frame();
    const sub = runtime.dive!.sub;
    expect(runtime.walker!.pos).toEqual([sub.x, sub.z, -sub.y]);
    expect(camera.position.toArray()).toEqual([sub.x, sub.z, -sub.y]);
  });

  it("gives back the scene's own lens on Back up, not the one it found", () => {
    const { store, camera, frame, hooks } = setup();
    // A walk inside her had widened the view before the dive began.
    camera.fov = 65;
    camera.near = 0.15;
    camera.updateProjectionMatrix();
    hooks.startDive();
    frame();
    expect(camera.fov).toBe(DIVE_FOV);
    act(() => store.getState().leaveDive());
    frame();
    expect(store.getState().camera).toBe("orbit");
    expect(camera.fov).toBe(SCENE_LENS.fov);
    expect(camera.far).toBe(SCENE_LENS.far);
    expect(camera.near).not.toBe(DIVE_NEAR_M);
    expect(camera.near).toBeCloseTo(orbitNear, 9);
  });

  it("gives back the scene's own lens when a seek ends the dive", () => {
    const { store, camera, frame, hooks } = setup();
    hooks.startDive();
    frame();
    hooks.skipDiveDown();
    frame();
    expect(camera.far).not.toBe(SCENE_LENS.far);
    act(() => store.getState().seek(0));
    frame();
    expect(store.getState().dive.phase).toBe("off");
    expect(camera.fov).toBe(SCENE_LENS.fov);
    expect(camera.far).toBe(SCENE_LENS.far);
    expect(camera.near).not.toBe(DIVE_NEAR_M);
  });
});
