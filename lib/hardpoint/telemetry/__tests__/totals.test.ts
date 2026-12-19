import type { BattleRecord } from "../record";
import { replayTally, verifyRecord } from "../replay";
import { summarizeBattles, verifyBattles } from "../summary";
import {
  emptyTotals,
  mergeTotals,
  parseTotals,
  SECOND_KEYS,
  sumTotals,
  summaryOf,
  totalsOf,
} from "../totals";
import { givenUpRecord, playedRecord } from "./fixtures";

const a = playedRecord({ seed: 3, you: "brass", commander: "rook" });
const b = playedRecord({ seed: 4, you: "quiet", commander: "okoro" });
const c = playedRecord({ seed: 7, you: "rattlers", commander: "brix" });
const given = givenUpRecord();
const all = [a, b, c, given];

describe("battle totals", () => {
  it("add up: the totals of two halves are the totals of the whole", () => {
    const whole = totalsOf(verifyBattles(all));
    const halves = mergeTotals(
      totalsOf(verifyBattles([a, b])),
      totalsOf(verifyBattles([c, given]))
    );
    expect(halves).toEqual(whole);
    expect(sumTotals([])).toEqual(emptyTotals());
    expect(summaryOf(halves)).toEqual(summarizeBattles(verifyBattles(all)));
  });

  it("count a card's played battles and their wins from the replay", () => {
    const t = totalsOf(verifyBattles(all));
    for (const card of ["brawler", "picket"] as const) {
      const played = all.filter(
        (r) => (replayTally(r).tally.cards[card]?.p ?? 0) > 0
      );
      expect(t.cards[card]?.played ?? 0).toBe(played.length);
      expect(t.cards[card]?.playedWins ?? 0).toBe(
        played.filter((r) => verifyRecord(r).end?.winner === "you").length
      );
    }
  });

  it("count Overdrives and the going-second bonus from the replay", () => {
    const t = totalsOf(verifyBattles(all));
    const ends = all.map((r) => verifyRecord(r).end);
    expect(t.youOverdrive.games).toBe(
      ends.filter((e) => e?.youOverdrive).length
    );
    expect(t.foeOverdrive.games).toBe(
      ends.filter((e) => e?.foeOverdrive).length
    );
    const even = all.filter((r) => r.evenStart).length;
    expect(t.bySecond[SECOND_KEYS.even]?.games ?? 0).toBe(even);
    expect(t.bySecond[SECOND_KEYS.bonus]?.games ?? 0).toBe(all.length - even);
  });

  it("leave a forged end out of everything but the failed count", () => {
    const forged: BattleRecord = {
      ...a,
      winner: a.winner === "you" ? "foe" : "you",
    };
    const t = totalsOf(verifyBattles([forged]));
    expect(t).toEqual({ ...emptyTotals(), games: 1, failed: 1, claimedOk: 1 });
  });
});

describe("parseTotals", () => {
  const t = totalsOf(verifyBattles(all));

  it("reads back what was stored", () => {
    expect(parseTotals(JSON.parse(JSON.stringify(t)))).toEqual(t);
  });

  it("refuses anything off", () => {
    const stored = () => JSON.parse(JSON.stringify(t));
    const cases: ((v: ReturnType<typeof stored>) => void)[] = [
      (v) => (v.games = -1),
      (v) => (v.wins = 1.5),
      (v) => (v.rounds = "9"),
      (v) => delete v.verified,
      (v) => (v.youOverdrive = { games: 1, wins: 2 }),
      (v) => (v.byMode = { "<b>x</b>": { games: 1, wins: 0 } }),
      (v) => (v.byMode = []),
      (v) => (v.cards = { brawler: { decks: 1 } }),
    ];
    for (const change of cases) {
      const v = stored();
      change(v);
      expect(parseTotals(v)).toBeNull();
    }
    expect(parseTotals(null)).toBeNull();
    expect(parseTotals([])).toBeNull();
  });

  it("drops a card no longer in the game, and keeps a __proto__ key a key", () => {
    const v = JSON.parse(JSON.stringify(t));
    v.cards.gone = v.cards.brawler;
    const parsed = parseTotals(v);
    expect(parsed?.cards).not.toHaveProperty("gone");
    const proto = JSON.parse(
      '{"__proto__": {"games": 1, "wins": 0}}'
    ) as Record<string, unknown>;
    const odd = parseTotals({
      ...JSON.parse(JSON.stringify(t)),
      byMode: proto,
    });
    expect(odd).toBeNull();
  });
});
