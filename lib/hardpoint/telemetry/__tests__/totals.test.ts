import { STARTER_BY_FACTION } from "../../deck/presets";
import type { BattleRecord } from "../record";
import { replayTally, verifyRecord } from "../replay";
import { summarizeBattles, verifyBattles } from "../summary";
import {
  ALL_CELLS,
  cellsOf,
  deckKind,
  emptyTotals,
  matchesCell,
  mergeTotals,
  OTHER_BUILD,
  parseCell,
  parseTotals,
  rankName,
  summarizeCells,
  sumTotals,
  totalsOf,
} from "../totals";
import { givenUpRecord, playedRecord } from "./fixtures";

const a = playedRecord({ seed: 3, you: "brass", commander: "rook" });
const b = playedRecord({ seed: 4, you: "quiet", commander: "okoro" });
const c = playedRecord({
  seed: 7,
  you: "rattlers",
  commander: "brix",
  context: { mode: "ranked", rank: 4, owner: true, build: "0.81.1" },
});
const given = givenUpRecord();
const all = [a, b, c, given];
const facts = all.map((r) => replayTally(r).facts);
const ends = all.map((r) => verifyRecord(r).end);

describe("battle totals", () => {
  it("add up: the totals of two halves are the totals of the whole", () => {
    const whole = totalsOf(verifyBattles(all));
    const halves = mergeTotals(
      totalsOf(verifyBattles([a, b])),
      totalsOf(verifyBattles([c, given]))
    );
    expect(halves).toEqual(whole);
    expect(sumTotals([])).toEqual(emptyTotals());
  });

  it("cells split by build, browser, mode and faction, and add back up", () => {
    const cells = cellsOf(verifyBattles(all));
    expect(cells.length).toBe(
      new Set(all.map((r) => `${r.build}${r.owner}${r.mode}${r.you}`)).size
    );
    expect(sumTotals(cells.map((x) => x.totals))).toEqual(
      totalsOf(verifyBattles(all))
    );
    const s = summarizeCells(cells);
    expect(s.verified).toBe(4);
    expect(s.byMode.find((r) => r.key === "ranked")?.games).toBe(1);
    expect(
      s.byPairing.find((r) => r.key === `rattlers v ${c.foe}`)?.games
    ).toBe(1);
    expect(s.byRank).toEqual([
      { key: rankName(4), games: 1, wins: c.winner === "you" ? 1 : 0 },
    ]);
    expect(s.wins).toBe(ends.filter((e) => e?.winner === "you").length);
    expect(s.givenUp).toBe(1);
    expect(s.lengths.reduce((n, r) => n + r.games, 0)).toBe(4);
  });

  it("counts cards the 17lands way: deck, opening hand, held, played", () => {
    const t = totalsOf(verifyBattles(all));
    const card = "brawler" as const;
    const won = (i: number) => ends[i]?.winner === "you";
    const count = (pick: (i: number) => boolean) =>
      all.filter((_, i) => pick(i)).length;
    const row = t.cards[card];
    expect(row?.decks).toBe(count((i) => all[i].youDeck.includes(card)));
    expect(row?.opening).toBe(count((i) => facts[i].opening.includes(card)));
    expect(row?.seen).toBe(count((i) => facts[i].seen.includes(card)));
    expect(row?.seenWins).toBe(
      count((i) => facts[i].seen.includes(card) && won(i))
    );
    expect(row?.played).toBe(
      count((i) => facts[i].firstPlayed[card] !== undefined)
    );
    // Held covers the opening hand; played cards were held.
    for (const f of facts) {
      for (const id of f.opening) expect(f.seen).toContain(id);
      for (const id of Object.keys(f.firstPlayed)) expect(f.seen).toContain(id);
    }
  });

  it("counts their cards and both Overdrives", () => {
    const t = totalsOf(verifyBattles(all));
    const played = facts.flatMap((f) => f.foePlayed);
    const total = Object.values(t.foeCards).reduce(
      (n, x) => n + (x?.played ?? 0),
      0
    );
    expect(total).toBe(played.length);
    const s = summarizeCells(cellsOf(verifyBattles(all)));
    expect(s.youOverdrive.ready).toBe(facts.filter((f) => f.youReady).length);
    expect(s.youOverdrive.games).toBe(
      ends.filter((e) => e?.youOverdrive).length
    );
    expect(s.foeOverdrive.games).toBeLessThanOrEqual(s.foeOverdrive.ready);
  });

  it("knows a starter from your own deck", () => {
    expect(
      deckKind({
        ...a,
        you: "brass",
        youDeck: [...STARTER_BY_FACTION.brass.cards].reverse(),
      })
    ).toBe("starter");
    expect(
      deckKind({
        ...a,
        you: "quiet",
        youDeck: [...STARTER_BY_FACTION.brass.cards],
      })
    ).toBe("own");
  });

  it("keeps the Scrapyard's drafted decks out of built decks' rates", () => {
    // The starter's own cards, so only the mode tells them apart.
    const drafted: BattleRecord = { ...a, mode: "draft", rank: 2 };
    expect(deckKind(drafted)).toBe("drafted");
    const cells = cellsOf(verifyBattles([a, drafted]));
    const pick = (mode: "all" | "draft") =>
      summarizeCells(
        cells.filter((x) => matchesCell(x, { ...ALL_CELLS, mode }))
      );
    const built = pick("all");
    expect(built).toEqual(summarizeCells(cellsOf(verifyBattles([a]))));
    expect(built.byDeck.map((r) => r.key)).toEqual(["starter"]);
    const yard = pick("draft");
    expect(yard.verified).toBe(1);
    expect(yard.byDeck.map((r) => r.key)).toEqual(["drafted"]);
    expect(yard.byRank.map((r) => r.key)).toEqual([rankName(2)]);
  });

  it("leaves a forged end out of everything but the failed count", () => {
    const forged: BattleRecord = {
      ...a,
      winner: a.winner === "you" ? "foe" : "you",
    };
    const t = totalsOf(verifyBattles([forged]));
    expect(t).toEqual({ ...emptyTotals(), games: 1, failed: 1, claimedOk: 1 });
  });

  it("ranks builds by verified battles: forged labels can't push a real one out", () => {
    const forged: BattleRecord[] = Array.from({ length: 5 }, (_, i) => ({
      ...a,
      build: `9.9.${i}`,
      winner: a.winner === "you" ? "foe" : "you",
    }));
    const cells = cellsOf(verifyBattles([...forged, a]), 1);
    expect(cells.find((x) => x.build === a.build)?.totals.verified).toBe(1);
    expect(cells.find((x) => x.build === OTHER_BUILD)?.totals.failed).toBe(5);
    expect(summarizeBattles(verifyBattles([a])).games).toBe(1);
  });
});

