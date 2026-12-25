import { NO_LOG } from "../../battle/battleLog";
import { FACTION_IDS } from "../../battle/factions";
import { aiBot, randomBot } from "../../battle/testing/bots";
import type { Action, FactionId } from "../../battle/types";
import { leaderOf } from "../../commander/commanders";
import { LIEUTENANTS } from "../../ranked/ranks";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { drillMatch } from "../../drills/drills";
import { duelMatch } from "../../duel/match";
import { TEST_DECK } from "../../duel/testing";
import { type Match, startMatch } from "../../match";
import { retryTurn, turnToRetry, withBattle } from "../../retry";
import { emptySave, parseMatch } from "../../save";
import { decodeActions, encodeActions } from "../codec";
import {
  type BattleRecord,
  buildRecord,
  parseRecord,
  type RecordContext,
} from "../record";
import { DRAFT_RANKS, draftMatch } from "../../draft/run";
import { contextOf, recordOf } from "../report";
import { replay, replaysTo, replayTally, sameBattle } from "../replay";

const BASE = { build: "0.81.0", day: "2026-12-19", owner: false };

import { commanderOf, playOn } from "./fixtures";

const context = (
  mode: RecordContext["mode"],
  commander: RecordContext["commander"]
): RecordContext => ({
  ...BASE,
  mode,
  rank: -1,
  commander,
});

/** Through JSON, as Firestore and a download would carry it. */
const stored = (record: BattleRecord) =>
  parseRecord(JSON.parse(JSON.stringify(record)));

function expectReplays(match: Match, ctx: RecordContext): BattleRecord {
  const record = buildRecord(match, ctx, replaysTo);
  expect(record).not.toBeNull();
  expect(record!.ok).toBe(true);
  const back = stored(record!);
  expect(back).toEqual(record);
  const result = replay(back!);
  expect(result.error).toBeNull();
  expect(result.state).toEqual(match.battle);
  return record!;
}

