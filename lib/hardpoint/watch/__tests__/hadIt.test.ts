import { newChain } from "../../battle/chain";
import { apply, legalActions } from "../../battle/engine";
import { battle, card, mech } from "../../battle/testing/fixtures";
import type {
  BattleState,
  CardId,
  FactionId,
  Mech,
  SlotIndex,
} from "../../battle/types";
import { solvePuzzle } from "../../puzzles/solve";
import { knownAt } from "../certain";
import { findHadIt, type HadIt, hadIt, winsAt } from "../hadIt";
import type { Watch } from "../watch";

type Layout = Partial<Record<SlotIndex, Mech>>;

interface Setup {
  you?: FactionId;
  foe?: FactionId;
  mine?: Layout;
  theirs?: Layout;
  hand?: readonly CardId[];
  /** Your deck, top first. */
  deck?: readonly CardId[];
  hull?: number;
  /** Cards of theirs that are nowhere you can count them. */
  missing?: number;
}

/** Your turn, just begun. Every card of theirs counted for but `missing`. */
function turn({
  you = "brass",
  foe = "brass",
  mine = {},
  theirs = {},
  hand = [],
  deck = [],
  hull = 3,
  missing = 0,
}: Setup): BattleState {
  const s = battle(mine, theirs, "player", { player: you, enemy: foe });
  const { player, enemy } = s.sides;
  player.hand = hand.map((unit, i) => card(500 + i, unit));
  player.deck = deck.map((unit, i) => card(600 + i, unit));
  player.discard = [];
  enemy.walker = hull;
  // An unseen one of theirs is missing too: nobody can see it to count it.
  const standing = enemy.board.filter((m) => m !== null).length;
  enemy.deck = enemy.deck.slice(0, 20 - enemy.hand.length - standing - missing);
  return s;
}

/** A battle that is this one turn, and wasn't won. */
const only = (...turns: BattleState[]): Watch => ({
  positions: turns.map((b) => ({
    battle: b,
    chain: newChain("player"),
    step: 0,
  })),
  steps: turns.slice(1).map(() => []),
  turns: turns.map((_, i) => i),
});

const shown = (unit: Parameters<typeof mech>[0], more: Partial<Mech> = {}) =>
  mech(unit, { revealed: true, ...more });

/** It truly wins this turn, so only what you couldn't know refuses it. */
function refuses(setup: Setup) {
  const s = turn(setup);
  expect(solvePuzzle(s)).not.toBeNull();
  expect(hadIt(only(s))).toBeNull();
}

function claims(setup: Setup): HadIt {
  const s = turn(setup);
  const claim = hadIt(only(s));
  if (!claim) throw new Error("nothing claimed");
  expect(winsAt(s, claim.line)).toBe(true);
  return claim;
}

describe("a turn you had", () => {
  it("is one that wins from what you could see", () => {
    const { line, round } = claims({ mine: { 0: mech("brawler") } });
    expect(round).toBe(1);
    expect(line).toEqual([
      { type: "attack", from: 0, target: { kind: "walker" } },
    ]);
  });

  it("isn't one that falls short", () => {
    expect(
      hadIt(only(turn({ mine: { 0: mech("brawler") }, hull: 4 })))
    ).toBeNull();
  });

  it("puts the moves in the order that wins, with none to spare", () => {
    const { line } = claims({
      you: "rattlers",
      mine: { 0: mech("scout"), 1: mech("scout"), 3: mech("lancer") },
      theirs: { 0: shown("militia") },
      hand: ["militia", "hotrod"],
      hull: 9,
    });
    // The Scout in the lane clears it for the Lancer behind.
    expect(line[line.length - 1]).toMatchObject({
      type: "attack",
      target: { kind: "walker" },
    });
    for (let i = 0; i < line.length; i += 1) {
      const without = line.filter((_, n) => n !== i);
      expect(
        winsAt(
          turn({
            you: "rattlers",
            mine: { 0: mech("scout"), 1: mech("scout"), 3: mech("lancer") },
            theirs: { 0: shown("militia") },
            hand: ["militia", "hotrod"],
            hull: 9,
          }),
          without
        )
      ).toBe(false);
    }
  });

  it("holds with a face-down card in a lane it never needs", () => {
    claims({
      mine: { 0: mech("brawler") },
      theirs: { 1: mech("bulwark"), 5: mech("loader") },
    });
  });

  it("is the last of them, and never the turn you did win on", () => {
    const early = turn({ mine: { 0: mech("brawler") } });
    const late = { ...early, round: 4 };
    const theirs = { ...early, active: "enemy" as const };
    const lost = { ...theirs, winner: "enemy" as const };
    expect(hadIt(only(early, theirs, late, lost))).toMatchObject({
      at: 2,
      round: 4,
    });
    const won = { ...late, winner: "player" as const };
    const watch = only(early, theirs, late, won);
    // The turn it was won on begins at 2 and ends the battle.
    expect(hadIt({ ...watch, turns: [0, 1, 2] })).toMatchObject({ at: 0 });
  });
});

