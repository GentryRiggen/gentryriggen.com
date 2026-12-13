import {
  CARD_IDS,
  DECK_RULES,
  ORDERS,
  ORDER_IDS,
  RULES,
  UNITS,
  UNIT_IDS,
  type Pattern,
  doctrineOf,
} from "../battle/cards";
import {
  GUIDE_NUMBERS,
  ORDER_AIM_LINE,
  orderGuides,
  cloakedCosts,
  cloakedLine,
  doctrineGuides,
  legsLine,
  reachLine,
  stealthUnits,
  unitGuides,
  unitNotes,
  unitTag,
} from "../guide";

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
        notes: unitNotes(g.id),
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
    expect(by("lane")).toEqual([
      "brawler",
      "lancer",
      "scout",
      "spotter",
      "stalker",
      "strider",
    ]);
    expect(by("any")).toEqual(["artillery", "dronebay"]);
    expect(by("never")).toEqual(["decoy"]);
    expect(unitTag("artillery")).toBe("ANY LANE");
    expect(unitTag("dronebay")).toBe("ANY REVEALED");
    expect(unitTag("stalker")).toBe("HIDDEN");
    expect(unitTag("stalker", true)).toBe("FOUND");
    expect(unitTag("lancer")).toBeNull();
  });

  it("notes what the new mechs do besides firing", () => {
    expect(unitNotes("dronebay")).toEqual(["Back row only."]);
    expect(unitNotes("stalker")[0]).toMatch(
      /^Hidden: the enemy sees an empty slot/
    );
    expect(unitNotes("spotter")[0]).toMatch(/every enemy mech in its lane/);
    expect(unitNotes("scout")[0]).toMatch(/pings its lane/);
    expect(unitNotes("brawler")).toEqual([]);
    expect(unitNotes("strider")).toEqual([legsLine()]);
    expect(reachLine(UNITS.dronebay.pattern)).toBe(
      "Any lane: any revealed enemy mech, front or back, even past a guard. Nothing can hit back. Can't fire at the Walker."
    );
    expect(stealthUnits()).toEqual(["stalker"]);
  });

  it("words every reach shape plainly", () => {
    const base: Pattern = {
      lanes: "own",
      ignoresGuard: false,
      revealedOnly: false,
      bombards: true,
      remote: false,
    };
    expect(reachLine(null)).toMatch(/^Never fires/);
    expect(reachLine(base)).toBe(
      "Its own lane only: the front, or the back when the front is empty."
    );
    expect(reachLine({ ...base, ignoresGuard: true })).toMatch(
      /own lane only.*past a guard/i
    );
    expect(reachLine({ ...base, lanes: "any" })).toBe(
      "Any lane: the front of any lane, or the back of a lane whose front is empty."
    );
    expect(reachLine({ ...base, lanes: "any", ignoresGuard: true })).toMatch(
      /^Any lane.*past a guard/
    );
  });

  it("names what a cloaked card could be from its cost", () => {
    expect(cloakedCosts()).toEqual([1, 2, 3, 4, 6]);
    // A Stalker never shows a card: a face-down 2 is a Spotter or a Strider.
    expect(cloakedLine(2)).toMatch(/^Cloaked: a Spotter or a Strider\./);
    expect(cloakedLine(4)).toMatch(/^Cloaked: a Drone Bay\./);
    expect(cloakedLine(1)).toMatch(/^Cloaked: a Scout or a Holo Decoy\./);
    expect(cloakedLine(3)).toMatch(/^Cloaked: a Brawler or a Lancer\./);
    expect(cloakedLine(6)).toMatch(/^Cloaked: an Artillery\./);
  });

  it("quotes the rules' own numbers", () => {
    expect(GUIDE_NUMBERS).toEqual({
      deckSize: DECK_RULES.size,
      maxCopies: DECK_RULES.maxCopies,
      maxDoctrines: DECK_RULES.maxDoctrines,
      walkerHull: RULES.walkerHull,
      startPower: RULES.startPower,
      maxPower: RULES.maxPower,
      openingHand: RULES.openingHand,
      secondHand: RULES.openingHand + RULES.secondSideExtra,
      secondPower: RULES.startPower + RULES.secondSidePower,
      gunDamage: RULES.gunDamage,
    });
  });
});

describe("the guide's Legs line", () => {
  it("says how to step, and who has Legs", () => {
    const line = legsLine();
    expect(line).toMatch(/^Legs \(the Strider\): once a turn/);
    expect(line).toMatch(/MOVE/);
  });
});

describe("the guide's orders", () => {
  it("has one row per order, from that order's own data", () => {
    const guides = orderGuides();
    expect(guides.map((g) => g.id).sort()).toEqual([...ORDER_IDS].sort());
    for (const g of guides) {
      const def = ORDERS[g.id];
      expect(g).toEqual({
        id: g.id,
        name: def.name,
        cost: def.cost,
        line: def.rule,
        aim: ORDER_AIM_LINE[def.aim],
      });
    }
    // Cheapest first.
    const costs = guides.map((g) => g.cost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });
});

describe("the guide's doctrines", () => {
  it("lists every card once, under its own doctrine", () => {
    const guides = doctrineGuides();
    expect(guides.map((g) => g.name)).toEqual([
      "Assault",
      "Shadow",
      "Siege",
      "Neutral",
    ]);
    const all = guides.flatMap((g) => g.cards);
    expect([...all].sort()).toEqual([...CARD_IDS].sort());
    for (const g of guides) {
      expect(g.cards.every((c) => doctrineOf(c) === g.id)).toBe(true);
    }
    expect(guides[0].cards).toEqual([
      "overcharge",
      "scout",
      "strider",
      "lancer",
    ]);
  });
});
