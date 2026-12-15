import { SHIP_IDS } from "../ships";
import { SHIP_GROUPS, groupOf, shipsByGroup } from "../shipGroups";

describe("the title's groups of ships (1.63)", () => {
  it("puts every ship in exactly one group, in SHIP_IDS order", () => {
    const listed = shipsByGroup().flatMap((g) => g.ships);
    expect([...listed].sort()).toEqual([...SHIP_IDS].sort());
    expect(new Set(listed).size).toBe(SHIP_IDS.length);
    for (const g of shipsByGroup()) {
      const order = g.ships.map((id) => SHIP_IDS.indexOf(id));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  it("leads with the Titanic, among the ice", () => {
    expect(shipsByGroup()[0].group.id).toBe("ice");
    expect(shipsByGroup()[0].ships[0]).toBe("titanic");
    expect(groupOf("endurance")).toBe("ice");
  });

  it("groups by what happens in her story", () => {
    expect(groupOf("olympic")).toBe("crash");
    expect(groupOf("concordia")).toBe("crash");
    // A ship with no wreck of her own is with the crash she was in.
    expect(groupOf("storstad")).toBe("crash");
    expect(groupOf("stockholm")).toBe("crash");
    expect(groupOf("asphalt")).toBe("crash");
    expect(groupOf("fitzgerald")).toBe("storm");
    expect(groupOf("vasa")).toBe("storm");
    expect(groupOf("mary")).toBe("storm");
    expect(groupOf("triumph")).toBe("fire");
    expect(groupOf("felicity")).toBe("fire");
    expect(groupOf("lusitania")).toBe("war");
    expect(groupOf("lexington")).toBe("war");
    expect(groupOf("icon")).toBe("today");
  });

  it("has a word and a picture for every group, and no empty ones", () => {
    for (const g of SHIP_GROUPS) {
      expect(g.word.length).toBeGreaterThan(0);
      expect(g.says.startsWith(g.word)).toBe(true);
    }
    expect(shipsByGroup()).toHaveLength(SHIP_GROUPS.length);
  });
});
