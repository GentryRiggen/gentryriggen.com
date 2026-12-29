import { NO_LOG } from "../battle/battleLog";
import type { Contract } from "../contracts/catalog";
import { NO_CONTRACTS } from "../contracts/state";
import { STARTER_BY_FACTION } from "../deck/presets";
import { duelMatch, finishDuel } from "../duel/match";
import { NO_DUELS } from "../duel/record";
import { TEST_DECK } from "../duel/testing";
import { type MatchMode, startMatch } from "../match";
import { finishMatch } from "../ranked/finish";
import { RANK, rankedAt } from "../ranked/ranks";
import { NO_REWARDS, mergeRewards } from "../rewards";
import type { SaveData } from "../save";
import type { BattleTally } from "../service/tally";
import { veteranSave } from "../testing/saves";

const TALLY: BattleTally = {
  cards: { lancer: { p: 2, k: 3 }, scan: { p: 1, k: 0 } },
  kills: 3,
  walker: 9,
};

const daily = (patch: Partial<Contract>): Contract => ({
  id: "d1.0.0",
  kind: "daily",
  template: "kills",
  faction: null,
  poster: "rattlers",
  target: 10,
  scrap: 20,
  progress: 0,
  ...patch,
});

/** A Rattlers Private mid-battle, with contracts held and some service. */
function inBattle(
  mode: MatchMode = "ranked",
  rank: number = RANK.private
): SaveData {
  const save = veteranSave();
  const match = startMatch(
    5,
    "brix",
    "rattlers",
    STARTER_BY_FACTION.rattlers.cards,
    "rattlers",
    mode
  );
  return {
    ...save,
    career: {
      ...save.career,
      ladders: { ...save.career.ladders, rattlers: rankedAt(rank) },
    },
    service: { lancer: { p: 5, k: 1 } },
    contracts: {
      ...NO_CONTRACTS,
      daily: [
        daily({ progress: 8 }),
        daily({ id: "d1.1.0", template: "win", target: 2 }),
        daily({ id: "d1.2.0", template: "duel", target: 1 }),
      ],
      lastDay: 1,
    },
    match: { ...match, log: { ...NO_LOG, tally: TALLY } },
  };
}

describe("what a ranked battle pays beyond its Scrap (0.80.0)", () => {
  it("adds to service, moves contracts and pays the finished ones", () => {
    const before = inBattle();
    const { save, rewards, scrap } = finishMatch(before, true);
    expect(save.service).toEqual({
      lancer: { p: 7, k: 4 },
      scan: { p: 1, k: 0 },
    });
    expect(rewards.chevrons).toEqual([{ card: "lancer", tier: 1 }]);
    expect(rewards.contracts.map((t) => [t.id, t.progress, t.done])).toEqual([
      ["d1.0.0", 10, true],
      ["d1.1.0", 1, false],
    ]);
    expect(rewards.contractScrap).toBe(20);
    // The battle's own Scrap, then the contract's on top.
    expect(save.scrap).toBe(
      before.scrap + (scrap?.base ?? 0) + (scrap?.bonus ?? 0) + 20
    );
    expect(save.contracts.daily.map((c) => c.id)).toEqual(["d1.1.0", "d1.2.0"]);
    expect(save.contracts.done).toBe(1);
  });

  it("given up: service counts, contracts don't", () => {
    const { save, rewards } = finishMatch(inBattle(), false, {
      isGivenUp: true,
    });
    expect(save.service.lancer).toEqual({ p: 7, k: 4 });
    expect(rewards.contracts).toEqual([]);
    expect(rewards.contractScrap).toBe(0);
    expect(save.contracts).toEqual(inBattle().contracts);
  });

  it("practice counts for neither", () => {
    const before = inBattle("practice");
    const { save, rewards } = finishMatch(before, true);
    expect(rewards).toEqual(NO_REWARDS);
    expect(save.service).toEqual(before.service);
    expect(save.contracts).toEqual(before.contracts);
  });

  it("contracts not yet open: service only", () => {
    const before = inBattle("ranked", RANK.recruit);
    const { save, rewards } = finishMatch(before, true);
    expect(rewards.contracts).toEqual([]);
    expect(save.contracts).toEqual(before.contracts);
    expect(save.service.scan).toEqual({ p: 1, k: 0 });
  });
});

describe("what a duel pays beyond its Scrap", () => {
  function inDuel(): { save: SaveData; duels: typeof NO_DUELS } {
    const save = inBattle();
    const foe = { ...TEST_DECK, id: "a".repeat(64) };
    const match = duelMatch(
      9,
      "rattlers",
      STARTER_BY_FACTION.rattlers.cards,
      "rattlers",
      foe
    );
    return {
      save: { ...save, match: { ...match, log: { ...NO_LOG, tally: TALLY } } },
      duels: { ...NO_DUELS, foe: { seed: match.battle.seed, foe } },
    };
  }

  it("counts service once, and a duel win on duel contracts", () => {
    const { save, duels } = inDuel();
    const done = finishDuel(save, duels, true, 5 * 86_400_000)!;
    expect(done.save.service.lancer).toEqual({ p: 7, k: 4 });
    expect(done.rewards.contracts.map((t) => t.id)).toEqual([
      "d1.0.0",
      "d1.1.0",
      "d1.2.0",
    ]);
    expect(done.rewards.contractScrap).toBe(40);
    expect(done.save.scrap).toBe(save.scrap + done.scrap + 40);
  });

  it("given up: no contracts", () => {
    const { save, duels } = inDuel();
    const done = finishDuel(save, duels, false, 0, { isGivenUp: true })!;
    expect(done.rewards.contracts).toEqual([]);
    expect(done.save.service.lancer).toEqual({ p: 7, k: 4 });
  });
});

describe("two battles' rewards as one", () => {
  it("joins a contract's ticks and keeps a card's last tier", () => {
    const tick = (id: string, before: number, progress: number) => ({
      id,
      title: id,
      before,
      progress,
      target: 10,
      done: progress >= 10,
      scrap: 20,
    });
    const merged = mergeRewards(
      {
        contracts: [tick("a", 2, 5)],
        chevrons: [{ card: "lancer", tier: 1 }],
        contractScrap: 0,
        medals: [],
      },
      {
        contracts: [tick("a", 5, 10), tick("b", 0, 1)],
        chevrons: [
          { card: "lancer", tier: 2 },
          { card: "scan", tier: 1 },
        ],
        contractScrap: 20,
        medals: [],
      }
    );
    expect(merged).toEqual({
      contracts: [tick("a", 2, 10), tick("b", 0, 1)],
      chevrons: [
        { card: "lancer", tier: 2 },
        { card: "scan", tier: 1 },
      ],
      contractScrap: 20,
      medals: [],
    });
  });
});
