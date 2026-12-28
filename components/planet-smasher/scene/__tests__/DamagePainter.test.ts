import {
  CRACK_CORE_DIG,
  CRATER_CENTRE_DIG,
  CRATER_RIM_GREY,
  DamagePainter,
  HEIGHT_NEUTRAL,
  stampEllipses,
} from "../DamagePainter";

/** The shader's magma starts to show below this height (psCore). */
const CORE_GLOW_START = 0.22;
/** ...and is fully molten below this. */
const CORE_GLOW_FULL = 0.08;

function mockContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: jest.fn() };
  const target: Record<string, unknown> = {
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
  };
  return new Proxy(target, {
    get(t, key: string) {
      if (!(key in t)) t[key] = jest.fn();
      return t[key];
    },
    set(t, key: string, value) {
      t[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe("stampEllipses", () => {
  it("copies a stamp across the seam", () => {
    const e = stampEllipses(0.999, 0.5, 0.1, 2048, 1024);
    expect(e).toHaveLength(2);
    expect(e.some((x) => x.cx > 2000)).toBe(true);
    expect(e.some((x) => x.cx < 50)).toBe(true);
  });
  it("copies early enough for a crater's wide blob", () => {
    // rx is ~25 px here; 1.7 * rx reaches past the left edge from cx = 40.
    const near = stampEllipses(40 / 2048, 0.5, 0.1, 2048, 1024);
    expect(near).toHaveLength(2);
    const far = stampEllipses(0.5, 0.5, 0.1, 2048, 1024);
    expect(far).toHaveLength(1);
  });
  it("does not copy a stamp in the middle", () => {
    expect(stampEllipses(0.5, 0.5, 0.1, 2048, 1024)).toHaveLength(1);
  });
  it("caps the stretch near the poles", () => {
    const [e] = stampEllipses(0.5, 0.98, 0.1, 2048, 1024);
    expect(e.rx).toBeLessThanOrEqual(((0.1 / (2 * Math.PI)) * 2048) / 0.15 + 1);
  });
  it("sizes the height by the angular radius", () => {
    const [e] = stampEllipses(0.5, 0.5, 0.1, 2048, 1024);
    expect(e.ry).toBeCloseTo((0.1 / Math.PI) * 1024, 5);
  });
});

describe("DamagePainter", () => {
  beforeEach(() => {
    jest
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation(() => mockContext() as unknown as RenderingContext);
  });
  afterEach(() => jest.restoreAllMocks());

  it("has the documented canvas sizes", () => {
    const p = new DamagePainter(null);
    expect([p.damage.width, p.damage.height]).toEqual([2048, 1024]);
    expect([p.glow.width, p.glow.height]).toEqual([1024, 512]);
    expect([p.lights.width, p.lights.height]).toEqual([2048, 1024]);
    expect([p.height.width, p.height.height]).toEqual([1024, 512]);
  });

  it("bumps the version for every kind of stamp", () => {
    const p = new DamagePainter(null);
    const kinds = [
      "crater",
      "scorch",
      "lava",
      "crack",
      "ice",
      "trench",
      "goo",
    ] as const;
    kinds.forEach((k, i) => {
      p.stamp(k, 0.3, 0.6, 0.1);
      expect(p.version).toBe(i + 1);
    });
  });

  it("only flags the layers a stamp touched", () => {
    const p = new DamagePainter(null);
    p.takeDirty();
    p.stamp("ice", 0.3, 0.6, 0.1);
    expect([...p.takeDirty()].sort()).toEqual(["damage", "lights"]);
    expect(p.takeDirty().size).toBe(0);
    p.stamp("crater", 0.3, 0.6, 0.1);
    expect([...p.takeDirty()].sort()).toEqual(["damage", "height", "lights"]);
    p.reset(null);
    expect(p.takeDirty().size).toBe(4);
  });

  it("abduct erases the lights and rings the ground without touching height", () => {
    const p = new DamagePainter(null);
    p.takeDirty();
    const before = p.version;
    p.stamp("abduct", 0.3, 0.6, 0.05);
    expect(p.version).toBe(before + 1);
    const dirty = p.takeDirty();
    expect(dirty.has("lights")).toBe(true);
    expect(dirty.has("height")).toBe(false);
  });

  it("the duck digs a hole on every layer", () => {
    const p = new DamagePainter(null);
    p.takeDirty();
    p.stamp("duck", 0.3, 0.6, 0.3, { angle: 0.2, isFlipped: true });
    expect([...p.takeDirty()].sort()).toEqual([
      "damage",
      "glow",
      "height",
      "lights",
    ]);
  });

  it("goo bumps the version and touches damage, glow and lights", () => {
    const p = new DamagePainter(null);
    p.takeDirty();
    const before = p.version;
    p.stamp("goo", 0.3, 0.6, 0.07);
    expect(p.version).toBe(before + 1);
    expect([...p.takeDirty()].sort()).toEqual(["damage", "glow", "lights"]);
  });

  it("flood washes the damage layer and the lights, never the height", () => {
    const p = new DamagePainter(null);
    p.takeDirty();
    const before = p.version;
    p.stamp("flood", 0.3, 0.6, 0.09);
    expect(p.version).toBe(before + 1);
    expect([...p.takeDirty()].sort()).toEqual(["damage", "lights"]);
  });

  it("bumps the version on reset", () => {
    const p = new DamagePainter(null);
    const before = p.version;
    p.reset(null);
    expect(p.version).toBeGreaterThan(before);
  });
});

describe("huge stamps near a pole", () => {
  it("skips the seam copy when one ellipse covers the whole row", () => {
    // Cos(lat) is clamped at 0.15, so this Moon Ram-sized stamp spans > 2.4 rx.
    const e = stampEllipses(0.02, 0.995, 0.9, 2048, 1024);
    expect(e).toHaveLength(1);
  });
  it("still copies across the seam for ordinary stamps", () => {
    expect(stampEllipses(0.999, 0.5, 0.1, 2048, 1024)).toHaveLength(2);
  });
});

describe("stacked hits", () => {
  it("four asteroid hits on one spot dig to the core", () => {
    expect(HEIGHT_NEUTRAL * CRATER_CENTRE_DIG ** 4).toBeLessThan(
      CORE_GLOW_FULL
    );
  });
  it("one crack core reaches the core glow", () => {
    expect(HEIGHT_NEUTRAL * CRACK_CORE_DIG).toBeLessThan(CORE_GLOW_START);
  });
  it("the crater rim is capped at a fixed grey", () => {
    expect(CRATER_RIM_GREY).toBeLessThan(160);
    expect(CRATER_RIM_GREY).toBeGreaterThan(128);
  });
});
