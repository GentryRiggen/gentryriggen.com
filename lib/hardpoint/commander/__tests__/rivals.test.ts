import { CARD_IDS } from "../../battle/cards";
import { apply } from "../../battle/engine";
import { battle, mech } from "../../battle/testing/fixtures";
import type { BattleEvent, CardId } from "../../battle/types";
import { OPPONENTS } from "../commanders";
import { RIVAL_VOICES } from "../rivalLines";
import {
  BIG_CHAIN,
  type Rival,
  fillLine,
  finalBlow,
  grudgeCard,
  remember,
  rivalLine,
  showsCard,
} from "../rivals";

const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

/** As in ./chatter.test.ts. */
const NUDGE =
  /\b(lane|slot|row)\s*\d|\byou should\b|\btry (to|attacking|hitting)\b|\b(attack|aim at|hit|target) (the|my|lane)\b|\bend (your )?turn\b|\bdeploy\b/i;

const beaten: Rival = {
  lastWinner: "player",
  streak: 1,
  blow: "militia",
  rounds: 7,
};

describe("rival lines", () => {
  it.each(OPPONENTS.map((c) => [c.id]))(
    "%s: every line fits with any card and number in, and never nudges",
    (id) => {
      const voice = RIVAL_VOICES[id];
      const all = Object.values(voice).flat();
      expect(new Set(all).size).toBe(all.length);
      const bad = all.flatMap((line) =>
        CARD_IDS.flatMap((card) =>
          [3, 7, 11, 12, 100].map((n) =>
            fillLine(line, { card, rounds: n, streak: n })
          )
        ).filter(
          (said) =>
            words(said) < 4 ||
            words(said) > 12 ||
            said.length > 60 ||
            /[{}]/.test(said) ||
            NUDGE.test(said)
        )
      );
      expect([...new Set(bad)]).toEqual([]);
      for (const topic of ["lostByCard", "wonByCard", "again"] as const) {
        expect(voice[topic].every((l) => /\{(a )?card\}/.test(l))).toBe(true);
      }
      // A one-round battle still has something to say.
      for (const topic of ["won", "lost", "gaveUp"] as const) {
        expect(voice[topic].some((l) => !l.includes("{rounds}"))).toBe(true);
      }
    }
  );

  it("fills in cards with the right article and capitals", () => {
    const line = "{a card}. You finished me with {a card}.";
    expect(fillLine(line, { card: "militia" })).toBe(
      "A Militia. You finished me with a Militia."
    );
    expect(fillLine(line, { card: "artillery" })).toBe(
      "An Artillery. You finished me with an Artillery."
    );
    expect(
      fillLine("{streak} in a row. {rounds}.", { streak: 3, rounds: 14 })
    ).toBe("Three in a row. 14.");
  });

  it("always brings up a changed winner and a new streak of three", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      expect(rivalLine("vane", beaten, seed)).not.toBeNull();
      expect(
        rivalLine("vane", { ...beaten, lastWinner: "enemy" }, seed)
      ).not.toBeNull();
      const third = rivalLine("vane", { ...beaten, streak: 3 }, seed);
      expect(
        RIVAL_VOICES.vane.lostStreak.map((l) => fillLine(l, { streak: 3 }))
      ).toContain(third);
    }
  });

  it("otherwise often, not always, and says the same on a reload", () => {
    const said = Array.from({ length: 200 }, (_, seed) =>
      rivalLine("pell", { ...beaten, streak: 2 }, seed)
    );
    const mentions = said.filter(Boolean).length;
    expect(mentions).toBeGreaterThan(90);
    expect(mentions).toBeLessThan(170);
    expect(rivalLine("pell", { ...beaten, streak: 2 }, 7)).toBe(said[7]);
    expect(rivalLine("pell", undefined, 7)).toBeNull();
  });

  it("keeps your longest chain, win or lose, and sometimes brings it up", () => {
    const fight = { isWin: true, blow: null, rounds: 5 };
    let rivals = remember({}, "vane", fight);
    expect(rivals.vane).not.toHaveProperty("bestChain");
    rivals = remember(rivals, "vane", { ...fight, chain: 5 });
    rivals = remember(rivals, "vane", { ...fight, isWin: false, chain: 3 });
    rivals = remember(rivals, "vane", { ...fight, isWin: false });
    expect(rivals.vane).toMatchObject({ bestChain: 5, streak: 2 });
    const said = (bestChain: number) =>
      Array.from({ length: 200 }, (_, seed) =>
        rivalLine("vane", { ...beaten, streak: 2, bestChain }, seed)
      ).filter((line) => line && RIVAL_VOICES.vane.bigChain.includes(line))
        .length;
    expect(said(5)).toBeGreaterThan(15);
    expect(said(5)).toBeLessThan(90);
    expect(said(BIG_CHAIN - 1)).toBe(0);
  });

  it("gloats over a give-up, and never says one rounds", () => {
    const quit: Rival = {
      lastWinner: "enemy",
      streak: 1,
      blow: "gaveUp",
      rounds: 1,
    };
    for (let seed = 0; seed < 40; seed += 1) {
      expect(RIVAL_VOICES.wren.gaveUp).toContain(rivalLine("wren", quit, seed));
      expect(rivalLine("wren", { ...quit, blow: null }, seed)).not.toMatch(
        /one rounds/i
      );
    }
  });
});

