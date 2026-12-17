import { FACTION_IDS } from "../../battle/factions";
import { newCareer, pickFaction } from "../../ranked/career";
import {
  ARSENAL_IDS,
  COLOURS,
  COLOUR_IDS,
  arsenalCost,
  arsenalFaction,
  coloursOf,
} from "../catalog";
import {
  type Wallet,
  buyBlock,
  buyItem,
  costOf,
  equipColour,
  newTrees,
  nextSpecial,
  ownedArsenal,
  ownedArsenals,
} from "../tree";

/** A Rattlers Recruit with `scrap`: nothing needs a rank. */
function wallet(scrap: number): Wallet {
  return {
    career: pickFaction(newCareer(), "rattlers", () => 0.5),
    scrap,
    trees: newTrees(),
  };
}

describe("one wallet (0.60.0)", () => {
  it("every faction buys from it", () => {
    let w = wallet(200);
    w = {
      ...w,
      career: { ...w.career, unlocked: ["rattlers", "quiet"] },
    };
    w = { ...w, ...buyItem(w, "rattlers", "wrecker")! };
    expect(w.scrap).toBe(140);
    w = { ...w, ...buyItem(w, "quiet", "wraith")! };
    expect(w.scrap).toBe(140 - costOf("wraith"));
    expect(ownedArsenals(w.trees)).toMatchObject({
      rattlers: ["wrecker"],
      quiet: ["wraith"],
      brass: [],
    });
  });

  it("refuses what you can't afford, own, or can't use", () => {
    expect(buyBlock(wallet(59), "rattlers", "wrecker")).toBe("short");
    expect(buyItem(wallet(59), "rattlers", "wrecker")).toBeNull();
    expect(buyBlock(wallet(500), "brass", "brass-paint-ivory")).toBe("locked");
    expect(buyBlock(wallet(500), "rattlers", "wraith")).toBe("wrongFaction");
    expect(buyBlock(wallet(500), "rattlers", "brass-paint-ivory")).toBe(
      "wrongFaction"
    );
    const w = wallet(500);
    const after = { ...w, ...buyItem(w, "rattlers", "wrecker")! };
    expect(buyBlock(after, "rattlers", "wrecker")).toBe("owned");
    expect(buyItem(after, "rattlers", "wrecker")).toBeNull();
  });
});

describe("special cards", () => {
  it("are two a faction, for 60 and 120", () => {
    expect(ARSENAL_IDS).toHaveLength(8);
    expect(arsenalCost("wrecker")).toBe(60);
    expect(arsenalCost("allIn")).toBe(120);
    expect(arsenalCost("holdTheLine")).toBe(60);
    expect(arsenalCost("cathedral")).toBe(120);
    expect(arsenalFaction("wraith")).toBe("quiet");
    expect(costOf("orbitalLance")).toBe(120);
  });

  it("need only Scrap, in any order, at any rank", () => {
    expect(buyBlock(wallet(60), "rattlers", "wrecker")).toBeNull();
    const w = wallet(120);
    const bought = buyItem(w, "rattlers", "allIn")!;
    expect(bought.scrap).toBe(0);
    expect(ownedArsenal(bought.trees.rattlers)).toEqual(["allIn"]);
    // The worn looks are left alone.
    expect(bought.trees.rattlers.equipped).toEqual(w.trees.rattlers.equipped);
  });

  it("nextSpecial is the cheapest one left, then nothing", () => {
    let w = wallet(60);
    expect(nextSpecial(42, w.trees, "rattlers")).toEqual({
      id: "wrecker",
      cost: 60,
      isAffordable: false,
    });
    expect(nextSpecial(60, w.trees, "rattlers")?.isAffordable).toBe(true);
    w = { ...w, ...buyItem(w, "rattlers", "wrecker")! };
    expect(nextSpecial(w.scrap, w.trees, "rattlers")?.id).toBe("allIn");
    w = { ...w, scrap: 120 };
    w = { ...w, ...buyItem(w, "rattlers", "allIn")! };
    expect(nextSpecial(500, w.trees, "rattlers")).toBeNull();
  });
});

describe("looks", () => {
  it("one bought is worn at once, and can be taken off or swapped", () => {
    let w = wallet(200);
    w = { ...w, ...buyItem(w, "rattlers", "rattlers-paint-lime")! };
    expect(w.scrap).toBe(160);
    expect(w.trees.rattlers.equipped.paint).toBe("rattlers-paint-lime");
    w = { ...w, ...buyItem(w, "rattlers", "rattlers-paint-candy")! };
    expect(w.trees.rattlers.equipped.paint).toBe("rattlers-paint-candy");
    let trees = equipColour(
      w.trees,
      "rattlers",
      "paint",
      "rattlers-paint-lime"
    );
    expect(trees.rattlers.equipped.paint).toBe("rattlers-paint-lime");
    trees = equipColour(trees, "rattlers", "paint", null);
    expect(trees.rattlers.equipped.paint).toBeNull();
  });

  it("won't wear one you don't own, or in the wrong slot", () => {
    const trees = newTrees();
    expect(equipColour(trees, "rattlers", "paint", "rattlers-paint-lime")).toBe(
      trees
    );
    const owned = {
      ...trees,
      rattlers: { ...trees.rattlers, owned: ["rattlers-paint-lime" as const] },
    };
    expect(equipColour(owned, "rattlers", "trim", "rattlers-paint-lime")).toBe(
      owned
    );
  });

  it("every faction has a paint, a trim and a banner, each id once", () => {
    expect(new Set(COLOUR_IDS).size).toBe(COLOUR_IDS.length);
    for (const id of COLOUR_IDS) expect(COLOURS[id].id).toBe(id);
    for (const f of FACTION_IDS) {
      const kinds = new Set(coloursOf(f).map((c) => c.kind));
      expect([...kinds].sort()).toEqual(["banner", "paint", "trim"]);
    }
  });
});