describe("parsing stored totals", () => {
  const t = totalsOf(verifyBattles(all));
  const stored = () => JSON.parse(JSON.stringify(t));

  it("reads back what was stored, and every count is stored", () => {
    expect(parseTotals(stored())).toEqual(t);
    const cells = cellsOf(verifyBattles(all));
    expect(
      cells.map((x) => parseCell(JSON.parse(JSON.stringify(x)), () => true))
    ).toEqual(cells);
  });

  it("refuses anything off", () => {
    const cases: ((v: ReturnType<typeof stored>) => void)[] = [
      (v) => (v.games = -1),
      (v) => (v.verified = 1.5),
      (v) => delete v.failed,
      (v) => (v.battles[0].wins = v.battles[0].games + 1),
      (v) => (v.battles[0].commander = "<b>x</b>"),
      (v) => (v.battles[0].rank = 10),
      (v) => delete v.battles[0].margin,
      (v) => (v.lengths = { x: { games: 1, wins: 0, givenUp: 0 } }),
      (v) => (v.cards = { brawler: { decks: 1 } }),
      (v) => (v.foeCards = []),
    ];
    for (const change of cases) {
      const v = stored();
      change(v);
      expect(parseTotals(v)).toBeNull();
    }
    expect(parseTotals(null)).toBeNull();
    expect(
      parseCell(
        { build: "x", owner: false, mode: "ranked", you: "brass", totals: t },
        () => false
      )
    ).toBeNull();
  });

  it("drops a card no longer in the game", () => {
    const v = stored();
    v.cards.gone = v.cards.brawler;
    expect(parseTotals(v)?.cards).not.toHaveProperty("gone");
  });

  it("filters cells by each dimension", () => {
    const cells = cellsOf(verifyBattles(all));
    const only = (f: Partial<typeof ALL_CELLS>) =>
      summarizeCells(
        cells.filter((x) =>
          Object.entries({ ...ALL_CELLS, ...f }).every(
            ([k, v]) =>
              v === "all" ||
              (k === "who"
                ? x.owner === (v === "owner")
                : x[k as "build" | "mode" | "you"] === v)
          )
        )
      ).verified;
    expect(only({ mode: "ranked" })).toBe(1);
    expect(only({ who: "owner" })).toBe(1);
    expect(only({ you: "brass" })).toBe(
      all.filter((r) => r.you === "brass").length
    );
  });
});
