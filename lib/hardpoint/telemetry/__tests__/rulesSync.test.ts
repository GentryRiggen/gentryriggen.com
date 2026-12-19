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

/**
 * firestore.rules can't import the game's catalogs, so hpBattles copies
 * them. A new card or commander fails here until the rules know it.
 */
const all = readFileSync(join(process.cwd(), "firestore.rules"), "utf8");
const rules = all.slice(
  all.indexOf("---- Hardpoint battle records"),
  all.indexOf("// Everything else is closed.")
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

  it("has the same patterns and caps", () => {
    expect(rules).toContain(`d.actions.matches('${ACTIONS_PATTERN}')`);
    expect(rules).toContain(`d.actions.size() <= ${MAX_ACTIONS_CHARS}`);
    expect(rules).toContain(`d.build.matches('${BUILD_PATTERN}')`);
    expect(rules).toContain(`deck.size() <= ${MAX_DECK_CARDS}`);
    expect(rules).toContain(`d.v == ${RECORD_VERSION}`);
    expect(rules).toContain(`hpBattleInt(d.rank, -1, ${MAX_RANK})`);
    expect(rules).toContain(`hpBattleInt(d.seed, 0, ${MAX_SEED})`);
    expect(rules).toContain(`hpBattleInt(d.rounds, 1, ${MAX_ROUNDS})`);
    for (const key of ["youHull", "foeHull"])
      expect(rules).toContain(`hpBattleInt(d.${key}, 1, ${MAX_HULL})`);
    for (const key of ["youLeft", "foeLeft"])
      expect(rules).toContain(`hpBattleInt(d.${key}, 0, ${MAX_HULL})`);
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
