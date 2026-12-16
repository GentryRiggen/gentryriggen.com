import { cardDef } from "../../battle/cards";
import { mulberry32 } from "../../battle/rng";
import { COMMANDERS } from "../../commander/commanders";
import { deckProblems } from "../../deck/rules";
import { emptySave, withFirstFaction } from "../../save";
import { rankName } from "../../ranked/ranks";
import { CALLSIGNS, callsignOf, pickCallsign } from "../callsigns";
import { fieldsOf, parseSharedDeck, sharedDeckOf } from "../deck";
import { HOUSE_PILOTS, houseFoe, houseFoes } from "../house";
import { TEST_DECK } from "../testing";

const stored = (patch: object = {}) => ({ ...fieldsOf(TEST_DECK), ...patch });

describe("parseSharedDeck", () => {
  it("gives back what was shared", () => {
    expect(parseSharedDeck(fieldsOf(TEST_DECK))).toEqual({
      ...TEST_DECK,
      cards: expect.arrayContaining(TEST_DECK.cards),
    });
    expect(parseSharedDeck(fieldsOf(TEST_DECK))?.cards).toHaveLength(20);
  });

  it("drops anything that isn't a deck", () => {
    for (const v of [
      null,
      undefined,
      0,
      "deck",
      [],
      {},
      () => 1,
      Object.create(stored()),
    ])
      expect(parseSharedDeck(v)).toBeNull();
  });

  it.each([
    ["an unknown faction", { faction: "pirates" }],
    ["a faction off the prototype", { faction: "constructor" }],
    ["another faction's cards", { faction: "quiet", paint: "none" }],
    ["an unknown card", { singles: ["artillery", "breacher", "flare", "x"] }],
    [
      "a card off the prototype",
      { singles: ["artillery", "breacher", "flare", "toString"] },
    ],
    ["too few cards", { singles: ["flare"] }],
    ["a huge list", { singles: Array(100_000).fill("flare") }],
    ["cards as text", { pairs: "bulwark", singles: "x" }],
    ["three of a card", { singles: ["bulwark", "breacher", "flare", "scan"] }],
    [
      "a deck over its Clearance",
      { singles: ["cathedral", "breacher", "flare", "rangingShot"] },
    ],
    ["a Clearance past the rank", { clearance: 9 }],
    ["a rank past the top", { rank: 10 }],
    ["a rank as text", { rank: "2" }],
    ["NaN", { rank: NaN }],
    ["a callsign past the end", { callsign: CALLSIGNS.length }],
    ["a typed callsign", { callsign: "Sam" }],
    ["a stage behind the rank", { stage: "standing" }],
    ["another faction's paint", { paint: "quiet-paint-bone" }],
    ["a paint off the prototype", { paint: "__proto__" }],
    ["a trim that is a paint", { trim: "brass-paint-ivory" }],
    ["an unknown trophy", { trophy: "nobody" }],
    ["a missing trophy", { trophy: undefined }],
  ])("drops %s", (_what, patch) => {
    expect(parseSharedDeck(stored(patch))).toBeNull();
  });
});

describe("sharedDeckOf", () => {
  const fresh = withFirstFaction(emptySave(), "rattlers", mulberry32(1));
  const save = { ...fresh, drills: { ...fresh.drills, skipped: true } };

  it("has nothing to share before training is over", () => {
    expect(sharedDeckOf(fresh, 3)).toBeNull();
    expect(sharedDeckOf(emptySave(), 3)).toBeNull();
  });

  it("shares the ranked deck, and nothing anyone typed", () => {
    const typed = {
      ...save,
      walkerName: "Sams robot",
      decks: save.decks.map((d) => ({ ...d, name: "Sams deck" })),
    };
    const deck = sharedDeckOf(typed, 3);
    expect(deck?.faction).toBe("rattlers");
    expect(JSON.stringify(deck)).not.toContain("Sam");
    expect(Object.keys(fieldsOf(deck!)).sort()).toEqual(
      [
        "callsign",
        "clearance",
        "faction",
        "pairs",
        "paint",
        "rank",
        "singles",
        "stage",
        "trim",
        "trophy",
      ].sort()
    );
  });
});

describe("house decks", () => {
  it("are legal and shareable at every rank", () => {
    for (const p of HOUSE_PILOTS)
      for (let rank = 0; rank <= 9; rank += 1) {
        const foe = houseFoe(p, rank);
        expect(foe.id).toBeNull();
        expect(
          deckProblems(foe.cards, foe.faction, foe.clearance, foe.cards)
        ).toEqual([]);
        expect(parseSharedDeck(fieldsOf(foe))).not.toBeNull();
      }
  });

  it("offers one of each pilot, two a faction", () => {
    const foes = houseFoes(4, mulberry32(2));
    expect(new Set(foes.map((f) => f.callsign)).size).toBe(8);
    expect(foes.filter((f) => f.faction === "quiet")).toHaveLength(2);
  });
});

describe("callsigns", () => {
  it("are distinct, short and nobody else's name", () => {
    expect(CALLSIGNS).toHaveLength(120);
    expect(new Set(CALLSIGNS.map((c) => c.toLowerCase())).size).toBe(120);
    const taken = COMMANDERS.map((c) => c.name.toLowerCase());
    for (const c of CALLSIGNS) {
      expect(c).toMatch(/^[A-Z][A-Za-z' -]{2,17}$/);
      expect(taken.some((t) => t.includes(c.toLowerCase()))).toBe(false);
      expect(c).not.toBe(rankName(0));
    }
  });

  it("never picks the one you have", () => {
    for (let i = 0; i < 120; i += 1) {
      expect(pickCallsign(() => i / 120, 5)).not.toBe(5);
      expect(CALLSIGNS).toContain(callsignOf(pickCallsign(() => 0.999999, 5)));
    }
  });
});

it("the test deck only has real cards", () => {
  for (const c of TEST_DECK.cards) expect(cardDef(c)).toBeDefined();
});
