import {
  CARD_IDS,
  DECK_RULES,
  ORDERS,
  ORDER_IDS,
  RULES,
  UNITS,
  UNIT_IDS,
  type Pattern,
  costOf,
  factionOf,
} from "../battle/cards";
import { FACTIONS, FACTION_IDS, TRAIT_RULES } from "../battle/factions";
import {
  GUIDE_NUMBERS,
  ORDER_AIM_LINE,
  orderGuides,
  cloakedCosts,
  cloakedLine,
  cloakedOptions,
  factionGuides,
  legsLine,
  neutralCards,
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
        notes: unitNotes(g.id),
      });
      const isWall = def.pattern !== null && def.atk <= 0;
      if (!isWall) expect(g.line).toBe(reachLine(def.pattern));
      const reach =
        !def.pattern || isWall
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
      "ambusher",
      "bastion",
      "berserker",
      "brawler",
      "breacher",
      "cathedral",
      "chainGun",
      "cutthroat",
      "fireControl",
      "grudge",
      "hotrod",
      "knife",
      "lancer",
      "marksman",
      "medic",
      "militia",
      "picket",
      "railGun",
      "ripsaw",
      "scavenger",
      "scout",
      "shade",
      "sleeper",
      "spotter",
      "stalker",
      "strider",
      "wraith",
      "wrecker",
    ]);
    expect(by("any")).toEqual([
      "artillery",
      "dronebay",
      "hunterKiller",
      "mortar",
    ]);
    // The Bulwark has been a pure wall since 0.22.0.
    expect(by("never")).toEqual(["bulwark", "decoy", "loader", "relay"]);
    expect(unitTag("artillery")).toBe("ANY LANE");
    expect(unitTag("dronebay")).toBe("ANY REVEALED");
    expect(unitTag("stalker")).toBe("HIDDEN");
    expect(unitTag("stalker", true)).toBe("FOUND");
    expect(unitTag("shade")).toBe("HIDDEN");
    expect(unitTag("mortar")).toBe("ANY LANE");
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
    expect(stealthUnits()).toEqual(["stalker", "shade", "wraith", "cutthroat"]);
    expect(unitNotes("shade")[0]).toMatch(
      /^Hidden: the enemy sees an empty slot/
    );
    expect(unitNotes("mortar")).toEqual(["Back row only."]);
    expect(reachLine(UNITS.mortar.pattern)).toBe(
      "Any lane: the front row only."
    );
    expect(reachLine(UNITS.picket.pattern)).toBe(
      "Its own lane only: the front, or the back when the front is empty. Nothing can hit back."
    );
  });

  it("words every reach shape plainly", () => {
    const base: Pattern = {
      lanes: "own",
      ignoresGuard: false,
      frontOnly: false,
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
    expect(reachLine({ ...base, lanes: "any", frontOnly: true })).toBe(
      "Any lane: the front row only."
    );
  });

  it("names what a cloaked card could be from its cost", () => {
    expect(cloakedCosts()).toEqual([1, 2, 3, 4, 5]);
    // A Stalker never shows a card, nor a Shade.
    expect(cloakedLine(2)).toMatch(
      /^Cloaked: a Spotter or a Strider or a Bulwark or a Mortar or a Scavenger or a Loader or a Sleeper or a Knife\./
    );
    expect(cloakedLine(4)).toMatch(
      /^Cloaked: a Drone Bay or a Wrecker or a Hunter-Killer or a Ripsaw or a Grudge Engine or a Rail Gun or a Bastion\./
    );
    expect(cloakedLine(3)).toMatch(
      /^Cloaked: a Brawler or a Lancer or a Chain Gun or a Breacher or a Fire Control or a Berserker or a Hotrod or an Ambusher or a Marksman\./
    );
    expect(cloakedLine(5)).toMatch(/^Cloaked: an Artillery\./);
  });

  it("narrows a cloaked card to its side's faction and Neutral (0.14.0)", () => {
    expect(cloakedLine(2, "rattlers")).toMatch(
      /^Cloaked: a Strider or a Scavenger\./
    );
    expect(cloakedOptions(1, "quiet")).toBe("a Holo Decoy or a Militia");
    expect(cloakedOptions(1, "overwatch")).toBe("a Militia or a Picket");
    // The Quiet's 3 is a Shade or a Cutthroat (unseen), a Brawler or an
    // Ambusher: a card back is one of the two.
    expect(cloakedOptions(3, "quiet")).toBe("a Brawler or an Ambusher");
    expect(cloakedOptions(2, "brass")).toBe(
      "a Bulwark or a Mortar or a Loader"
    );
  });

  it("quotes the rules' own numbers", () => {
    expect(GUIDE_NUMBERS).toEqual({
      deckSize: DECK_RULES.size,
      maxCopies: DECK_RULES.maxCopies,
      watchtowerGun: TRAIT_RULES.watchtowerGun,
      hotStartCost: TRAIT_RULES.hotStartCost,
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
    expect(line).toMatch(/^Legs \(the Strider and the Wrecker\): once a turn/);
    expect(line).toMatch(/Move/);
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

describe("the guide's factions", () => {
  it("lists every card once, under its own faction or Neutral", () => {
    const guides = factionGuides();
    expect(guides.map((g) => g.name)).toEqual([
      "Brass Legion",
      "Red Rattlers",
      "The Quiet",
      "Overwatch",
    ]);
    const all = [...guides.flatMap((g) => g.cards), ...neutralCards()];
    expect([...all].sort()).toEqual([...CARD_IDS].sort());
    for (const g of guides) {
      expect(g.cards.every((c) => factionOf(c) === g.id)).toBe(true);
      expect(g).toMatchObject(FACTIONS[g.id]);
    }
    expect(guides[1].cards).toEqual([
      "nitro",
      "getaway",
      "overcharge",
      "scout",
      "scavenger",
      "strider",
      "berserker",
      "chainGun",
      "hotrod",
      "lancer",
      "ripsaw",
      "wrecker",
      "allIn",
    ]);
  });

  it("shares the Neutral cards, cheapest first", () => {
    const neutral = neutralCards();
    expect([...neutral].sort()).toEqual([
      "brawler",
      "fieldRepair",
      "flare",
      "medic",
      "militia",
      "resupply",
    ]);
    const costs = neutral.map(costOf);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });

  it("gives each faction one trait in one plain line", () => {
    const traits = FACTION_IDS.map((id) => FACTIONS[id].trait);
    expect(new Set(traits).size).toBe(4);
    expect(FACTIONS.overwatch.traitRule).toContain(
      String(TRAIT_RULES.watchtowerGun)
    );
    expect(FACTIONS.rattlers.traitRule).toContain(
      String(TRAIT_RULES.hotStartCost)
    );
  });
});
