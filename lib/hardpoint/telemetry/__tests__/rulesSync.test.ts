import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CARD_IDS } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import { ACTIONS_PATTERN, MAX_ACTIONS_CHARS } from "../codec";
import {
  BUILD_PATTERN,
  DUEL_FOES,
  MAX_DECK_CARDS,
  MAX_HULL,
  MAX_RANK,
  MAX_ROUNDS,
  MAX_SEED,
  NO_FACTION,
  RECORD_COMMANDERS,
  RECORD_KEYS,
  RECORD_MODES,
  RECORD_VERSION,
  RETENTION_DAYS,
} from "../record";
import { HARDPOINT_VERSION } from "../../version";
import { playedRecord } from "./fixtures";

/**
 * firestore.rules can't import the game's catalogs, so hpBattles copies
 * them. A new card or commander fails here until the rules know it.
 */
const all = readFileSync(join(process.cwd(), "firestore.rules"), "utf8");
/** hpBattles' rules, comments left out so only live checks count. */
const rules = all
  .slice(
    all.indexOf("---- Hardpoint battle records"),
    all.indexOf("// Everything else is closed.")
  )
  .replace(/\/\/.*$/gm, "");

/** Every `d.<field>.matches('...')` in the rules, by field. */
const matchesByField = () =>
  Object.fromEntries(
    [...rules.matchAll(/d\.(\w+)\.matches\('([^']*)'\)/g)].map((m) => [
      m[1],
      m[2],
    ])
  );

/** Every `hpBattleInt(d.<field>, lo, hi)` in the rules, by field. */
const intsByField = () =>
  Object.fromEntries(
    [...rules.matchAll(/hpBattleInt\(d\.(\w+), (-?\d+), (\d+)\)/g)].map((m) => [
      m[1],
      [Number(m[2]), Number(m[3])],
    ])
  );

const quoted = (text: string) =>
  [...text.matchAll(/'([^']*)'/g)].map((m) => m[1]);

function after(start: string, end: string): string {
  const from = rules.indexOf(start);
  if (from < 0) throw new Error(`no "${start}" in hpBattles' rules`);
  return rules.slice(
    from + start.length,
    rules.indexOf(end, from + start.length)
  );
}

const sorted = (list: readonly string[]) => [...list].sort();

describe("firestore.rules stays in step with battle records", () => {
  it("knows every card", () => {
    expect(sorted(quoted(after("function hpCards() {", "];")))).toEqual(
      sorted(CARD_IDS)
    );
  });

  it("takes exactly the record's keys", () => {
    expect(sorted(quoted(after("d.keys().hasOnly([", "])")))).toEqual(
      sorted(RECORD_KEYS)
    );
    expect(rules).toContain(`d.size() == ${RECORD_KEYS.length}`);
  });

  it("has every mode, faction and commander", () => {
    expect(quoted(after("d.mode in [", "]"))).toEqual([...RECORD_MODES]);
    expect(sorted(quoted(after("d.you in [", "]")))).toEqual(
      sorted(FACTION_IDS)
    );
    expect(sorted(quoted(after("d.foe in [", "]")))).toEqual(
      sorted([...FACTION_IDS, NO_FACTION])
    );
    expect(sorted(quoted(after("d.commander in [", "]")))).toEqual(
      sorted(RECORD_COMMANDERS)
    );
  });

  it("has exactly the same patterns, and no others", () => {
    expect(matchesByField()).toEqual({
      build: BUILD_PATTERN,
      actions: ACTIONS_PATTERN,
    });
  });

  it("has exactly the same whole-number ranges, and no others", () => {
    expect(intsByField()).toEqual({
      rank: [-1, MAX_RANK],
      youHull: [1, MAX_HULL],
      foeHull: [1, MAX_HULL],
      seed: [0, MAX_SEED],
      rounds: [1, MAX_ROUNDS],
      youLeft: [0, MAX_HULL],
      foeLeft: [0, MAX_HULL],
    });
    // Ints only: a double such as 5.0 is refused (hpBattles.test.ts).
    expect(rules).toContain("return v is int && v >= lo && v <= hi;");
    expect(rules).toContain(`d.v is int && d.v == ${RECORD_VERSION}`);
  });

  it("has the same caps", () => {
    expect(rules).toContain(
      `d.actions is string && d.actions.size() <= ${MAX_ACTIONS_CHARS}`
    );
    expect(rules).toContain(`deck.size() <= ${MAX_DECK_CARDS}`);
    expect(rules).toContain(`duration.value(${RETENTION_DAYS}, 'd')`);
  });

  it("checks the same fields against each other as parseRecord", () => {
    const foes = DUEL_FOES.map((id) => `'${id}'`).join(", ");
    expect(rules).toContain("(d.givenUp == false || d.winner == 'foe')");
    expect(rules).toContain(
      `((d.mode == 'duel') == (d.commander in [${foes}]))`
    );
    expect(rules).toContain(
      `(d.foe != '${NO_FACTION}' || d.mode == 'training')`
    );
  });

  it("the game's version fits the build pattern", () => {
    expect(HARDPOINT_VERSION).toMatch(new RegExp(BUILD_PATTERN));
  });
});

describe("firestore.indexes.json", () => {
  const overrides: {
    collectionGroup: string;
    fieldPath: string;
    indexes: unknown[];
  }[] = JSON.parse(
    readFileSync(join(process.cwd(), "firestore.indexes.json"), "utf8")
  ).fieldOverrides;
  const unindexed = overrides
    .filter((o) => o.collectionGroup === "hpBattles" && o.indexes.length === 0)
    .map((o) => o.fieldPath);

  /** The biggest record the rules allow. */
  const longestCard = [...CARD_IDS].sort((a, b) => b.length - a.length)[0];
  const biggest: Record<string, unknown> = {
    actions: "Ozz*".repeat(MAX_ACTIONS_CHARS / 4),
    youDeck: Array(MAX_DECK_CARDS).fill(longestCard),
    foeDeck: Array(MAX_DECK_CARDS).fill(longestCard),
    build: "999.999.999",
    day: "2026-12-19",
    mode: "training",
    commander: "kessra",
    you: "overwatch",
    foe: "overwatch",
    winner: "foe",
  };

  it("covers every text and list field a record has", () => {
    const textual = Object.entries(playedRecord())
      .filter(([, v]) => typeof v === "string" || Array.isArray(v))
      .map(([k]) => k);
    expect(Object.keys(biggest).sort()).toEqual(textual.sort());
  });

  it("keeps every long field of a battle record out of the indexes", () => {
    const long = Object.entries(biggest)
      .filter(([, v]) => JSON.stringify(v).length > 64)
      .map(([k]) => k);
    expect(long.sort()).toEqual(["actions", "foeDeck", "youDeck"]);
    for (const key of long) expect(unindexed).toContain(key);
  });

  it("still indexes day, the one field the admin queries by", () => {
    expect(unindexed).not.toContain("day");
  });
});