describe("a recorded battle plays again to the same end", () => {
  it("ranked: your starter against a commander, AI both sides", () => {
    const start = startMatch(
      11,
      "rook",
      "brass",
      STARTER_BY_FACTION.brass.cards,
      "brass",
      "ranked",
      {
        noise: 0.5,
        isSharp: false,
        walkerHull: 14,
        clearance: 2,
      }
    );
    const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
    expect(done.battle.winner).not.toBeNull();
    const record = expectReplays(done, context("ranked", "rook"));
    expect(record.foeHull).toBe(14);
    expect(record.steady).toBe(true);
    expect(record.givenUp).toBe(false);
    expect(record.winner).toBe(done.battle.winner === "player" ? "you" : "foe");
  });

  it("a duel against a shared deck", () => {
    const foe = { ...TEST_DECK, id: "abc" };
    const start = duelMatch(
      5,
      "quiet",
      STARTER_BY_FACTION.quiet.cards,
      "quiet",
      foe
    );
    const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
    expectReplays(done, context("duel", "duel"));
  });

  it.each([0, 2, 4])(
    "training lesson %i, dealt in order, no Overdrive",
    (index) => {
      const start = drillMatch(77 + index, index, "overwatch");
      const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
      const record = expectReplays(done, context("training", start.commander));
      expect(record.ordered).toBe(true);
      expect(record.steady).toBe(false);
      expect(record.noOverdrive).toBe(true);
      expect(record.evenStart).toBe(true);
    }
  );

  it("the switched lesson records the faction you flew", () => {
    const start = drillMatch(3, 0, "brass", { stage: "switch" });
    const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
    const record = expectReplays(done, context("training", start.commander));
    expect(record.you).toBe(done.battle.sides.player.faction);
  });

  it("a battle given up half way: the foe's, and it replays to where it stopped", () => {
    const start = startMatch(
      21,
      "vane",
      "rattlers",
      STARTER_BY_FACTION.rattlers.cards,
      "rattlers"
    );
    const done = playOn(
      start,
      { player: aiBot, enemy: commanderOf(start) },
      {
        stopAt: (s) => s.round >= 4,
      }
    );
    expect(done.battle.winner).toBeNull();
    const record = expectReplays(done, context("practice", "vane"));
    expect(record.winner).toBe("foe");
    expect(record.givenUp).toBe(true);
  });

  it("survives a reload half way (the moves are kept in the save)", () => {
    const start = startMatch(
      8,
      "pell",
      "overwatch",
      STARTER_BY_FACTION.overwatch.cards,
      "overwatch"
    );
    const half = playOn(
      start,
      { player: aiBot, enemy: commanderOf(start) },
      {
        stopAt: (s) => s.round >= 3,
      }
    );
    const reloaded = parseMatch(JSON.parse(JSON.stringify(half)));
    expect(reloaded?.log?.acts).toBe(half.log?.acts);
    expect(sameBattle(reloaded!.battle, half.battle)).toBe(true);
    const done = playOn(reloaded!, {
      player: aiBot,
      enemy: commanderOf(start),
    });
    const record = buildRecord(done, context("practice", "pell"), replaysTo);
    expect(record?.ok).toBe(true);
  });

  it("Try that turn again cuts the moves back to that turn", () => {
    // Find a seed where the player loses, then go back and play it out.
    let tried = 0;
    for (let seed = 1; seed < 40 && tried < 2; seed += 1) {
      const start = withBattle(
        startMatch(
          seed,
          "kessra",
          "brass",
          STARTER_BY_FACTION.brass.cards,
          "brass"
        ),
        startMatch(
          seed,
          "kessra",
          "brass",
          STARTER_BY_FACTION.brass.cards,
          "brass"
        ).battle
      );
      const lost = playOn(start, {
        player: randomBot(seed),
        enemy: commanderOf(start),
      });
      if (lost.battle.winner !== "enemy" || !turnToRetry(lost)) continue;
      const again = retryTurn(lost)!;
      // The cut moves rebuild the battle it went back to.
      const cut = buildRecord(
        { ...again, battle: again.battle },
        context("practice", "kessra"),
        replaysTo
      );
      expect(cut?.ok).toBe(true);
      const done = playOn(again, { player: aiBot, enemy: commanderOf(start) });
      expectReplays(done, context("practice", "kessra"));
      tried += 1;
    }
    expect(tried).toBeGreaterThan(0);
  });

  it("a battle begun before 0.81.0 (no moves kept) is not recorded", () => {
    const start = startMatch(
      2,
      "brix",
      "brass",
      STARTER_BY_FACTION.brass.cards,
      "brass"
    );
    const done = playOn(
      { ...start, log: { ...NO_LOG, acts: undefined } },
      {
        player: aiBot,
        enemy: commanderOf(start),
      }
    );
    expect(done.log?.acts).toBeUndefined();
    expect(
      buildRecord(done, context("practice", "brix"), replaysTo)
    ).toBeNull();
  });

  it("a record with a move changed does not replay (ok is false)", () => {
    const start = startMatch(
      4,
      "harrow",
      "quiet",
      STARTER_BY_FACTION.quiet.cards,
      "quiet"
    );
    const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
    const acts = done.log!.acts!;
    // Drop your first End turn: everything after it is out of step.
    const broken = {
      ...done,
      log: { ...done.log!, acts: acts.replace("E", "") },
    };
    const record = buildRecord(
      broken,
      context("practice", "harrow"),
      replaysTo
    );
    expect(record?.ok).toBe(false);
    expect(
      replay(record!).error === null &&
        sameBattle(replay(record!).state, done.battle)
    ).toBe(false);
  });
});

describe("fuzz: every faction against every faction, random and AI bots", () => {
  const pairs: [FactionId, FactionId][] = FACTION_IDS.flatMap((a) =>
    FACTION_IDS.map((b) => [a, b] as [FactionId, FactionId])
  );

  it.each(pairs)("%s against %s", (you, foe) => {
    for (const seed of [1, 99]) {
      const commander = seed === 1 ? LIEUTENANTS[foe] : leaderOf(foe).id;
      const start = startMatch(
        seed * 1013 + you.length * 7 + foe.length,
        commander,
        you,
        STARTER_BY_FACTION[you].cards,
        you
      );
      const bots = {
        player: seed === 1 ? randomBot(seed) : aiBot,
        enemy: seed === 1 ? aiBot : randomBot(seed),
      };
      const done = playOn(start, bots);
      const record = expectReplays(done, context("practice", commander));
      // Every move survives the codec.
      expect(encodeActions(decodeActions(record.actions)!)).toBe(
        record.actions
      );
    }
  });
});

