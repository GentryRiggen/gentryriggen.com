import { HAWKE } from "@/lib/shipwreck/ram/hawke";
import { RAMMER_BOW_X, RAM_DEPTH_M } from "@/lib/shipwreck/ram/motion";
import { HAWKE_PARTS, buildHawkeGeometry } from "../hawkeGeometry";

describe("HMS Hawke's model (R10)", () => {
  const g = buildHawkeGeometry();
  const pos = g.getAttribute("position");
  const n = pos.count;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxZ = -Infinity;
  let minZ = Infinity;
  let tipY = 0;
  for (let i = 0; i < n; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (x > maxX) {
      maxX = x;
      tipY = y;
    }
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxZ = Math.max(maxZ, z);
    minZ = Math.min(minZ, z);
  }

  it("is her length, beam and draught", () => {
    expect(Math.abs(maxX - minX - 118)).toBeLessThanOrEqual(1);
    expect(Math.abs(maxZ - minZ - 18.3)).toBeLessThanOrEqual(0.3);
    expect(Math.abs(-minY - 7.2)).toBeLessThanOrEqual(0.3);
    expect(maxX - minX).toBeCloseTo(HAWKE.loaM, 1);
  });

  it("has her ram's forefoot, under the water, as her forward-most point", () => {
    expect(tipY).toBeLessThan(-1);
    // Every vertex at the forward-most x is under the water.
    for (let i = 0; i < n; i += 1)
      if (pos.getX(i) > maxX - 1e-6) expect(pos.getY(i)).toBeLessThan(0);
    // The stem at the waterline and the deck lie behind it (an inverted bow).
    let wlMax = -Infinity;
    for (let i = 0; i < n; i += 1)
      if (Math.abs(pos.getY(i)) < 0.01) wlMax = Math.max(wlMax, pos.getX(i));
    expect(wlMax).toBeLessThan(maxX - 1.5);
    // Where the pose module puts her bow tip.
    expect(maxX).toBeCloseTo(RAMMER_BOW_X, 2);
    expect(tipY).toBeCloseTo(-RAM_DEPTH_M, 2);
  });

  it("is cheap: under 1,500 triangles, with a part on every vertex", () => {
    expect(n % 3).toBe(0);
    expect(n / 3).toBeLessThan(1500);
    const part = g.getAttribute("aPart");
    expect(part.count).toBe(n);
    const used = new Set<number>();
    for (let i = 0; i < n; i += 1) used.add(part.getX(i));
    // Hull, deck, houses, funnels, masts, gun shields and guns, boats.
    for (const p of Object.values(HAWKE_PARTS)) expect(used.has(p)).toBe(true);
  });

  it("has two funnels and two masts, gun shields fore and aft", () => {
    const part = g.getAttribute("aPart");
    const xsOf = (p: number) => {
      const xs: number[] = [];
      for (let i = 0; i < n; i += 1)
        if (part.getX(i) === p) xs.push(pos.getX(i));
      return xs;
    };
    const clusters = (xs: number[], gap: number) => {
      const s = [...xs].sort((a, b) => a - b);
      let c = s.length > 0 ? 1 : 0;
      for (let i = 1; i < s.length; i += 1) if (s[i] - s[i - 1] > gap) c += 1;
      return c;
    };
    expect(clusters(xsOf(HAWKE_PARTS.funnel), 5)).toBe(2);
    expect(clusters(xsOf(HAWKE_PARTS.mast), 10)).toBe(2);
    const shields = xsOf(HAWKE_PARTS.gun);
    expect(Math.max(...shields)).toBeGreaterThan(25);
    expect(Math.min(...shields)).toBeLessThan(-25);
  });
});
