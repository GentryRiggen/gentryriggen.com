import { GROUP_ORDER, PARTS, PART_IDS } from "../parts/catalog";
import { len } from "../math";

describe("parts catalog", () => {
  it("has the 12 starting parts and the 17 of 0.2, all free", () => {
    expect(PART_IDS).toHaveLength(29);
    for (const id of PART_IDS) {
      expect(PARTS[id].id).toBe(id);
      expect(PARTS[id].unlockStars).toBe(0);
      expect(GROUP_ORDER).toContain(PARTS[id].group);
    }
  });

  it("sockets have unit normals and unique ids", () => {
    for (const id of PART_IDS) {
      const p = PARTS[id];
      const ids = p.sockets.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of [...p.sockets, ...(p.mount ? [p.mount] : [])]) {
        expect(len(s.normal)).toBeCloseTo(1, 6);
      }
    }
  });

  it("mirror sockets name a socket on the other side", () => {
    for (const id of PART_IDS) {
      const p = PARTS[id];
      for (const s of p.sockets) {
        if (!s.mirror) continue;
        const m = p.sockets.find((o) => o.id === s.mirror);
        expect(m).toBeDefined();
        expect(m!.pos.z).toBeCloseTo(-s.pos.z, 9);
        expect(m!.pos.z).not.toBe(0);
        expect(m!.mirror).toBe(s.id);
      }
    }
  });

  it("only cockpits have no mount", () => {
    for (const id of PART_IDS) {
      const p = PARTS[id];
      expect(p.mount === null).toBe(p.cockpit === true);
    }
  });

  it("carries surfaces, engines, fuel and wheels where they belong", () => {
    for (const id of [
      "wing-small",
      "wing-big",
      "tail-fin",
      "tailplane",
    ] as const) {
      expect(PARTS[id].surface).toBeDefined();
    }
    expect(PARTS["wing-small"].surface!.area).toBe(5);
    expect(PARTS["wing-big"].surface!.area).toBe(8);
    expect(PARTS.propeller.engine?.thrust).toBe(1000);
    expect(PARTS["tank-small"].fuel).toBe(40);
    expect(PARTS["wheels-small"].wheel).toBeDefined();
    expect(PARTS["cargo-box"].cargoUnits).toBeGreaterThan(0);
    expect(PARTS.cockpit.cargoUnits).toBe(1);
  });

  it("cockpit has the sockets later tasks rely on", () => {
    const ids = PARTS.cockpit.sockets.map((s) => s.id);
    for (const id of ["nose", "tail", "wing-r", "wing-l", "top", "bottom"]) {
      expect(ids).toContain(id);
    }
  });
});
