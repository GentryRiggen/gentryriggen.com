import { FACTION_IDS } from "../../battle/factions";
import { newCareer, pickFaction } from "../../ranked/career";
import { RANK, rankedAt } from "../../ranked/ranks";
import {
  ARSENAL_IDS,
  CLEARANCE_IDS,
  COLOURS,
  COLOUR_IDS,
  arsenalCost,
  arsenalFaction,
  coloursOf,
} from "../catalog";
import {
  addScrap,
  buyBlock,
  buyItem,
  costOf,
  equipColour,
  fieldedClearances,
  fieldedOf,
  newTrees,
  ownedClearance,
  ownedArsenal,
  ownedArsenals,
  ownedClearances,
  type Trees,
} from "../tree";

function rattlersPlayer() {
  return pickFaction(newCareer(), "rattlers", () => 0.5);
}

function withScrap(trees: Trees, amount: number): Trees {
  return addScrap(trees, "rattlers", amount);
}

describe("the faction tree", () => {
  it("Scrap belongs to the faction that earned it", () => {
    const trees = addScrap(newTrees(), "quiet", 4);
    expect(trees.quiet.scrap).toBe(4);
    expect(trees.rattlers.scrap).toBe(0);
  });

  it("the Workshop is the first buy: Colours wait for it", () => {
    const career = rattlersPlayer();
    const trees = withScrap(newTrees(), 100);
    expect(buyBlock(career, trees, "rattlers", "rattlers-paint-lime")).toBe(
      "needsWorkshop"
    );
    const bought = buyItem(career, trees, "rattlers", "workshop")!;
    expect(bought.career.workshop).toEqual(["rattlers"]);
    expect(bought.trees.rattlers.scrap).toBe(97);
    expect(buyBlock(bought.career, bought.trees, "rattlers", "workshop")).toBe(
      "owned"
    );
    expect(
      buyBlock(bought.career, bought.trees, "rattlers", "rattlers-paint-lime")
    ).toBeNull();
  });

  it("refuses what you can't afford, a locked faction and another's Colour", () => {
    const career = rattlersPlayer();
    const trees = withScrap(newTrees(), 2);
    expect(buyBlock(career, trees, "rattlers", "workshop")).toBe("short");
    expect(buyItem(career, trees, "rattlers", "workshop")).toBeNull();
    expect(buyBlock(career, trees, "brass", "workshop")).toBe("locked");
    const open = { ...career, workshop: ["rattlers" as const] };
    expect(
      buyBlock(open, withScrap(trees, 500), "rattlers", "brass-paint-ivory")
    ).toBe("wrongFaction");
  });

  it("a Colour bought is worn at once, and can be taken off or swapped", () => {
    const career = { ...rattlersPlayer(), workshop: ["rattlers" as const] };
    let trees = withScrap(newTrees(), 200);
    trees = buyItem(career, trees, "rattlers", "rattlers-paint-lime")!.trees;
    expect(trees.rattlers.scrap).toBe(160);
    expect(trees.rattlers.equipped.paint).toBe("rattlers-paint-lime");
    trees = buyItem(career, trees, "rattlers", "rattlers-paint-candy")!.trees;
    expect(trees.rattlers.equipped.paint).toBe("rattlers-paint-candy");
    trees = equipColour(trees, "rattlers", "paint", "rattlers-paint-lime");
    expect(trees.rattlers.equipped.paint).toBe("rattlers-paint-lime");
    trees = equipColour(trees, "rattlers", "paint", null);
    expect(trees.rattlers.equipped.paint).toBeNull();
  });

  it("won't wear a Colour you don't own, or in the wrong slot", () => {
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

describe("Clearance in the tree", () => {
  const open = () => ({
    ...rattlersPlayer(),
    workshop: ["rattlers" as const],
  });

  it("is bought in order, after the Workshop, for 10, 20 … 90", () => {
    const shut = rattlersPlayer();
    const rich = withScrap(newTrees(), 500);
    expect(buyBlock(shut, rich, "rattlers", "clearance-2")).toBe(
      "needsWorkshop"
    );
    const career = open();
    expect(buyBlock(career, rich, "rattlers", "clearance-3")).toBe(
      "needsPrevious"
    );
    let trees = buyItem(career, rich, "rattlers", "clearance-2")!.trees;
    expect(trees.rattlers.scrap).toBe(490);
    expect(ownedClearance(trees.rattlers)).toBe(2);
    expect(buyBlock(career, trees, "rattlers", "clearance-2")).toBe("owned");
    trees = buyItem(career, trees, "rattlers", "clearance-3")!.trees;
    expect(trees.rattlers.scrap).toBe(470);
    expect(ownedClearance(trees.rattlers)).toBe(3);
  });

  it("stops at par + 2 of your best rank, and fields par + 2 of your rank", () => {
    const career = open();
    let trees = withScrap(newTrees(), 500);
    trees = buyItem(career, trees, "rattlers", "clearance-2")!.trees;
    trees = buyItem(career, trees, "rattlers", "clearance-3")!.trees;
    // A Recruit's par is C1: C3 is as far as it goes.
    expect(buyBlock(career, trees, "rattlers", "clearance-4")).toBe(
      "needsRank"
    );
    const climbed = {
      ...career,
      ladders: {
        ...career.ladders,
        rattlers: { ...rankedAt(RANK.recruit), bestRank: RANK.private },
      },
    };
    expect(buyBlock(climbed, trees, "rattlers", "clearance-4")).toBeNull();
    trees = buyItem(climbed, trees, "rattlers", "clearance-4")!.trees;
    // Back at Recruit, you own C4 but field C3.
    expect(ownedClearance(trees.rattlers)).toBe(4);
    expect(fieldedOf(climbed, trees, "rattlers")).toBe(3);
    expect(ownedClearances(trees).rattlers).toBe(4);
    expect(fieldedClearances(climbed, trees).brass).toBe(1);
  });

  it("costs 450 Scrap in all", () => {
    expect(CLEARANCE_IDS.reduce((s, id) => s + costOf(id), 0)).toBe(450);
  });
});

describe("the Arsenal in the tree (0.22.0)", () => {
  const at = (rank: number) => {
    const career = { ...rattlersPlayer(), workshop: ["rattlers" as const] };
    return {
      ...career,
      ladders: {
        ...career.ladders,
        rattlers: { ...rankedAt(RANK.recruit), bestRank: rank },
      },
    };
  };

  it("sells each faction's two cards, 60 and 120", () => {
    expect(ARSENAL_IDS).toHaveLength(8);
    expect(arsenalCost("wrecker")).toBe(60);
    expect(arsenalCost("allIn")).toBe(120);
    expect(arsenalCost("holdTheLine")).toBe(60);
    expect(arsenalCost("cathedral")).toBe(120);
    expect(arsenalFaction("wraith")).toBe("quiet");
    expect(costOf("orbitalLance")).toBe(120);
  });

  it("the first needs Sergeant, the second Captain, by your best rank", () => {
    const rich = withScrap(newTrees(), 500);
    expect(buyBlock(at(RANK.corporal), rich, "rattlers", "wrecker")).toBe(
      "needsRank"
    );
    expect(buyBlock(at(RANK.sergeant), rich, "rattlers", "wrecker")).toBeNull();
    expect(buyBlock(at(RANK.lieutenant), rich, "rattlers", "allIn")).toBe(
      "needsRank"
    );
    expect(buyBlock(at(RANK.captain), rich, "rattlers", "allIn")).toBeNull();
  });

  it("waits for the Workshop, refuses another faction's and what you can't afford", () => {
    const shut = { ...at(RANK.captain), workshop: [] };
    const rich = withScrap(newTrees(), 500);
    expect(buyBlock(shut, rich, "rattlers", "wrecker")).toBe("needsWorkshop");
    expect(buyBlock(at(RANK.captain), rich, "rattlers", "wraith")).toBe(
      "wrongFaction"
    );
    const poor = withScrap(newTrees(), 59);
    expect(buyBlock(at(RANK.captain), poor, "rattlers", "wrecker")).toBe(
      "short"
    );
  });

  it("a bought card joins the owned list and the faction's pool, once", () => {
    const career = at(RANK.captain);
    let trees = withScrap(newTrees(), 200);
    trees = buyItem(career, trees, "rattlers", "wrecker")!.trees;
    expect(trees.rattlers.scrap).toBe(140);
    expect(ownedArsenal(trees.rattlers)).toEqual(["wrecker"]);
    expect(ownedArsenals(trees)).toMatchObject({
      rattlers: ["wrecker"],
      brass: [],
    });
    expect(buyBlock(career, trees, "rattlers", "wrecker")).toBe("owned");
    trees = buyItem(career, trees, "rattlers", "allIn")!.trees;
    expect(trees.rattlers.scrap).toBe(20);
    expect(ownedArsenal(trees.rattlers)).toEqual(["wrecker", "allIn"]);
  });
});
