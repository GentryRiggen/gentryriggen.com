import { existsSync } from "node:fs";
import { join } from "node:path";
import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
import type { OrderId, UnitId } from "@/lib/hardpoint/battle/types";
import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import { COMMANDER_IDS } from "@/lib/hardpoint/commander/commanders";
import { COSTAR_IDS, COSTAR_MOODS } from "@/lib/hardpoint/costar/costars";
import { setPilotBody } from "../../pilot";
import { arenaArt, costarArt, duelistArt, orderArt, unitArt } from "../art";

const missing = (srcs: readonly string[]) =>
  srcs.filter((src) => !existsSync(join(process.cwd(), "public", src)));

/** A new card, faction or commander needs its pictures rendered. */
describe("Hardpoint pictures", () => {
  const sides = [null, ...FACTION_IDS];

  it("has every mech, on either side, for the hand and the board", () => {
    const srcs = (Object.keys(UNITS) as UnitId[]).flatMap((unit) =>
      sides.flatMap((side) => [
        unitArt(unit, { side }),
        unitArt(unit, { side, isWide: true }),
      ])
    );
    expect(missing(srcs)).toEqual([]);
  });

  it("has Juno and Cass in every mood (painted, 0.75.0)", () => {
    const srcs = COSTAR_IDS.flatMap((id) =>
      COSTAR_MOODS.map((mood) => costarArt(id, mood))
    );
    expect(missing(srcs)).toEqual([]);
  });

  it("has every order, on either side", () => {
    const srcs = (Object.keys(ORDERS) as OrderId[]).flatMap((order) =>
      sides.map((side) => orderArt(order, side))
    );
    expect(missing(srcs)).toEqual([]);
  });

  it("has a battlefield for every commander and every stage of yours", () => {
    const stages = [
      "wreck",
      "standing",
      "armoured",
      "armed",
      "warlord",
    ] as const;
    expect(
      missing([
        ...COMMANDER_IDS.map((id) => arenaArt(id)),
        ...FACTION_IDS.flatMap((f) =>
          stages.map((stage) => arenaArt(`you-${f}`, stage))
        ),
      ])
    ).toEqual([]);
  });

  it("has every pilot for the showdown (0.77.0)", () => {
    const srcs = [
      ...COMMANDER_IDS.map((id) => duelistArt(id)),
      ...FACTION_IDS.map((f) => duelistArt(`them-${f}`)),
    ];
    for (const body of ["her", "him"] as const) {
      setPilotBody(body);
      srcs.push(duelistArt("you"));
    }
    setPilotBody(null);
    expect(new Set(srcs).size).toBe(srcs.length);
    expect(missing(srcs)).toEqual([]);
  });
});
