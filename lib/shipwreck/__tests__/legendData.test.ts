import {
  NO_WRECK_IDS,
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  defaultWreckOf,
  getShip,
  isWreckId,
  specFor,
} from "../ships";
import { ICON_CLASS, icon, iconClassShip, isIconClass } from "../ships/icon";
import { LEGEND_LIVERIES, legend } from "../ships/legend";
import { SAILING_TODAY, shortNameOf } from "../ships/names";
import { PLACES_BY_SHIP } from "../places";

/**
 * The Legend of the Seas (spec R1–R3): the Icon of the Seas's sister in
 * steel. Everything about her shape, mass and speed is the Icon class's;
 * only her id, name, year and paint are her own, and she opens on the
 * Poseidon's New Year's wave.
 */

/** The fields that are hers alone (R3). */
const OWN = ["id", "name", "year", "liveries", "noWreck"] as const;
const steel = (s: typeof icon) =>
  Object.fromEntries(
    Object.entries(s).filter(([k]) => !(OWN as readonly string[]).includes(k))
  );

describe("the Legend of the Seas", () => {
  it("is in the registry right after the Icon, with no wreck of her own", () => {
    expect(getShip("legend")).toBe(legend);
    expect(SHIPS.legend).toBe(legend);
    expect(SHIP_IDS.indexOf("legend")).toBe(SHIP_IDS.indexOf("icon") + 1);
    expect(NO_WRECK_IDS).toContain("legend");
    expect(WRECK_IDS).not.toContain("legend");
    expect(isWreckId("legend")).toBe(false);
    expect(defaultWreckOf("legend")).toBe("poseidon");
    expect(legend.noWreck).toEqual({ story: "poseidon" });
  });

  it("is the Icon in steel: hull, decks, rooms, boxes, boats, mass and speed", () => {
    expect(steel(legend)).toEqual(steel(icon));
    // The same objects, not copies: one class, one source.
    expect(legend.stations).toBe(icon.stations);
    expect(legend.decks).toBe(icon.decks);
    expect(legend.compartments).toBe(icon.compartments);
    expect(legend.superstructure).toBe(icon.superstructure);
    expect(legend.crossoverBoats).toBe(icon.crossoverBoats);
    expect(legend.sheerZ).toBe(icon.sheerZ);
    expect(legend.displacementT).toBe(icon.displacementT);
    expect(legend.serviceSpeedKn).toBe(22);
    expect(legend.loa).toBe(364.75);
  });

  it("differs only in her id, name, year and paint", () => {
    expect(legend.id).toBe("legend");
    expect(legend.name).toBe("Legend of the Seas");
    expect(legend.year).toBe(2026);
    expect(legend.liveries).toBe(LEGEND_LIVERIES);
    expect(LEGEND_LIVERIES[0]).toEqual(
      expect.objectContaining({
        id: "legend",
        label: "Her own colours",
        year: 2026,
        default: true,
      })
    );
    expect(LEGEND_LIVERIES[0].look).toEqual(icon.liveries![0].look);
    expect(LEGEND_LIVERIES.slice(1).every((l) => l.fun)).toBe(true);
    expect(LEGEND_LIVERIES.slice(1).map((l) => l.id)).toEqual(
      icon.liveries!.slice(1).map((l) => l.id)
    );
  });

  it("builds the Icon the same from the class builder", () => {
    expect(
      iconClassShip({
        id: "icon",
        name: icon.name,
        year: icon.year,
        liveries: icon.liveries!,
        noWreck: icon.noWreck!,
      })
    ).toEqual(icon);
  });

  it("is of the Icon class; no other ship is", () => {
    expect([...ICON_CLASS]).toEqual(["icon", "legend"]);
    expect(SHIP_IDS.filter(isIconClass)).toEqual(["icon", "legend"]);
    expect(isIconClass(null)).toBe(false);
    expect(isIconClass("star")).toBe(false);
  });

  it("plays the Poseidon's night with no wreck chosen, any other as a crossover", () => {
    const own = specFor("legend");
    expect(own.id).toBe("legend");
    expect(own.story).toBe("poseidon");
    expect(specFor("legend", null)).toBe(own);
    expect(specFor("legend", "legend" as never)).toBe(own);
    expect(specFor("legend", "poseidon")).toBe(own);
    for (const w of WRECK_IDS) {
      const spec = specFor("legend", w);
      expect(spec.id).toBe("legend");
      expect(spec.story).toBe(w);
      // The same crossover as her sister's, but for her name and paint.
      const sister = specFor("icon", w);
      expect(spec.realNight).toEqual(sister.realNight);
      expect(spec.compartments).toEqual(sister.compartments);
    }
  });

  it("is sailing today, with her short name and the Icon's places", () => {
    expect(SAILING_TODAY.has("legend")).toBe(true);
    expect(shortNameOf(legend)).toBe("Legend");
    expect(PLACES_BY_SHIP.legend.map((p) => p.id)).toEqual(
      PLACES_BY_SHIP.icon.map((p) => p.id)
    );
  });
});