describe("the final blow", () => {
  it("names the mech that landed it, for either side", () => {
    const state = battle({ 1: mech("militia") });
    state.sides.enemy.walker = 1;
    const shot = {
      type: "attack",
      from: 1,
      target: { kind: "walker" },
    } as const;
    expect(finalBlow(state, apply(state, shot).events)).toBe("militia");
    const theirs = battle({}, { 2: mech("stalker") }, "enemy");
    theirs.sides.player.walker = 2;
    expect(finalBlow(theirs, apply(theirs, { ...shot, from: 2 }).events)).toBe(
      "stalker"
    );
    // Not over yet.
    state.sides.enemy.walker = 20;
    expect(finalBlow(state, apply(state, shot).events)).toBeNull();
  });

  it("knows an Overdrive (0.30.0)", () => {
    const state = battle({}, {}, "player", {
      player: "brass",
      enemy: "rattlers",
    });
    state.sides.player.walker = 5;
    state.sides.enemy.walker = 1;
    const { events } = apply(state, { type: "overdrive", lane: 1 });
    expect(finalBlow(state, events)).toBe("overdrive");
  });
});

describe("remembering", () => {
  it("counts a streak until the other side wins", () => {
    const win = { isWin: true, blow: "scout" as CardId, rounds: 6 };
    let rivals = remember({}, "brix", win);
    rivals = remember(rivals, "brix", win);
    expect(rivals.brix).toEqual({
      lastWinner: "player",
      streak: 2,
      blow: "scout",
      rounds: 6,
    });
    rivals = remember(rivals, "brix", {
      isWin: false,
      blow: "gaveUp",
      rounds: 2,
    });
    expect(rivals.brix).toMatchObject({ lastWinner: "enemy", streak: 1 });
    expect(rivals.okoro).toBeUndefined();
  });

  it("holds a grudge only against a card of yours that won", () => {
    expect(grudgeCard(beaten)).toBe("militia");
    expect(grudgeCard({ ...beaten, lastWinner: "enemy" })).toBeNull();
    expect(grudgeCard({ ...beaten, blow: "emptyDeck" })).toBeNull();
    expect(grudgeCard(undefined)).toBeNull();
  });

  it("notices that card only once it is face-up, and yours", () => {
    const down: BattleEvent = {
      type: "deploy",
      side: "player",
      slot: 1,
      uid: 4,
    };
    const up = (side: "player" | "enemy"): BattleEvent => ({
      type: "reveal",
      side,
      slot: 1,
      unit: "militia",
    });
    expect(showsCard([down], "militia")).toBe(false);
    expect(showsCard([up("enemy")], "militia")).toBe(false);
    expect(showsCard([down, up("player")], "militia")).toBe(true);
    expect(showsCard([up("player")], "scout")).toBe(false);
  });
});
