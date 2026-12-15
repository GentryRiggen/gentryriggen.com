import { UNITS, isOrder } from "../../battle/cards";
import { apply } from "../../battle/engine";
import { battle, card } from "../../battle/testing/fixtures";
import { aiBot } from "../../battle/testing/bots";
import type { BattleState, UnitId } from "../../battle/types";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { commanderMove, startMatch } from "../../match";
import { LIEUTENANTS, RANK, sharpnessAt } from "../../ranked/ranks";
import { FACTION_IDS } from "../../battle/factions";
import { OPPONENTS, commanderById, leaderOf } from "../commanders";
import {
  GESTURE_LIGHT,
  type Moment,
  POKER_FACES,
  type Secret,
  type Tell,
  leakRate,
  momentOf,
  tellFor,
} from "../tells";

/** The enemy about to put `unit` down, in battle `seed`. */
function holding(unit: UnitId, seed = 1): BattleState {
  const state = battle({}, {}, "enemy");
  state.seed = seed;
  state.sides.enemy.hand = [card(500, unit)];
  return state;
}

const deploy = { type: "deploy", card: 500, slot: 1 } as const;

/** Every tell (and silence) over whole battles, by what really happened. */
function watch(id: (typeof OPPONENTS)[number]["id"], battles = 25) {
  const who = { ...commanderById(id), isSharp: false };
  const seen: { moment: Moment; tell: Tell | null }[] = [];
  for (let seed = 1; seed <= battles; seed += 1) {
    let state = startMatch(
      seed * 101,
      id,
      "brass",
      STARTER_BY_FACTION.brass.cards,
      "brass"
    ).battle;
    for (let i = 0; i < 500 && !state.winner; i += 1) {
      if (state.active === "player") {
        state = apply(state, aiBot(state)).state;
        continue;
      }
      const move = commanderMove(state, who);
      const moment = momentOf(state, move);
      if (moment) seen.push({ moment, tell: tellFor(who, state, move) });
      state = apply(state, move).state;
    }
  }
  return seen;
}

describe("what a move really is", () => {
  it("tells a fake from a heavy, an unseen mech and a plain card", () => {
    const kind = (unit: UnitId) => momentOf(holding(unit), deploy);
    expect(kind("decoy")).toBe("bluff");
    expect(kind("bulwark")).toBe("bluff");
    expect(kind("mortar")).toBe("plain");
    expect(kind("brawler")).toBe("threat");
    expect(kind("artillery")).toBe("threat");
    expect(kind("stalker")).toBe("unseen");
    expect(kind("wraith")).toBe("unseen");
    // It lands face-up: nothing to give away.
    expect(kind("cathedral")).toBeNull();
    expect(momentOf(holding("decoy"), { type: "end" })).toBe("end");
  });
});

describe("poker faces", () => {
  it.each(OPPONENTS.map((c) => [c.id]))(
    "%s has a habit for each secret their deck holds, all told apart",
    (id) => {
      const face = POKER_FACES[id];
      const secrets = new Set<Secret>();
      for (const unit of commanderById(id).deck) {
        if (isOrder(unit) || UNITS[unit].landsFaceUp) continue;
        const moment = momentOf(holding(unit), deploy);
        if (moment && moment !== "plain" && moment !== "end") {
          secrets.add(moment);
        }
      }
      expect(Object.keys(face.habits).sort()).toEqual([...secrets].sort());
      const gestures = Object.values(face.habits);
      expect(new Set(gestures).size).toBe(gestures.length);
      const lights = gestures.map((g) => GESTURE_LIGHT[g]);
      expect(new Set(lights).size).toBe(lights.length);
    }
  );

  it("is never certain, and leaks most of the time only early on", () => {
    for (const c of OPPONENTS) {
      for (const noise of [0, 0.5, 1, 2, 3, 9]) {
        const rate = leakRate({ id: c.id, noise });
        expect(rate).toBeGreaterThan(0.2);
        expect(rate).toBeLessThanOrEqual(0.9);
      }
    }
    for (const faction of FACTION_IDS) {
      const at = (rank: number, id = leaderOf(faction).id) =>
        leakRate({ id, noise: sharpnessAt(rank).noise });
      const lieutenant = LIEUTENANTS[faction];
      expect(at(RANK.recruit, lieutenant)).toBeGreaterThan(0.7);
      expect(at(RANK.lieutenant, lieutenant)).toBeGreaterThan(0.5);
      expect(at(RANK.captain)).toBeLessThan(at(RANK.recruit, lieutenant));
      expect(at(RANK.warlord)).toBeLessThan(0.4);
    }
  });

  it("only leaders fake, and a fake can always be read", () => {
    for (const c of OPPONENTS) {
      const { fake, habits } = POKER_FACES[c.id];
      if (!fake) continue;
      expect(c.isLeader).toBe(true);
      expect(fake.rate).toBeLessThan(0.5);
      expect(habits[fake.shows]).toBeDefined();
      expect(fake.on).not.toBe(fake.shows);
      expect(fake.flourish).not.toBe(habits[fake.shows]);
    }
  });

  it.each([["vane"], ["rattle"], ["wren"]] as const)(
    "%s fakes a habit less than half the times it shows",
    (id) => {
      const seen = watch(id, 60);
      const shown = POKER_FACES[id].habits[POKER_FACES[id].fake!.shows];
      const tells = seen.filter((s) => s.tell?.gesture === shown);
      const fakes = tells.filter((s) => s.tell?.flourish);
      expect(fakes.length).toBeGreaterThan(0);
      expect(fakes.length / tells.length).toBeLessThan(0.5);
    }
  );

  it.each(OPPONENTS.map((c) => [c.id]))(
    "%s: a habit without a flourish always means the same thing",
    (id) => {
      const seen = watch(id);
      const honest = seen.filter((s) => s.tell && !s.tell.flourish);
      expect(honest.length).toBeGreaterThan(5);
      for (const { moment, tell } of honest) {
        expect(POKER_FACES[id].habits[moment as Secret]).toBe(tell?.gesture);
      }
      // Never certain: some secrets stay kept.
      expect(
        seen.some((s) => !s.tell && s.moment !== "plain" && s.moment !== "end")
      ).toBe(true);
    }
  );
});

describe("a tell changes nothing", () => {
  it("is the same for the same battle, and leaves the move alone", () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const state = holding("decoy", seed);
      const who = commanderById("okoro");
      const before = JSON.stringify(state);
      const move = commanderMove(state, who);
      const tell = tellFor(who, state, deploy);
      expect(tellFor(who, state, deploy)).toEqual(tell);
      expect(JSON.stringify(state)).toBe(before);
      expect(commanderMove(state, who)).toEqual(move);
    }
  });

  it("is the same whatever the slot: it can't give one away", () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const state = holding("stalker", seed);
      const who = commanderById("wren");
      expect(tellFor(who, state, { ...deploy, slot: 4 })).toEqual(
        tellFor(who, state, deploy)
      );
    }
  });
});
