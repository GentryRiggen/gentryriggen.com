import { PART_LABEL } from "@/components/wingworks/look/labels";
import { newDesign, snapTargets, type PlaneDesign } from "../build/design";
import { PARTS, PART_IDS, cleverOf } from "../parts/catalog";
import { starterPlane } from "../starter";

const NEW_IDS = [
  "cockpit-big",
  "fuselage-long",
  "wedge",
  "wing-delta",
  "wing-biplane",
  "fin-big",
  "twin-prop",
  "jet",
  "tank-big",
  "tank-wing",
  "wheels-big",
  "skid",
  "cargo-big",
  "balloon",
  "booster",
  "parachute",
  "floats",
] as const;

describe("the 0.2 parts catalog", () => {
  it("has the 12 starting parts and the 17 new ones", () => {
    expect(PART_IDS).toHaveLength(29);
    for (const id of NEW_IDS) expect(PARTS[id].id).toBe(id);
  });

  it("every part has a label, a free unlock and a mount unless it is a cockpit", () => {
    for (const id of PART_IDS) {
      expect(PART_LABEL[id]).toBeTruthy();
      expect(PARTS[id].unlockStars).toBe(0);
      expect(PARTS[id].mount === null).toBe(PARTS[id].cockpit === true);
    }
  });

  it("cleverOf names exactly the four clever parts, all in the clever group", () => {
    const clever = PART_IDS.filter((id) => cleverOf(PARTS[id]) !== null);
    expect(clever.sort()).toEqual(
      ["balloon", "booster", "floats", "parachute"].sort()
    );
    for (const id of clever) expect(PARTS[id].group).toBe("clever");
    expect(cleverOf(PARTS.balloon)).toBe("balloon");
    expect(cleverOf(PARTS.booster)).toBe("booster");
    expect(cleverOf(PARTS.parachute)).toBe("parachute");
    expect(cleverOf(PARTS.floats)).toBe("floats");
    for (const id of PART_IDS) {
      if (PARTS[id].group === "clever") {
        expect(cleverOf(PARTS[id])).not.toBeNull();
      }
    }
  });

  it("the new engines, floats, tanks, wheels and cargo keep the plane's forward", () => {
    for (const id of [
      "twin-prop",
      "jet",
      "booster",
      "floats",
      "wheels-big",
      "tank-big",
      "tank-wing",
      "cargo-big",
    ] as const) {
      expect(PARTS[id].facing).toBe("plane");
    }
  });

  it("the big cockpit is a cockpit with the cockpit's socket ids", () => {
    const small = PARTS.cockpit.sockets.map((s) => s.id).sort();
    expect(PARTS["cockpit-big"].sockets.map((s) => s.id).sort()).toEqual(small);
    expect(PARTS["cockpit-big"].cockpit).toBe(true);
    expect(PARTS["cockpit-big"].cargoUnits).toBe(3);
  });

  it("each new part can be placed on the starter plane or a bare cockpit", () => {
    const starter = starterPlane("s", 1);
    const bare = newDesign("b", "Bare", 1);
    const noTank: PlaneDesign = {
      ...starter,
      parts: starter.parts.filter((p) => p.part !== "tank-small"),
    };
    for (const id of NEW_IDS) {
      if (id === "cockpit-big") continue;
      const places = [starter, bare, noTank].some(
        (d) => snapTargets(d, id).length > 0
      );
      expect({ id, places }).toEqual({ id, places: true });
    }
  });
});
