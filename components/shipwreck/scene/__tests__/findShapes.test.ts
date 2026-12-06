import { DIVE_FINDS, type FindLook, type V3 } from "@/lib/shipwreck/dive";
import { DIVE_LAMP } from "../dive/diveLight";
import {
  FIND_COLOR,
  FIND_SHAPE_MAX_TRIANGLES,
  FOUND_GLOW,
  FOUND_PULSE_S,
  buildFindShape,
  buildGlint,
  findGlow,
  lampOn,
  triangleCount,
} from "../dive/findShapes";

/**
 * The finds you can see (spec R21, R29): a light shape for every look a
 * find uses, a glint in the lamp before it is found, a steady glow after
 * (one pulse on finding, none with reduced motion).
 */

const usedLooks = (): Set<FindLook> => {
  const looks = new Set<FindLook>();
  for (const finds of Object.values(DIVE_FINDS))
    for (const f of finds ?? []) looks.add(f.look);
  return looks;
};

describe("find shapes", () => {
  it("gives every look a find uses a shape under 2,000 triangles", () => {
    const looks = usedLooks();
    expect(looks.size).toBeGreaterThan(10);
    for (const look of looks) {
      const g = buildFindShape(look);
      const tris = triangleCount(g);
      expect([look, tris > 0]).toEqual([look, true]);
      expect([look, tris < FIND_SHAPE_MAX_TRIANGLES]).toEqual([look, true]);
      expect(g.getAttribute("normal")).toBeDefined();
      const r = g.boundingSphere?.radius ?? 0;
      // About real size: a china cup to a pair of boilers.
      expect(r).toBeGreaterThan(0.1);
      expect(r).toBeLessThan(8);
      expect(FIND_COLOR[look]).toBeGreaterThanOrEqual(0);
      g.dispose();
    }
  });

  it("builds a glint of a few triangles", () => {
    const g = buildGlint();
    expect(triangleCount(g)).toBe(6);
    expect(g.getAttribute("uv")).toBeDefined();
  });
});

describe("lampOn", () => {
  const eye: V3 = [0, 0, -100];
  it("lights a find straight ahead within the visibility, more when near", () => {
    const near = lampOn(eye, 0, 0, [3, 0, -100], 20);
    const far = lampOn(eye, 0, 0, [15, 0, -100], 20);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
    expect(lampOn(eye, 0, 0, [25, 0, -100], 20)).toBe(0);
  });

  it("leaves a find outside the lamp's cone dark", () => {
    const a = DIVE_LAMP.angle + 0.05;
    expect(
      lampOn(eye, 0, 0, [5 * Math.cos(a), 5 * Math.sin(a), -100], 20)
    ).toBe(0);
    expect(lampOn(eye, 0, 0, [-5, 0, -100], 20)).toBe(0);
  });

  it("follows the look's pitch", () => {
    expect(lampOn(eye, 0, -Math.PI / 4, [4, 0, -104], 20)).toBeGreaterThan(0.5);
    expect(lampOn(eye, 0, Math.PI / 4, [4, 0, -104], 20)).toBe(0);
  });
});

describe("findGlow", () => {
  const base = {
    found: false,
    sinceFoundS: null,
    lamp: 0,
    held: false,
    tS: 3,
    reducedMotion: false,
  };

  it("is dark until the lamp is on it", () => {
    expect(findGlow(base)).toEqual({ glow: 0, spark: 0 });
  });

  it("glints in the lamp, brightest while the beam holds it", () => {
    const lit = findGlow({ ...base, lamp: 0.4 });
    const held = findGlow({ ...base, lamp: 0.4, held: true });
    expect(lit.spark).toBeGreaterThan(0);
    expect(held.spark).toBeGreaterThan(lit.spark);
  });

  it("glows steadily once found, one pulse first", () => {
    const steady = findGlow({ ...base, found: true });
    expect(steady.glow).toBe(FOUND_GLOW);
    const mid = findGlow({
      ...base,
      found: true,
      sinceFoundS: FOUND_PULSE_S / 2,
    });
    expect(mid.glow).toBeGreaterThan(FOUND_GLOW);
    const after = findGlow({
      ...base,
      found: true,
      sinceFoundS: FOUND_PULSE_S + 1,
    });
    expect(after.glow).toBe(FOUND_GLOW);
  });

  it("never pulses or twinkles with reduced motion (R29)", () => {
    const rm = { ...base, reducedMotion: true };
    const pulse = findGlow({
      ...rm,
      found: true,
      sinceFoundS: FOUND_PULSE_S / 2,
    });
    expect(pulse.glow).toBe(FOUND_GLOW);
    const a = findGlow({ ...rm, lamp: 0.6, tS: 0 });
    const b = findGlow({ ...rm, lamp: 0.6, tS: 1.7 });
    expect(a).toEqual(b);
    expect(a.spark).toBeGreaterThan(0);
  });
});
