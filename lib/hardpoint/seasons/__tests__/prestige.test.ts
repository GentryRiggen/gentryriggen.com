import { FACTION_IDS } from "../../battle/factions";
import { PEER_LINES, peerLine } from "../../commander/peerLines";
import { veteranSave } from "../../testing/saves";
import {
  PRESTIGE,
  buyPrestige,
  newPrestige,
  prestigeBlock,
  prestigeOf,
  wearPrestige,
} from "../prestige";
import { noMarks } from "../seasons";

function rich(scrap = 1000) {
  const save = veteranSave();
  return {
    ...save,
    trees: { ...save.trees, brass: { ...save.trees.brass, scrap } },
  };
}

describe("prestige Colours", () => {
  it("gives every faction a mark I item and a mark II item", () => {
    for (const faction of FACTION_IDS) {
      expect(prestigeOf(faction).map((p) => p.mark)).toEqual([1, 2]);
    }
    for (const item of Object.values(PRESTIGE)) {
      expect(item.blurb.length).toBeLessThanOrEqual(60);
    }
  });

  it("needs a mark: the first item one, the second two", () => {
    const save = rich();
    const none = noMarks();
    const one = { ...none, brass: 1 };
    const prestige = newPrestige();
    const args = [save.career, save.trees] as const;
    expect(
      prestigeBlock(...args, none, prestige, "brass", "brass-prestige-laurel")
    ).toBe("needsMark");
    expect(
      prestigeBlock(...args, one, prestige, "brass", "brass-prestige-laurel")
    ).toBeNull();
    expect(
      prestigeBlock(...args, one, prestige, "brass", "brass-prestige-marshal")
    ).toBe("needsMark");
    expect(
      prestigeBlock(
        ...args,
        { ...none, brass: 2 },
        prestige,
        "brass",
        "brass-prestige-marshal"
      )
    ).toBeNull();
  });

  it("refuses another faction's item, a locked faction and a short purse", () => {
    const save = rich(10);
    const marks = { ...noMarks(), brass: 3 };
    const prestige = newPrestige();
    expect(
      prestigeBlock(
        save.career,
        save.trees,
        marks,
        prestige,
        "brass",
        "quiet-prestige-silver"
      )
    ).toBe("wrongFaction");
    expect(
      prestigeBlock(
        save.career,
        save.trees,
        marks,
        prestige,
        "brass",
        "brass-prestige-laurel"
      )
    ).toBe("short");
    expect(
      prestigeBlock(
        { ...save.career, unlocked: ["rattlers"] },
        save.trees,
        marks,
        prestige,
        "brass",
        "brass-prestige-laurel"
      )
    ).toBe("locked");
  });

  it("spends that faction's Scrap and wears it at once", () => {
    const save = rich(450);
    const marks = { ...noMarks(), brass: 1 };
    const bought = buyPrestige(
      save.career,
      save.trees,
      marks,
      newPrestige(),
      "brass",
      "brass-prestige-laurel"
    );
    expect(bought?.trees.brass.scrap).toBe(250);
    expect(bought?.prestige.brass).toEqual({
      owned: ["brass-prestige-laurel"],
      worn: { trim: "brass-prestige-laurel", paint: null },
    });
    // Owned now: no second buy.
    expect(
      buyPrestige(
        save.career,
        bought!.trees,
        marks,
        bought!.prestige,
        "brass",
        "brass-prestige-laurel"
      )
    ).toBeNull();
  });

  it("takes off and puts back only what you own", () => {
    const owned = {
      ...newPrestige(),
      brass: {
        owned: ["brass-prestige-laurel" as const],
        worn: { trim: "brass-prestige-laurel" as const, paint: null },
      },
    };
    const off = wearPrestige(owned, "brass", "trim", null);
    expect(off.brass.worn.trim).toBeNull();
    expect(
      wearPrestige(off, "brass", "trim", "brass-prestige-laurel").brass.worn
        .trim
    ).toBe("brass-prestige-laurel");
    expect(wearPrestige(off, "brass", "paint", "brass-prestige-marshal")).toBe(
      off
    );
    expect(wearPrestige(off, "brass", "paint", "brass-prestige-laurel")).toBe(
      off
    );
  });
});

describe("leaders greeting a marked commander", () => {
  const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

  it("has 3+ short lines per leader", () => {
    for (const lines of Object.values(PEER_LINES)) {
      expect(lines.length).toBeGreaterThanOrEqual(3);
      expect(new Set(lines).size).toBe(lines.length);
      for (const line of lines) {
        expect(words(line)).toBeGreaterThanOrEqual(4);
        expect(words(line)).toBeLessThanOrEqual(12);
        expect(line.length).toBeLessThanOrEqual(60);
      }
    }
  });

  it("greets as a peer only a leader, only with a mark", () => {
    expect(peerLine("vane", 0, 1)).toBeNull();
    expect(peerLine("brix", 2, 1)).toBeNull();
    expect(PEER_LINES.vane).toContain(peerLine("vane", 1, 1));
    expect(PEER_LINES.pell).toContain(peerLine("pell", 4, 99));
    expect(peerLine("wren", 1, 7)).toBe(peerLine("wren", 1, 7));
  });
});
