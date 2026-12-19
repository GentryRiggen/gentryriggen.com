import type { BattleRecord } from "../record";
import { checkRecord, replayTally } from "../replay";
import {
  buildsOf,
  filterRecords,
  MAX_REPLAY_CHARS,
  rankName,
  rate,
  summarizeBattles,
} from "../summary";
import { playedRecord } from "./fixtures";

const a = playedRecord({ seed: 3, you: "brass", commander: "rook" });
const b = playedRecord({
  seed: 4,
  you: "quiet",
  commander: "okoro",
  context: { mode: "ranked", rank: 3, owner: true, build: "0.81.1" },
});
const lost: BattleRecord = { ...a, winner: "foe", givenUp: true, ok: false };

describe("what real battles say", () => {
  it("counts games and your wins by pairing, commander and rank", () => {
    const s = summarizeBattles([a, b, lost]);
    expect(s.games).toBe(3);
    expect(s.wins).toBe([a, b].filter((r) => r.winner === "you").length);
    expect(s.givenUp).toBe(1);
    expect(s.owner).toBe(1);
    expect(s.ok).toBe(2);
    expect(s.replayed).toBe(2);
    expect(s.byPairing.find((r) => r.key === `brass v ${a.foe}`)?.games).toBe(
      2
    );
    expect(s.byCommander.map((r) => r.key).sort()).toEqual(["okoro", "rook"]);
    // Only ranked and duels have a rank.
    expect(s.byRank).toEqual([
      { key: "Sergeant", games: 1, wins: b.winner === "you" ? 1 : 0 },
    ]);
  });

  it("counts each card in your deck once a battle, plays and kills by replay", () => {
    const s = summarizeBattles([a, b]);
    const brawler = s.cards.find((c) => c.card === "brawler");
    const inDecks = [a, b].filter((r) => r.youDeck.includes("brawler"));
    expect(brawler?.decks).toBe(inDecks.length);
    const plays = [a, b].reduce(
      (sum, r) => sum + (replayTally(r).tally.cards.brawler?.p ?? 0),
      0
    );
    expect(brawler?.plays).toBe(plays);
    // Without replaying, no plays or kills.
    // A record too long to be real, or past the budget, isn't replayed.
    const spam = { ...a, actions: "E".repeat(MAX_REPLAY_CHARS + 1) };
    expect(summarizeBattles([spam]).replayed).toBe(0);
    expect(
      summarizeBattles([a, b], { budget: a.actions.length }).replayed
    ).toBe(1);
    const quick = summarizeBattles([a, b], { isReplayed: false });
    expect(quick.replayed).toBe(0);
    expect(quick.cards.every((c) => c.plays === 0 && c.kills === 0)).toBe(true);
  });

  it("filters by build and by whose browser", () => {
    expect(filterRecords([a, b], { build: "all", who: "owner" })).toEqual([b]);
    expect(filterRecords([a, b], { build: "all", who: "others" })).toEqual([a]);
    expect(filterRecords([a, b], { build: "0.81.1", who: "all" })).toEqual([b]);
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
