import {
  ELEVATION_RAD,
  MIN_HALF_W,
  clampView,
  fitView,
  panBy,
  startView,
  pinch,
  scaleBar,
  toScreen,
  toWorld,
  zoomAt,
  type View,
} from "../view";

const C = Math.cos(ELEVATION_RAD);
const bounds = { x0: -450, x1: 2000, y0: -45, y1: 473 };
const size = { w: 1000, h: 700 };

describe("the elevation", () => {
  it("is 10 degrees", () => {
    expect(ELEVATION_RAD).toBeCloseTo((10 * Math.PI) / 180, 12);
  });
});

describe("toWorld / toScreen", () => {
  const v: View = { cx: 100, cy: 50, halfW: 200 };

  it("puts the view's centre in the middle of the screen", () => {
    const w = toWorld(v, size, 500, 350);
    expect(w.x).toBeCloseTo(100, 9);
    expect(w.y).toBeCloseTo(50 / C, 9);
  });

  it("goes there and back", () => {
    const s = toScreen(v, size, 230, 80);
    const w = toWorld(v, size, s.x, s.y);
    expect(w.x).toBeCloseTo(230, 9);
    expect(w.y).toBeCloseTo(80, 9);
  });

  it("shows lengths along the row at one scale everywhere", () => {
    const a = toScreen(v, size, 0, 0).x;
    const b = toScreen(v, size, 100, 0).x;
    const c = toScreen(v, size, 300, 0).x;
    expect(b - a).toBeCloseTo((c - b) / 2, 9);
    expect(b - a).toBeCloseTo(100 / ((2 * v.halfW) / size.w), 9);
  });
});

describe("fitView", () => {
  for (const aspect of [0.5, 744 / 1133, 1, 1133 / 744, 3]) {
    it(`holds the whole row at aspect ${aspect.toFixed(2)}`, () => {
      const v = fitView(bounds, aspect);
      const halfH = v.halfW / aspect;
      expect(v.cx - v.halfW).toBeLessThanOrEqual(bounds.x0 + 1e-9);
      expect(v.cx + v.halfW).toBeGreaterThanOrEqual(bounds.x1 - 1e-9);
      expect(v.cy - halfH).toBeLessThanOrEqual(bounds.y0 * C + 1e-9);
      expect(v.cy + halfH).toBeGreaterThanOrEqual(bounds.y1 * C - 1e-9);
    });
  }
});

describe("clampView", () => {
  const aspect = size.w / size.h;

  it("never zooms out past the whole row or in past the minimum", () => {
    const fit = fitView(bounds, aspect);
    expect(
      clampView({ ...fit, halfW: fit.halfW * 4 }, bounds, aspect).halfW
    ).toBeCloseTo(fit.halfW, 9);
    expect(clampView({ ...fit, halfW: 1 }, bounds, aspect).halfW).toBe(
      MIN_HALF_W
    );
  });

  it("keeps a zoomed view inside the row", () => {
    const v = clampView({ cx: 5000, cy: -900, halfW: 100 }, bounds, aspect);
    expect(v.cx + v.halfW).toBeCloseTo(bounds.x1, 9);
    expect(v.cy - v.halfW / aspect).toBeCloseTo(bounds.y0 * C, 9);
  });

  it("re-fits after the iPad turns from landscape to portrait", () => {
    const wide = clampView({ cx: 1900, cy: 0, halfW: 300 }, bounds, 1133 / 744);
    const tall = clampView(wide, bounds, 744 / 1133);
    expect(tall.cx + tall.halfW).toBeLessThanOrEqual(bounds.x1 + 1e-9);
    expect(tall.cx - tall.halfW).toBeGreaterThanOrEqual(bounds.x0 - 1e-9);
  });

  it("centres the row when the view is wider than it", () => {
    const fit = fitView(bounds, 0.5);
    const v = clampView({ ...fit, cx: 9999 }, bounds, 0.5);
    expect(v.cx).toBeCloseTo((bounds.x0 + bounds.x1) / 2, 9);
  });

  it("sits the ground on the bottom when the view is taller than the row", () => {
    const fit = fitView(bounds, 0.5);
    const v = clampView({ ...fit, cy: 9999 }, bounds, 0.5);
    expect(v.cy - v.halfW / 0.5).toBeCloseTo(bounds.y0 * C, 9);
  });
});

