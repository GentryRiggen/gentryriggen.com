import { Color, FogExp2, PerspectiveCamera, SpotLight, Vector3 } from "three";
import { DIVE_SITES, diveWater, type DiveSite } from "@/lib/shipwreck/dive";
import {
  DIVE_LAMP,
  applyDiveLight,
  placeDiveLamp,
  setLampShape,
  type DiveLightBase,
} from "../dive/diveLight";

/**
 * The dive's light (spec R13, R14) on real three.js objects: the abyss is
 * black but for the lamp and a whisper, a coastal wreck keeps a little
 * daylight, and the lamp's dive shape never outlives the dive.
 */

const site = (s: DiveSite | undefined): DiveSite => {
  if (!s) throw new Error("missing site");
  return s;
};

const BASE: DiveLightBase = { ambient: 1.2, sun: 2.4 };

function lights() {
  return {
    fog: new FogExp2(0xffffff, 0.001),
    background: new Color(0xffffff),
    lamp: new SpotLight(0xd8ecff, 0, 420, 0.55, 0.6, 1.1),
    ambient: { intensity: 1 },
    sun: { intensity: 1 },
  };
}

describe("applyDiveLight", () => {
  it("leaves the Titanic at 3,800 m black but for the lamp and a whisper", () => {
    const s = site(DIVE_SITES.titanic);
    const look = diveWater(s, 3800);
    const l = lights();
    applyDiveLight(look, l.fog, l.background, l.lamp, l.ambient, l.sun, BASE);
    expect(l.sun.intensity).toBe(0);
    expect(l.ambient.intensity).toBeGreaterThan(0);
    expect(l.ambient.intensity).toBeLessThanOrEqual(0.05 * BASE.ambient);
    // The site's deep colour (no daylight left to mix in), as sRGB.
    expect(l.fog.color.getHex()).toBe(s.water.deep);
    expect(l.background.getHex()).toBe(s.water.deep);
    expect(l.fog.density).toBe(look.density);
    expect(l.lamp.distance).toBe(look.lampRangeM);
    expect(l.lamp.intensity).toBeCloseTo(DIVE_LAMP.candela * look.lamp, 9);
    expect(l.lamp.decay).toBe(DIVE_LAMP.decay);
    expect(l.lamp.penumbra).toBe(DIVE_LAMP.penumbra);
    expect(l.lamp.angle).toBe(DIVE_LAMP.angle);
  });

  it("keeps a little daylight on the Lusitania at 93 m, more ambient too", () => {
    const l = lights();
    applyDiveLight(
      diveWater(site(DIVE_SITES.lusitania), 93),
      l.fog,
      l.background,
      l.lamp,
      l.ambient,
      l.sun,
      BASE
    );
    expect(l.sun.intensity).toBeGreaterThan(0);
    expect(l.sun.intensity).toBeLessThan(BASE.sun);
    expect(l.ambient.intensity).toBeGreaterThan(0.05 * BASE.ambient);
  });

  it("works without a sun (the night and the storm)", () => {
    const l = lights();
    expect(() =>
      applyDiveLight(
        diveWater(site(DIVE_SITES.fitzgerald), 160),
        l.fog,
        l.background,
        l.lamp,
        l.ambient,
        null,
        { ambient: 1.8, sun: 0 }
      )
    ).not.toThrow();
    expect(l.lamp.intensity).toBeGreaterThan(0);
  });

  it("keeps DIVE_LAMP's numbers in ratio: near vs the 1.0 lamp, near vs far", () => {
    // A ratio check on the constants only (three's punctual falloff,
    // I / d^decay, inside the lamp's reach), not a guard against a white
    // wash: that is the rendered-brightness check in the dive's e2e.
    const near = (cd: number, decay: number) => cd / Math.pow(2.5, decay);
    expect(near(DIVE_LAMP.candela, DIVE_LAMP.decay)).toBeLessThan(
      near(320, 1.1) / 8
    );
    // And 20 m off it still gets about a quarter of the near light (decay
    // under 1 fills the far beam), not 1/64.
    const ratio =
      near(DIVE_LAMP.candela, DIVE_LAMP.decay) /
      (DIVE_LAMP.candela / Math.pow(20, DIVE_LAMP.decay));
    expect(ratio).toBeLessThan(5);
    expect(ratio).toBeGreaterThan(3);
  });

  it("puts the environment's own lamp shape back", () => {
    const l = lights();
    applyDiveLight(
      diveWater(site(DIVE_SITES.titanic), 3800),
      l.fog,
      l.background,
      l.lamp,
      l.ambient,
      l.sun,
      BASE
    );
    setLampShape(l.lamp, { angle: 0.55, penumbra: 0.6, decay: 1.1 });
    expect([l.lamp.angle, l.lamp.penumbra, l.lamp.decay]).toEqual([
      0.55, 0.6, 1.1,
    ]);
  });
});

describe("placeDiveLamp", () => {
  it("hangs the lamp just over the window, its beam along the look", () => {
    const cam = new PerspectiveCamera(60, 1, 0.3, 120);
    cam.position.set(10, -3790, 40);
    cam.lookAt(30, -3795, 25);
    cam.updateMatrixWorld();
    const pos = new Vector3();
    const target = new Vector3();
    placeDiveLamp(cam, pos, target);
    expect(pos.distanceTo(cam.position)).toBeCloseTo(DIVE_LAMP.aboveM, 9);
    expect(pos.y - cam.position.y).toBeCloseTo(DIVE_LAMP.aboveM, 9);
    const look = cam.getWorldDirection(new Vector3());
    const beam = target.clone().sub(pos).normalize();
    // Parallel to the look: the hot spot is the window's middle at every
    // distance (no more than `aboveM` off the view's line 5-10 m ahead).
    expect(beam.dot(look)).toBeCloseTo(1, 9);
    for (const d of [3, 5, 8, 10]) {
      const ahead = cam.position.clone().addScaledVector(look, d);
      const onBeam = pos.clone().addScaledVector(beam, d);
      expect(ahead.distanceTo(onBeam)).toBeLessThanOrEqual(
        DIVE_LAMP.aboveM + 1e-9
      );
    }
  });
});