describe("what you couldn't know refuses it", () => {
  const brawlers = { 0: mech("brawler"), 1: mech("brawler") };

  it("a Tripwire, wherever it is", () => {
    const s = turn({ mine: { 0: mech("brawler") }, foe: "overwatch" });
    expect(hadIt(only(s))).not.toBeNull();
    s.sides.enemy.wires = [2];
    expect(solvePuzzle(s)).not.toBeNull();
    expect(hadIt(only(s))).toBeNull();
  });

  it("a rigged mech", () => {
    const theirs = (rigged: boolean): Layout => ({
      2: shown("militia", rigged ? { rigged } : {}),
    });
    claims({ mine: brawlers, theirs: theirs(false), foe: "quiet" });
    refuses({ mine: brawlers, theirs: theirs(true), foe: "quiet" });
  });

  it("a face-down card in the way, however weak it really is", () => {
    const mine = { 0: mech("brawler"), 3: mech("brawler") };
    claims({ mine, theirs: { 0: shown("militia") } });
    refuses({ mine, theirs: { 0: mech("militia") } });
  });

  it("a card you'd have had to draw", () => {
    refuses({
      you: "rattlers",
      hand: ["resupply"],
      deck: ["hotrod", "hotrod"],
    });
    refuses({ you: "overwatch", hand: ["scan"], deck: ["hotrod"] });
  });

  it("an order brought back that draws", () => {
    const s = turn({
      you: "overwatch",
      hand: ["rerun"],
      deck: ["hotrod"],
      theirs: { 1: mech("militia") },
    });
    s.sides.player.discard = [card(700, "scan")];
    expect(solvePuzzle(s)).not.toBeNull();
    expect(hadIt(only(s))).toBeNull();
  });

  it("an empty lane someone unseen may stand in", () => {
    const mine = { 0: mech("brawler") };
    // Every card of theirs counted: nobody can be there.
    claims({ mine, foe: "quiet" });
    refuses({ mine, foe: "quiet", missing: 1 });
    // One really is there, two lanes over: still not yours to know.
    refuses({ mine, foe: "quiet", theirs: { 2: mech("stalker") } });
    // Only the Quiet hide.
    claims({ mine, foe: "rattlers", missing: 1 });
  });

  it("a slot emptied this turn is empty, whoever may be unseen", () => {
    const mine = { 0: mech("brawler"), 3: mech("brawler") };
    const both = { 0: shown("militia"), 3: shown("decoy") };
    claims({
      mine: { ...mine, 1: mech("artillery") },
      theirs: both,
      foe: "quiet",
      missing: 1,
    });
    refuses({
      mine,
      theirs: { 0: shown("militia") },
      foe: "quiet",
      missing: 1,
    });
  });

  it("a Barrage or a Hammerfall on something face-down", () => {
    const barrage = {
      mine: { 0: mech("brawler") },
      hand: ["barrage"] as const,
    };
    claims({ ...barrage, theirs: { 0: shown("militia") } });
    refuses({ ...barrage, theirs: { 0: mech("militia") } });
    const hammer = (theirs: Layout) => {
      const s = turn({ theirs, hull: 1 });
      s.sides.player.walker = 4;
      return s;
    };
    const lanes = (front: Mech): Layout => ({
      0: front,
      1: shown("bulwark"),
      2: shown("bulwark"),
    });
    expect(
      hadIt(only(hammer(lanes(shown("militia", { hull: 1 })))))
    ).not.toBeNull();
    const down = hammer(lanes(mech("militia", { hull: 1 })));
    expect(solvePuzzle(down)).not.toBeNull();
    expect(hadIt(only(down))).toBeNull();
  });

  it("a card you would have had to turn up first", () => {
    // A Flare, a Spotter or All Eyes shows it, then it falls.
    const lane = { 0: mech("dronebay"), 3: mech("spotter") };
    const theirs = { 0: mech("militia") };
    refuses({ you: "overwatch", mine: lane, theirs, hand: ["flare"], hull: 2 });
    refuses({
      you: "overwatch",
      mine: { 1: mech("dronebay"), 3: mech("spotter") },
      theirs,
      hand: ["spotter"],
      hull: 2,
    });
    const s = turn({ you: "overwatch", mine: lane, theirs, hull: 2 });
    s.sides.player.walker = 4;
    expect(solvePuzzle(s)).not.toBeNull();
    expect(hadIt(only(s))).toBeNull();
  });

  it("a shot of theirs that may have a Loader behind it", () => {
    const turncoat = (back: Mech | null, foe: FactionId): Setup => ({
      you: "quiet",
      foe,
      mine: { 1: mech("knife") },
      theirs: {
        0: shown("brawler", { jammed: true }),
        ...(back ? { 3: back } : {}),
      },
      hand: ["turncoat"],
      hull: 5,
    });
    claims(turncoat(null, "brass"));
    // It would fire at the one behind it, whoever that is.
    expect(
      hadIt(only(turn({ ...turncoat(mech("loader"), "brass"), hull: 5 })))
    ).toBeNull();
    refuses({ ...turncoat(null, "quiet"), missing: 1 });
  });

  it("a battle from before factions, or one not on your turn", () => {
    const s = turn({ mine: { 0: mech("brawler") } });
    expect(knownAt(s)).not.toBeNull();
    expect(knownAt({ ...s, active: "enemy" })).toBeNull();
    s.sides.enemy.faction = null;
    expect(knownAt(s)).toBeNull();
  });
});

