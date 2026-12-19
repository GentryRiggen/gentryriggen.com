import type { BattleRecord } from "../record";
import { checkRecord, replayTally } from "../replay";
import {
  ALL_CELLS,
  buildsOf,
  filterRecords,
  MAX_REPLAY_CHARS,
  rankName,
  rate,
  REPLAY_BUDGET_CHARS,
  summarizeBattles,
  verifyBattles,
} from "../summary";
import { givenUpRecord, playedRecord } from "./fixtures";

const a = playedRecord({ seed: 3, you: "brass", commander: "rook" });
const b = playedRecord({
  seed: 4,
  you: "quiet",
  commander: "okoro",
  context: { mode: "ranked", rank: 3, owner: true, build: "0.81.1" },
});
const lost: BattleRecord = { ...a, winner: "foe", givenUp: true, ok: false };
const given = givenUpRecord();

describe("what real battles say", () => {
  it("counts only battles that replay to their end, by the replay's result", () => {
    // A forged win: the record claims you won, but its moves say otherwise.
    const forged: BattleRecord = {
      ...a,
      winner: a.winner === "you" ? "foe" : "you",
      ok: true,
    };
    const s = summarizeBattles(verifyBattles([a, b, lost, forged]));
    expect(s.games).toBe(4);
    expect(s.verified).toBe(2);
    expect(s.failed).toBe(2);
    expect(s.unverified).toBe(0);
    expect(s.claimedOk).toBe(3);
    expect(s.owner).toBe(1);
    expect(s.wins).toBe([a, b].filter((r) => r.winner === "you").length);
    // The given-up claim didn't replay, so it isn't counted.
    expect(s.givenUp).toBe(0);
    expect(s.byPairing.find((r) => r.key === `brass v ${a.foe}`)?.games).toBe(
      1
    );
    expect(s.byCommander.map((r) => r.key).sort()).toEqual(["okoro", "rook"]);
    // Only ranked and duels have a rank.
    expect(s.byRank).toEqual([
      { key: "Sergeant", games: 1, wins: b.winner === "you" ? 1 : 0 },
    ]);
  });

  it("counts a real give-up from the replay", () => {
    const s = summarizeBattles(verifyBattles([given]));
    expect(s.verified).toBe(1);
    expect(s.givenUp).toBe(1);
    expect(s.wins).toBe(0);
  });

  it("counts each card in your deck once a battle, plays and kills by replay", () => {
    const s = summarizeBattles(verifyBattles([a, b]));
    const brawler = s.cards.find((c) => c.card === "brawler");
    const inDecks = [a, b].filter((r) => r.youDeck.includes("brawler"));
    expect(brawler?.decks).toBe(inDecks.length);
    const plays = [a, b].reduce(
      (sum, r) => sum + (replayTally(r).tally.cards.brawler?.p ?? 0),
      0
    );
    expect(brawler?.plays).toBe(plays);
  });

  it("leaves out what it didn't replay, and says why", () => {
    const spam = { ...a, actions: "E".repeat(MAX_REPLAY_CHARS + 1) };
    expect(verifyBattles([spam])[0].status).toBe("tooLong");
    const cut = summarizeBattles(
      verifyBattles([a, b], { budget: a.actions.length })
    );
    expect(cut.verified).toBe(1);
    expect(cut.unverified).toBe(1);
    expect(cut.budgetCut).toBe(1);
    expect(cut.byCommander.map((r) => r.key)).toEqual(["rook"]);
    expect(REPLAY_BUDGET_CHARS).toBeLessThanOrEqual(300_000);
  });

  it("filters by build and by whose browser", () => {
    expect(
      filterRecords([a, b], { ...ALL_CELLS, build: "all", who: "owner" })
    ).toEqual([b]);
    expect(
      filterRecords([a, b], { ...ALL_CELLS, build: "all", who: "others" })
    ).toEqual([a]);
    expect(
      filterRecords([a, b], { ...ALL_CELLS, build: "0.81.1", who: "all" })
    ).toEqual([b]);
    expect(buildsOf([a, b, { ...a, build: "0.100.0" }])).toEqual([
      "0.100.0",
      "0.81.1",
      "0.81.0",
    ]);
  });

  it("names ranks and rates", () => {
    expect(rankName(0)).toBe("Recruit");
    expect(rankName(-1)).toBe("no rank");
    expect(rate(1, 3)).toBe("33%");
    expect(rate(0, 0)).toBe("–");
  });

  it("checks a record against the end it claims", () => {
    expect(checkRecord(a)).toBeNull();
    expect(checkRecord({ ...a, rounds: a.rounds + 1 })).toMatch(/round/);
    expect(checkRecord({ ...a, youLeft: a.youLeft + 1 })).toMatch(/hulls/);
    expect(checkRecord({ ...a, givenUp: true })).toMatch(/ends with/);
    expect(checkRecord({ ...a, actions: "E" })).not.toBeNull();
  });
});
