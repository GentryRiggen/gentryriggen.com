import { chooseAction } from "../../battle/ai";
import { ARSENAL, isArsenal } from "../../battle/cards";
import { apply, legalActions } from "../../battle/engine";
import { FACTION_IDS } from "../../battle/factions";
import { publicView } from "../../battle/view";
import { commanderMove, matchCommander, startMatch } from "../../match";
import { deckProblems } from "../../deck/rules";
import {
  MAX_CLEARANCE,
  MIN_CLEARANCE,
  fitDeck,
  fitsClearance,
} from "../../deck/tiers";
import { parAt } from "../../ranked/par";
import { RANK } from "../../ranked/ranks";
import { COMMANDER_VOICES } from "../commanderLines";
import {
  COMMANDERS,
  COMMANDER_IDS,
  LEADERS,
  OPPONENTS,
  commanderById,
  isCommanderId,
  leaderOf,
  rankOf,
  surnameOf,
} from "../commanders";

describe("commanders", () => {
  it("are twelve on the ladder, easiest first, with the Warlord last", () => {
    expect(COMMANDERS.map((c) => c.id)).toEqual([
      "brix",
      "ratchet",
      "okoro",
      "teller",
      "rook",
      "odell",
      "harrow",
      "imre",
      "gristle",
      "hollis",
      "varga",
      "kessra",
    ]);
    expect(COMMANDERS.filter((c) => c.isBoss).map((c) => c.id)).toEqual([
      "kessra",
    ]);
    expect(COMMANDERS.some((c) => c.isLeader)).toBe(false);
  });

  it("list every opponent's id, the ladder first, then the leaders", () => {
    expect(COMMANDER_IDS).toEqual([
      ...COMMANDERS.map((c) => c.id),
      "vane",
      "rattle",
      "wren",
      "pell",
    ]);
    expect(OPPONENTS.map((c) => c.id)).toEqual(COMMANDER_IDS);
  });

  it.each(COMMANDERS.map((c) => [c.id, c]))(
    "%s plays a 20-card deck legal for their faction at Clearance 2",
    (_, commander) => {
      expect(deckProblems(commander.deck, commander.faction)).toEqual([]);
      expect(fitsClearance(commander.deck, 2)).toBe(true);
    }
  );

  // Leaders fight from Captain up (par C6) with their unique cards in.
  it.each(LEADERS.map((c) => [c.id, c]))(
    "%s plays a 20-card deck with both its unique cards, legal at Captain's par",
    (_, leader) => {
      const arsenal = ARSENAL[leader.faction];
      expect(arsenal.every((id) => leader.deck.includes(id))).toBe(true);
      expect(deckProblems(leader.deck, leader.faction, arsenal)).toEqual([]);
      expect(fitsClearance(leader.deck, parAt(RANK.captain))).toBe(true);
    }
  );

  it("only the leaders carry unique cards", () => {
    for (const c of COMMANDERS) expect(c.deck.some(isArsenal)).toBe(false);
  });

  it.each(OPPONENTS.map((c) => [c.id, c]))(
    "%s trims to a legal deck at every par",
    (_, commander) => {
      for (let par = MIN_CLEARANCE; par <= MAX_CLEARANCE; par += 1) {
        const fitted = fitDeck(commander.deck, commander.faction, par);
        expect([
          par,
          deckProblems(fitted, commander.faction, ARSENAL[commander.faction]),
          fitsClearance(fitted, par),
        ]).toEqual([par, [], true]);
      }
    }
  );

  it("each field a Walker you can see the size of", () => {
    for (const c of OPPONENTS) {
      expect(Number.isInteger(c.walkerHull)).toBe(true);
      expect(c.walkerHull).toBeGreaterThanOrEqual(10);
      expect(c.walkerHull).toBeLessThanOrEqual(30);
      expect(c.noise).toBeGreaterThanOrEqual(0);
    }
  });

  it("has one leader per faction, each with a voice", () => {
    expect(LEADERS.every((c) => c.isLeader && !c.isBoss)).toBe(true);
    expect(LEADERS.map((c) => c.faction).sort()).toEqual(
      [...FACTION_IDS].sort()
    );
    for (const faction of FACTION_IDS) {
      const leader = leaderOf(faction);
      expect(leader.faction).toBe(faction);
      expect(COMMANDER_VOICES[leader.id]).toBeDefined();
    }
  });

  it("looks commanders up by id, leaders too", () => {
    expect(commanderById("okoro").name).toBe("Captain Okoro");
    expect(commanderById("wren").isLeader).toBe(true);
    expect(isCommanderId("kessra")).toBe(true);
    expect(isCommanderId("pell")).toBe(true);
    expect(isCommanderId("skirmish")).toBe(false);
    expect(() => commanderById("nobody" as "brix")).toThrow();
  });

  it("gives every commander a voice, a different deck from their faction-mate's", () => {
    for (const c of OPPONENTS) expect(COMMANDER_VOICES[c.id]).toBeDefined();
    const decks = COMMANDERS.map((c) => [...c.deck].sort().join());
    const seconds = ["ratchet", "teller", "odell", "imre", "gristle", "hollis"];
    for (const id of seconds) {
      const mine = [...commanderById(id as "brix").deck].sort().join();
      expect(decks.filter((d) => d === mine)).toHaveLength(1);
    }
  });

  it("splits a name into rank and surname; Wren has only the one", () => {
    const brix = commanderById("brix");
    expect([rankOf(brix), surnameOf(brix)]).toEqual(["Sergeant", "Brix"]);
    const wren = commanderById("wren");
    expect([rankOf(wren), surnameOf(wren)]).toEqual(["", "Wren"]);
  });
});