describe("the record's context from the save", () => {
  it("ranked: your ladder's rank and the commander", () => {
    const save = emptySave();
    const match = startMatch(
      1,
      "okoro",
      "brass",
      STARTER_BY_FACTION.brass.cards,
      "brass",
      "ranked",
      {
        noise: 0,
        isSharp: false,
        walkerHull: 16,
        clearance: 1,
      }
    );
    save.career.ladders.brass = { ...save.career.ladders.brass, rank: 3 };
    expect(contextOf(save, match, null, BASE)).toMatchObject({
      mode: "ranked",
      rank: 3,
      commander: "okoro",
    });
  });

  it("a duel: the deck owner's rank, and house decks named so", () => {
    const save = emptySave();
    const match = duelMatch(
      1,
      "brass",
      STARTER_BY_FACTION.brass.cards,
      "brass",
      { ...TEST_DECK, id: null }
    );
    expect(
      contextOf(save, match, { ...TEST_DECK, id: null }, BASE)
    ).toMatchObject({
      mode: "duel",
      rank: TEST_DECK.rank,
      commander: "house",
    });
  });

  it("the Scrapyard: the rank that fight's opponent plays at", () => {
    const picks = [...STARTER_BY_FACTION.quiet.cards];
    const run = { seed: 9, faction: "quiet" as const, picks, losses: 1 };
    const at = (wins: number) => {
      const save = emptySave();
      save.draft = { ...save.draft, run: { ...run, wins } };
      save.match = draftMatch({ ...run, wins });
      return save;
    };
    DRAFT_RANKS.forEach((rank, wins) => {
      const save = at(wins);
      expect(contextOf(save, save.match!, null, BASE)).toMatchObject({
        mode: "draft",
        rank,
        commander: save.match!.commander,
      });
    });
    // Played out, it records, plays again to its end and can be stored.
    const save = at(4);
    save.match = playOn(save.match!, {
      player: aiBot,
      enemy: commanderOf(save.match!),
    });
    const record = recordOf(save, null, BASE);
    expect(record).toMatchObject({
      mode: "draft",
      rank: DRAFT_RANKS[4],
      ok: true,
    });
    expect(record?.youDeck).toEqual(picks);
    expect(parseRecord(record)).toEqual(record);
    // No run to say the rank (a damaged save): no record.
    save.draft = { ...save.draft, run: null };
    expect(recordOf(save, null, BASE)).toBeNull();
  });

  it("recordOf: nothing without a battle in progress", () => {
    expect(recordOf(emptySave(), null, BASE)).toBeNull();
  });
});

describe("fields that must agree", () => {
  const start = startMatch(
    6,
    "brix",
    "brass",
    STARTER_BY_FACTION.brass.cards,
    "brass"
  );
  const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
  const record = buildRecord(done, context("practice", "brix"), replaysTo)!;

  it("a real record agrees with itself", () => {
    expect(stored(record)).toEqual(record);
  });

  it.each([
    ["a give-up you won", { givenUp: true, winner: "you" }],
    ["a duel against a commander", { mode: "duel" }],
    ["a shared deck outside a duel", { commander: "duel" }],
    ["a house deck in ranked", { commander: "house", mode: "ranked" }],
    ["no trait outside training", { foe: "none" }],
    ["a Scrapyard fight at no rank", { mode: "draft", rank: -1 }],
  ])("refuses %s", (_, patch) => {
    expect(stored({ ...record, ...patch } as BattleRecord)).toBeNull();
  });

  it("allows a trait-less foe in training, and a duel's own foes", () => {
    expect(stored({ ...record, mode: "training", foe: "none" })).not.toBeNull();
    for (const commander of ["duel", "house"] as const) {
      expect(stored({ ...record, mode: "duel", commander })).not.toBeNull();
    }
  });
});

describe("tallies from a replay", () => {
  it("count your cards' plays as service records do", () => {
    const start = startMatch(
      31,
      "rattle",
      "rattlers",
      STARTER_BY_FACTION.rattlers.cards,
      "rattlers"
    );
    const done = playOn(start, { player: aiBot, enemy: commanderOf(start) });
    const record = buildRecord(done, context("practice", "rattle"), replaysTo)!;
    const { tally, replayed } = replayTally(record);
    expect(replayed.error).toBeNull();
    expect(tally).toEqual(done.log!.tally);
  });
});

describe("the action list", () => {
  it("an action played is written, whatever the side", () => {
    const actions: Action[] = [
      { type: "deploy", card: 35, slot: 5 },
      { type: "attack", from: 0, target: { kind: "walker" } },
      { type: "attack", from: 2, target: { kind: "mech", slot: 4 } },
      { type: "gun", slot: 3 },
      { type: "move", from: 1, to: 2 },
      { type: "order", card: 1, target: { kind: "lane", lane: 2 } },
      { type: "order", card: 12, target: { kind: "all" } },
      { type: "order", card: 40, target: { kind: "mech", slot: 0 } },
      { type: "order", card: 41, target: { kind: "walker" } },
      { type: "overdrive" },
      { type: "overdrive", lane: 1 },
      { type: "end" },
    ];
    const text = encodeActions(actions)!;
    expect(text).toBe("D0z5A0wA24G3M12O01cO0c*O140O15wV-V1E");
    expect(decodeActions(text)).toEqual(actions);
  });
});
