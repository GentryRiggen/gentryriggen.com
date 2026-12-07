import { render } from "@testing-library/react";
import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SpotLight,
} from "three";
import { DIVE_SITES, diveWater, type DiveSite } from "@/lib/shipwreck/dive";
import type { WreckId } from "@/lib/shipwreck/ships/types";
import Environment from "../Environment";
import { createSceneRuntime, type DiveRuntime } from "../runtime";
import { SCENE_SETTINGS } from "../settings";

/**
 * A dive never outlives itself in the light (spec R13, R14): for each of
 * the four environments (the night, the afternoon, the storm and the
 * Concordia's Giglio night), a frame diving and then a frame not diving
 * leave the fog, the background, the ambient and sky light, the sun and
 * the lamp (power, reach, cone, soft edge, falloff, aim) exactly as a
 * frame that never dived. (The storm's lamp reach once stayed at the
 * dive's: 8c25ddb8.) useFrame and useThree are mocked; the lights are
 * caught as three.js builds them.
 */

type FrameFn = (
  state: { camera: PerspectiveCamera; clock: { elapsedTime: number } },
  dt: number
) => void;
const mockFrames: { fn: FrameFn; priority: number }[] = [];
const mockThree: { scene: Scene | null; camera: PerspectiveCamera | null } = {
  scene: null,
  camera: null,
};
jest.mock("@react-three/fiber", () => ({
  useFrame: (fn: FrameFn, priority = 0) => {
    mockFrames.push({ fn, priority });
  },
  useThree: () => mockThree,
}));
// Giglio's island is built over many frames in the scene: not here.
jest.mock("../Coast", () => ({
  useGiglio: () => null,
  meshGeometry: () => null,
}));

const mockLights: (SpotLight | HemisphereLight | DirectionalLight)[] = [];
jest.mock("three", () => {
  const actual = jest.requireActual<typeof import("three")>("three");
  class TrackedSpot extends actual.SpotLight {
    constructor(...args: ConstructorParameters<typeof actual.SpotLight>) {
      super(...args);
      mockLights.push(this);
    }
  }
  class TrackedHemisphere extends actual.HemisphereLight {
    constructor(...args: ConstructorParameters<typeof actual.HemisphereLight>) {
      super(...args);
      mockLights.push(this);
    }
  }
  class TrackedDirectional extends actual.DirectionalLight {
    constructor(
      ...args: ConstructorParameters<typeof actual.DirectionalLight>
    ) {
      super(...args);
      mockLights.push(this);
    }
  }
  return {
    ...actual,
    SpotLight: TrackedSpot,
    HemisphereLight: TrackedHemisphere,
    DirectionalLight: TrackedDirectional,
  };
});

beforeEach(() => {
  mockFrames.length = 0;
  mockLights.length = 0;
});

// <primitive> is the Canvas's element: react-dom only warns about it.
let errorSpy: jest.SpyInstance;
beforeAll(() => {
  errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => errorSpy.mockRestore());

const site = (s: DiveSite | undefined): DiveSite => {
  if (!s) throw new Error("missing site");
  return s;
};

/** Everything a dive touches, as plain numbers. */
function lightState(scene: Scene) {
  const fog = scene.fog as FogExp2;
  const out: Record<string, unknown> = {
    fog: fog.color.getHex(),
    density: fog.density,
    background: (scene.background as Color).getHex(),
  };
  for (const l of mockLights) {
    const key = l.name || l.type;
    const entry: Record<string, unknown> = {
      intensity: l.intensity,
      color: l.color.getHex(),
    };
    if (l instanceof HemisphereLight) entry.ground = l.groundColor.getHex();
    if (l instanceof SpotLight) {
      entry.distance = l.distance;
      entry.angle = l.angle;
      entry.penumbra = l.penumbra;
      entry.decay = l.decay;
      entry.position = l.position.toArray();
      entry.target = l.target.position.toArray();
    }
    out[key] = entry;
  }
  return out;
}

const CASES: [string, WreckId, DiveSite][] = [
  ["the night (the Titanic)", "titanic", site(DIVE_SITES.titanic)],
  ["the afternoon (the Lusitania)", "lusitania", site(DIVE_SITES.lusitania)],
  ["the storm (the Fitzgerald)", "fitzgerald", site(DIVE_SITES.fitzgerald)],
  ["Giglio's night (the Concordia)", "concordia", site(DIVE_SITES.concordia)],
];

describe("Environment after a dive", () => {
  it.each(CASES)(
    "%s puts every light back as it was before diving",
    (_name, ship, diveSite) => {
      const scene = new Scene();
      const camera = new PerspectiveCamera(60, 1, 0.3, 120);
      // Under the sea, looking down and across at the wreck.
      camera.position.set(12, -80, 30);
      camera.lookAt(30, -95, 10);
      camera.updateMatrixWorld();
      mockThree.scene = scene;
      mockThree.camera = camera;
      const runtime = createSceneRuntime();
      runtime.underwater = true;
      const settings = SCENE_SETTINGS[ship];
      render(
        <Environment
          runtime={runtime}
          ship={ship}
          seaDepthM={diveSite.realDepthM}
          settings={settings}
        />
      );
      // Every frame callback (the afternoon's light shafts have one too),
      // in the Canvas's priority order. One render: none is repeated.
      const frame = () => {
        const order = [...mockFrames].sort((a, b) => a.priority - b.priority);
        for (const f of order)
          f.fn({ camera, clock: { elapsedTime: 12 } }, 1 / 30);
      };
      expect(mockLights.some((l) => l.name === "submersible-lamp")).toBe(true);

      frame();
      const before = lightState(scene);

      runtime.dive = {
        water: diveWater(diveSite, diveSite.realDepthM),
      } as unknown as DiveRuntime;
      frame();
      const diving = lightState(scene);
      // The dive did change the light (else this test proves nothing).
      expect(diving).not.toEqual(before);
      expect(diving.density).toBeCloseTo(
        diveWater(diveSite, diveSite.realDepthM).density,
        12
      );

      runtime.dive = null;
      frame();
      expect(lightState(scene)).toEqual(before);
    }
  );
});
