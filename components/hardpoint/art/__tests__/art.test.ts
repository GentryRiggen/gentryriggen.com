import { existsSync } from "node:fs";
import { join } from "node:path";
import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
import type { OrderId, UnitId } from "@/lib/hardpoint/battle/types";
import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import { COMMANDER_IDS } from "@/lib/hardpoint/commander/commanders";
import { setPilotBody } from "../../pilot";
import { OPENING } from "@/lib/hardpoint/walker/origin";
import {
  arenaArt,
  duelistArt,
  openingArt,
  openingYouBackArt,
  orderArt,
  unitArt,
} from "../art";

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

  it("has every pilot for the showdown (0.80.0)", () => {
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

  it("has every place of the opening, wide and tall, as her and him (0.87.0)", () => {
    const srcs: string[] = [];
    for (const body of ["her", "him"] as const) {
      setPilotBody(body);
      srcs.push(openingYouBackArt());
      for (const { place } of OPENING)
        if (place)
          for (const isWide of [true, false])
            srcs.push(openingArt(place, isWide));
      srcs.push(
        openingArt("march-dark", true),
        openingArt("march-dark", false)
      );
    }
    expect(missing(srcs)).toEqual([]);
  });
});
