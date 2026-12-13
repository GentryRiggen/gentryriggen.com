import { RULES, UNITS, UNIT_IDS } from "../battle/cards";
import {
  GUIDE_NUMBERS,
  cloakedCosts,
  cloakedLine,
  reachLine,
  reachTag,
  unitGuides,
} from "../guide";
import { RUN } from "../run/run";

describe("the How to play guide", () => {
  it("has one line per unit, made from that unit's own data", () => {
    const guides = unitGuides();
    expect(guides.map((g) => g.id).sort()).toEqual([...UNIT_IDS].sort());
    for (const g of guides) {
      const def = UNITS[g.id];
      expect(g).toMatchObject({
        name: def.name,
        cost: def.cost,
        atk: def.atk,
        hull: def.hull,
        line: reachLine(def.pattern),
      });
      const reach = !def.pattern
        ? "never"
        : def.pattern.lanes === "any"
          ? "any"
          : "lane";
      expect(g.reach).toBe(reach);
    }
  });

  it("says which mechs stay in their lane and which reach across", () => {
    const by = (reach: string) =>
      unitGuides()
        .filter((g) => g.reach === reach)
        .map((g) => g.id)
        .sort();
    expect(by("lane")).toEqual(["brawler", "lancer", "scout"]);
    expect(by("any")).toEqual(["artillery"]);
    expect(by("never")).toEqual(["decoy"]);
    expect(reachTag(UNITS.artillery.pattern)).toBe("ANY LANE");
    expect(reachTag(UNITS.lancer.pattern)).toBeNull();
  });

  it("words every reach shape plainly", () => {
    expect(reachLine(null)).toMatch(/^Never fires/);
    expect(reachLine({ lanes: "own", ignoresGuard: false })).toBe(
      "Its own lane only: the front, or the back when the front is empty."
    );
    expect(reachLine({ lanes: "own", ignoresGuard: true })).toMatch(
      /own lane only.*past a guard/i
    );
    expect(reachLine({ lanes: "any", ignoresGuard: false })).toBe(
      "Any lane: the front of any lane, or the back of a lane whose front is empty."
    );
    expect(reachLine({ lanes: "any", ignoresGuard: true })).toMatch(
      /^Any lane.*past a guard/
    );
  });

  it("names what a cloaked card could be from its cost", () => {
    expect(cloakedCosts()).toEqual([1, 3, 5]);
    expect(cloakedLine(1)).toMatch(/^Cloaked: a Scout or a Holo Decoy\./);
    expect(cloakedLine(3)).toMatch(/^Cloaked: a Brawler or a Lancer\./);
    expect(cloakedLine(5)).toMatch(/^Cloaked: an Artillery\./);
    // An upgraded 1 can't be a Decoy: Decoys never take upgrades.
    expect(cloakedLine(1, true)).toMatch(/^Cloaked: a Scout\. It's upgraded/);
  });

  it("quotes the rules' own numbers", () => {
    expect(GUIDE_NUMBERS).toEqual({
      commanders: RUN.battles,
      startPower: RULES.startPower,
      maxPower: RULES.maxPower,
      openingHand: RULES.openingHand,
      secondHand: RULES.openingHand + RULES.secondSideExtra,
      secondPower: RULES.startPower + RULES.secondSidePower,
      gunDamage: RULES.gunDamage,
      patchUp: RUN.patchUp,
    });
  });
});