describe("pads", () => {
  const pads = { top: 0.12, bottom: 0.14 };

  it("fits the whole row between the bars", () => {
    for (const aspect of [0.6, 1.5, 3]) {
      const v = fitView(bounds, aspect, pads);
      const halfH = v.halfW / aspect;
      const bottomPad = v.cy - halfH + 2 * halfH * pads.bottom;
      const topPad = v.cy + halfH - 2 * halfH * pads.top;
      expect(bottomPad).toBeCloseTo(bounds.y0 * C, 6);
      expect(topPad).toBeGreaterThanOrEqual(bounds.y1 * C - 1e-6);
    }
  });

  it("lets a zoomed row slide only as far as the bars", () => {
    const aspect = 1.5;
    const v = clampView({ cx: 0, cy: -9999, halfW: 60 }, bounds, aspect, pads);
    const halfH = v.halfW / aspect;
    expect(v.cy - halfH + 2 * halfH * pads.bottom).toBeCloseTo(
      bounds.y0 * C,
      6
    );
  });
});

describe("panBy", () => {
  it("moves the row with the finger", () => {
    const v: View = { cx: 0, cy: 0, halfW: 500 };
    const before = toWorld(v, size, 300, 300);
    const moved = panBy(v, size, 120, -40);
    const after = toWorld(moved, size, 420, 260);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });
});

describe("zoomAt", () => {
  it("keeps the point under the finger still", () => {
    const v: View = { cx: 200, cy: 30, halfW: 600 };
    const before = toWorld(v, size, 820, 140);
    const z = zoomAt(v, size, 820, 140, 2);
    expect(z.halfW).toBeCloseTo(300, 9);
    const after = toWorld(z, size, 820, 140);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });
});

describe("pinch", () => {
  const v: View = { cx: 200, cy: 30, halfW: 600 };

  it("zooms by how far the fingers spread, about their middle", () => {
    const a0 = { x: 400, y: 300 };
    const b0 = { x: 600, y: 300 };
    const p = pinch(v, size, a0, b0, { x: 300, y: 300 }, { x: 700, y: 300 });
    expect(p.halfW).toBeCloseTo(300, 9);
    const mid = toWorld(v, size, 500, 300);
    const after = toWorld(p, size, 500, 300);
    expect(after.x).toBeCloseTo(mid.x, 9);
  });

  it("stays finite when both fingers land on one spot", () => {
    const a = { x: 500, y: 300 };
    const p = pinch(v, size, a, a, a, { x: 510, y: 300 });
    expect(Number.isFinite(p.halfW)).toBe(true);
    expect(Number.isFinite(p.cx)).toBe(true);
    expect(Number.isFinite(p.cy)).toBe(true);
  });
});

describe("scaleBar", () => {
  it("picks the longest round length that fits", () => {
    expect(scaleBar(2, 120)).toEqual({ metres: 200, px: 100, label: "200 m" });
    expect(scaleBar(0.3, 120).label).toBe("20 m");
    expect(scaleBar(5, 220)).toEqual({ metres: 1000, px: 200, label: "1 km" });
  });

  it("falls back to the shortest length when zoomed far in", () => {
    expect(scaleBar(0.01, 120).metres).toBe(1);
  });
});

describe("startView", () => {
  const pads = { top: 0.1, bottom: 0.1 };

  it("shows the whole row on a wide screen and the standing row anywhere", () => {
    expect(startView(bounds, -150, false, 1.5, pads)).toEqual(
      fitView(bounds, 1.5, pads)
    );
    expect(startView(bounds, -150, true, 0.6, pads)).toEqual(
      fitView(bounds, 0.6, pads)
    );
  });

  it("starts closer on an upright screen, from the skyscraper", () => {
    const v = startView(bounds, -150, false, 0.6, pads);
    expect(v.halfW).toBeLessThan(fitView(bounds, 0.6, pads).halfW / 2);
    expect(v.cx - v.halfW).toBeCloseTo(-150, 6);
    // The skyscraper's tip still in view.
    const halfH = v.halfW / 0.6;
    expect(v.cy + halfH).toBeGreaterThan(bounds.y1 * C);
  });

  it("widens to show the first ship whole, from the skyscraper to her bow", () => {
    // A phone, upright: the row's height alone would cut the Icon of the
    // Seas (60 m to 425 m) in half.
    const phone = 390 / 844;
    const narrow = startView(bounds, -150, false, phone, pads);
    expect(narrow.cx + narrow.halfW).toBeLessThan(445);
    const v = startView(bounds, -150, false, phone, pads, 445);
    expect(v.cx - v.halfW).toBeCloseTo(-150, 6);
    expect(v.cx + v.halfW).toBeGreaterThanOrEqual(445 - 1e-6);
    // Already wide enough (an upright iPad): unchanged.
    const ipad = 744 / 1133;
    expect(startView(bounds, -150, false, ipad, pads, 100)).toEqual(
      startView(bounds, -150, false, ipad, pads)
    );
  });
});