describe("what it looks at", () => {
  it("never reads what is hidden: any card there gives the same answer", () => {
    const at = (unit: Parameters<typeof mech>[0], hull: number) => {
      const s = turn({
        mine: { 0: mech("brawler", { uid: 1 }), 1: mech("mortar", { uid: 2 }) },
        theirs: {
          0: shown("militia", { uid: 3 }),
          4: mech(unit, { uid: 4, hull }),
        },
        hull: 3,
      });
      const known = knownAt(s);
      return JSON.stringify([
        known,
        hadIt(only(s)),
        known && legalActions(known.battle),
      ]);
    };
    expect(at("bulwark", 1)).toBe(at("loader", 3));
    expect(at("bulwark", 5)).toBe(at("mortar", 2));
  });

  it("stops at its limits and says nothing", () => {
    const s = turn({ mine: { 0: mech("brawler") } });
    const run = (turnLimit: number) => {
      const search = findHadIt(only(s), 20, {
        turn: turnLimit,
        battle: turnLimit,
      });
      for (;;) {
        const step = search.next();
        if (step.done) return step.value;
      }
    };
    expect(run(0)).toBeNull();
    expect(run(50)).not.toBeNull();
  });

  it("leaves the battle it looks at alone", () => {
    const s = turn({
      mine: { 0: mech("brawler") },
      theirs: { 0: shown("militia") },
      hand: ["barrage"],
    });
    const was = JSON.stringify(s);
    hadIt(only(s));
    expect(JSON.stringify(s)).toBe(was);
    expect(apply(s, { type: "end" }).state).not.toBe(s);
  });
});
