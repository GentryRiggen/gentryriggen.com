import { SHIP_IDS } from "@/lib/shipwreck/ships";
import { revenge } from "@/lib/shipwreck/ships/revenge";
import {
  buildCrewGeometry,
  CREW_ATTRIBUTES,
  CrewDraw,
  createCrewMaterial,
  createCrewPerson,
} from "../crewMesh";
import {
  buildPirateGeometry,
  PIRATES,
  wardrobeOf,
} from "../revenge/pirateMesh";
import { deckUnder, HANDS } from "../revenge/RevengeCrew";

/** Blackbeard's crew (1.89): their clothes, and where they stand. */
describe("the pirates", () => {
  it("dresses only the Queen Anne's Revenge's people", () => {
    expect(SHIP_IDS.filter((id) => wardrobeOf(id))).toEqual(["revenge"]);
  });

  it("fits in WebGL's sixteen attributes, and stays light", () => {
    const g = buildPirateGeometry("far");
    const own = Object.keys(g.attributes).length;
    const worn =
      Object.keys(CREW_ATTRIBUTES).length +
      Object.keys(PIRATES.attributes).length;
    expect(own + worn).toBeLessThanOrEqual(16);
    const tris = (x: typeof g) => x.getAttribute("position").count / 3;
    // (She has at most about a hundred aboard.)
    expect(tris(g)).toBeLessThan(1100);
    expect(tris(buildPirateGeometry("near"))).toBeLessThan(2600);
    expect(tris(buildCrewGeometry("far"))).toBeLessThan(400);
    for (const v of g.getAttribute("position").array)
      expect(Number.isFinite(v)).toBe(true);
  });

  it("has hats of every kind, and one tall Blackbeard", () => {
    const draw = new CrewDraw(
      "far",
      81,
      createCrewMaterial({ uTime: { value: 0 }, uRow: { value: 0 } }, PIRATES),
      "pirates",
      PIRATES
    );
    const q = createCrewPerson();
    q.orange = 1;
    for (let i = 0; i < 81; i += 1) {
      q.who = i * 5 + 2;
      q.captain = i === 80;
      draw.add(q);
    }
    const { iWear, iAt, iGear } = (
      draw.mesh.geometry as ReturnType<typeof buildPirateGeometry>
    ).attributes;
    const hats = [0, 0, 0, 0];
    for (let i = 0; i < 80; i += 1) {
      hats[iWear.getX(i)] += 1;
      expect(iWear.getW(i)).toBe(0);
      expect(iGear.getZ(i)).toBe(-1);
    }
    expect(hats[1]).toBeGreaterThan(20);
    expect(hats[2]).toBeGreaterThan(20);
    expect(hats[3]).toBeGreaterThan(4);
    expect(iWear.getW(80)).toBe(1);
    expect(iAt.getW(80)).toBeGreaterThan(1.1);
  });

  it("stands them on her decks, well aft of the mast that falls", () => {
    for (const h of HANDS) {
      expect(h.x).toBeLessThan(4);
      const z = deckUnder(h);
      expect(z).toBeGreaterThan(revenge.draught + 1.5);
      expect(z).toBeLessThan(13);
    }
  });
});