describe("a commander's move", () => {
  it("is legal, the same on a reload, and plain AI at noise 0 without look-ahead", () => {
    const brix = commanderById("brix");
    // Varga looks ahead since 0.23.0; without it she is the plain AI.
    const varga = { ...commanderById("varga"), isSharp: false };
    expect(brix.noise).toBeGreaterThan(0);
    expect(varga.noise).toBe(0);
    let battle = startMatch(9, "brix", 0, LEADERS[0].deck, "brass").battle;
    expect(battle.sides.enemy).toMatchObject({
      faction: brix.faction,
      walker: brix.walkerHull,
      walkerMax: brix.walkerHull,
    });
    for (let i = 0; i < 300 && !battle.winner; i += 1) {
      if (battle.active === "enemy") {
        const move = commanderMove(battle, brix);
        const copy = JSON.parse(JSON.stringify(battle));
        expect(commanderMove(copy, brix)).toEqual(move);
        expect(commanderMove(battle, varga)).toEqual(
          chooseAction(publicView(battle, "enemy"))
        );
        battle = apply(battle, move).state;
      } else {
        battle = apply(battle, legalActions(battle).at(-1)!).state;
      }
    }
  });
});

describe("who looks a move ahead (0.23.0)", () => {
  const foe = (isSharp: boolean) => ({
    noise: isSharp ? 0.15 : 0.8,
    isSharp,
    walkerHull: 20,
    clearance: 2,
  });

  it("the leaders and the four from Captain up do in Practice; the others don't", () => {
    expect(LEADERS.every((l) => l.isSharp)).toBe(true);
    expect(COMMANDERS.filter((c) => c.isSharp).map((c) => c.id)).toEqual([
      "gristle",
      "hollis",
      "varga",
      "kessra",
    ]);
    const practice = startMatch(1, "vane", 0, LEADERS[0].deck, "brass");
    expect(matchCommander(practice).isSharp).toBe(true);
  });

  it("in ranked your rank says, and a battle from before plays on greedy", () => {
    const at = (isSharp: boolean) =>
      startMatch(
        1,
        "vane",
        0,
        LEADERS[0].deck,
        "brass",
        "ranked",
        foe(isSharp)
      );
    expect(matchCommander(at(true)).isSharp).toBe(true);
    expect(matchCommander(at(false)).isSharp).toBe(false);
    const before = { ...at(true) };
    delete before.isSharp;
    expect(matchCommander(before).isSharp).toBe(false);
  });
});
