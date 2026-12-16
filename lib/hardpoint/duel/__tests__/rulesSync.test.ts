import { readFileSync } from "node:fs";
import { join } from "node:path";
import { poolOf } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import { COMMANDER_IDS } from "../../commander/commanders";
import { CARD_TIERS, CLEARANCE_CAPS } from "../../deck/tiers";
import { edgeAt } from "../../ranked/par";
import { TOP_RANK } from "../../ranked/ranks";
import { PRESTIGE_IDS } from "../../seasons/prestige";
import { COLOUR_IDS } from "../../tree/catalog";
import { CALLSIGNS } from "../callsigns";
import { FOES_PER_QUERY, RESULTS_PER_VISIT, SPOTS } from "../client";
import { fieldsOf, isLookOf, stagesAt } from "../deck";
import { TEST_DECK } from "../testing";

/**
 * firestore.rules can't import the game's catalogs, so it copies them. A new
 * card, Colour, commander or callsign fails here until the rules know it.
 */
const all = readFileSync(join(process.cwd(), "firestore.rules"), "utf8");
const rules = all.slice(
  all.indexOf("---- Hardpoint duels"),
  all.indexOf("// Everything else is closed.")
);

const quoted = (text: string) =>
  [...text.matchAll(/'([^']*)'/g)].map((m) => m[1]);

function between(start: string, end: string): string {
  const from = rules.indexOf(start);
  if (from < 0) throw new Error(`no "${start}" in firestore.rules`);
  return rules.slice(
    from + start.length,
    rules.indexOf(end, from + start.length)
  );
}

/** A function's `faction == '...' ? [...]` lists. */
function byFaction(fn: string): Record<string, string[]> {
  const body = between(`function ${fn}(faction)`, ": [];");
  return Object.fromEntries(
    [...body.matchAll(/faction == '(\w+)' \? \[([^\]]*)\]/g)].map((m) => [
      m[1],
      quoted(m[2]),
    ])
  );
}

const sorted = (list: readonly string[]) => [...list].sort();

describe("firestore.rules stays in step with Hardpoint's catalogs", () => {
  it("has each faction's pool", () => {
    const pools = byFaction("hpPool");
    expect(sorted(Object.keys(pools))).toEqual(sorted(FACTION_IDS));
    for (const f of FACTION_IDS)
      expect(sorted(pools[f])).toEqual(sorted(poolOf(f)));
  });

  it.each([
    ["hpPaints", "paint"],
    ["hpTrims", "trim"],
  ] as const)("has each faction's looks in %s", (fn, kind) => {
    const looks = byFaction(fn);
    for (const f of FACTION_IDS)
      expect(sorted(looks[f])).toEqual(
        sorted([
          "none",
          ...[...COLOUR_IDS, ...PRESTIGE_IDS].filter((id) =>
            isLookOf(id, f, kind)
          ),
        ])
      );
  });

  it("has every tier and cap", () => {
    const counts = [
      ...rules.matchAll(
        /hpCount\(d, \[([^\]]*)\]\)\s*<= \[([^\]]*)\]\[d\.clearance - 1\]/g
      ),
    ];
    expect(counts).toHaveLength(2);
    for (const [i, tier] of ([2, 3] as const).entries()) {
      const cards = Object.entries(CARD_TIERS)
        .filter(([, t]) => t === tier)
        .map(([id]) => id);
      expect(sorted(quoted(counts[i][1]))).toEqual(sorted(cards));
      const caps = counts[i][2].split(",").map(Number);
      expect(caps).toEqual(
        Object.values(CLEARANCE_CAPS).map((c) =>
          tier === 2 ? c.tier2 : c.tier3
        )
      );
    }
  });

  it("has every commander's trophy and every faction", () => {
    expect(quoted(between("d.trophy in [", "]"))).toEqual([
      "none",
      ...COMMANDER_IDS,
    ]);
    expect(sorted(quoted(between("d.faction in [", "]")))).toEqual(
      sorted(FACTION_IDS)
    );
  });

  it("has the stages each rank has rebuilt", () => {
    const body = between("return d.stage in (", ");");
    const steps = [...body.matchAll(/d\.rank >= (\d) \? \[([^\]]*)\]/g)].map(
      (m) => [Number(m[1]), quoted(m[2])] as const
    );
    const rest = quoted(body.slice(body.lastIndexOf("[")));
    for (let rank = 0; rank <= TOP_RANK; rank += 1)
      expect(steps.find(([from]) => rank >= from)?.[1] ?? rest).toEqual([
        ...stagesAt(rank),
      ]);
  });

  it("has the same numbers", () => {
    expect(rules).toContain(`d.callsign < ${CALLSIGNS.length}\n`);
    expect(rules).toContain(`d.rank <= ${TOP_RANK}\n`);
    expect(rules).toContain(`d.spot >= d.rank * ${SPOTS} `);
    expect(rules).toContain(`request.query.limit <= ${FOES_PER_QUERY} `);
    expect(rules).toContain(`request.query.limit <= ${RESULTS_PER_VISIT};`);
    for (let rank = 0; rank <= TOP_RANK; rank += 1)
      expect(edgeAt(rank)).toBe(Math.min(10, rank + 3));
  });

  it("has exactly the fields the game sends", () => {
    const fields = [
      ...Object.keys(fieldsOf(TEST_DECK)),
      "spot",
      "day",
      "edits",
    ];
    expect(sorted(quoted(between("d.keys().hasOnly([", "]")))).toEqual(
      sorted(fields)
    );
    expect(rules).toContain(`d.size() == ${fields.length}\n`);
  });
});
