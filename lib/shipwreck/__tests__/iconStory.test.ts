import {
  emptySave,
  parseSaveSalvaging,
  withShip,
  wreckOf,
  type ShipwreckSave,
} from "../save";
import {
  NO_WRECK_IDS,
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  defaultWreckOf,
  isWreckId,
  specFor,
} from "../ships";
import { SAILING_TODAY } from "../ships/names";

/**
 * The no-wreck seam (spec R1, R2, R5, R7): the Icon of the Seas has never
 * sunk, so she has no story of her own. Without a wreck chosen she plays
 * the Titanic's, and no save or wreck list ever offers hers.
 */
describe("a ship with no wreck of her own", () => {
  it("plays the Titanic's story when no wreck (or her own) is asked", () => {
    const titanic = specFor("icon", "titanic");
    expect(titanic.story).toBe("titanic");
    expect(titanic.id).toBe("icon");
    expect(specFor("icon")).toBe(titanic);
    expect(specFor("icon", null)).toBe(titanic);
    expect(specFor("icon", "icon" as never)).toBe(titanic);
    expect(specFor("icon", undefined).story).toBe("titanic");
  });

  it("plays any other wreck as a crossover", () => {
    for (const w of WRECK_IDS) {
      const spec = specFor("icon", w);
      expect(spec.id).toBe("icon");
      expect(spec.story).toBe(w);
    }
  });

  it("leaves every other ship's own story as it was", () => {
    for (const id of WRECK_IDS) {
      expect(defaultWreckOf(id)).toBe(id);
      expect(specFor(id).story).toBeUndefined();
      expect(specFor(id, id)).toBe(specFor(id));
    }
    expect(defaultWreckOf("icon")).toBe("titanic");
  });

  it("keeps WRECK_IDS, NO_WRECK_IDS and each ship's noWreck in step", () => {
    const noWreck = SHIP_IDS.filter((id) => !!SHIPS[id].noWreck);
    expect(noWreck).toEqual([...NO_WRECK_IDS]);
    expect([...WRECK_IDS]).toEqual(
      SHIP_IDS.filter((id) => !(NO_WRECK_IDS as readonly string[]).includes(id))
    );
  });

  it("is never a wreck", () => {
    expect(WRECK_IDS).not.toContain("icon");
    // Nor her sister the Legend nor the Wonder of the Seas (1.40), nor the
    // Storstad (1.38), whose story is the Empress's, nor the Atlantic
    // Asphalt (1.39), whose story is the American Heritage's, nor the
    // Stockholm (1.45), whose story is the Andrea Doria's.
    expect([...WRECK_IDS]).toEqual(
      SHIP_IDS.filter(
        (id) =>
          id !== "icon" &&
          id !== "legend" &&
          id !== "wonder" &&
          id !== "storstad" &&
          id !== "asphalt" &&
          id !== "stockholm"
      )
    );
    expect(isWreckId("icon")).toBe(false);
    expect(isWreckId("legend")).toBe(false);
    expect(isWreckId("wonder")).toBe(false);
    expect(isWreckId("titanic")).toBe(true);
    expect(isWreckId("mary-rose")).toBe(false);
    expect(isWreckId(7)).toBe(false);
  });

  it("is sailing today", () => {
    expect(SAILING_TODAY.has("icon")).toBe(true);
    expect(SAILING_TODAY.has("legend")).toBe(true);
    expect(SAILING_TODAY.has("wonder")).toBe(true);
    expect(SAILING_TODAY.has("titanic")).toBe(false);
  });
});

describe("her save (R7)", () => {
  it("chooses the Titanic's wreck for her when none is kept", () => {
    expect(wreckOf({ ...emptySave(), ship: "icon" })).toBe("titanic");
    expect(wreckOf({ ...emptySave(), ship: "lusitania" })).toBe("lusitania");
    expect(wreckOf(emptySave())).toBe("titanic");
  });

  it("drops a stored wreck of hers", () => {
    const parsed = parseSaveSalvaging({
      ...emptySave(),
      ship: "icon",
      wreck: "icon",
    })!.save;
    expect(parsed.ship).toBe("icon");
    expect(parsed.wreck).toBeUndefined();
    expect(wreckOf(parsed)).toBe("titanic");
    const kept = parseSaveSalvaging({
      ...emptySave(),
      ship: "icon",
      wreck: "concordia",
    })!.save;
    expect(wreckOf(kept)).toBe("concordia");
  });

  it("chooses the Poseidon's wreck for the Legend and drops a stored wreck of hers", () => {
    expect(wreckOf({ ...emptySave(), ship: "legend" })).toBe("poseidon");
    const parsed = parseSaveSalvaging({
      ...emptySave(),
      ship: "legend",
      wreck: "legend",
    })!.save;
    expect(parsed.ship).toBe("legend");
    expect(parsed.wreck).toBeUndefined();
    expect(wreckOf(parsed)).toBe("poseidon");
    const kept = parseSaveSalvaging({
      ...emptySave(),
      ship: "legend",
      wreck: "titanic",
    })!.save;
    expect(wreckOf(kept)).toBe("titanic");
  });

  it("chooses the Titanic's wreck for the Wonder and drops a stored wreck of hers", () => {
    expect(wreckOf({ ...emptySave(), ship: "wonder" })).toBe("titanic");
    const parsed = parseSaveSalvaging({
      ...emptySave(),
      ship: "wonder",
      wreck: "wonder",
    })!.save;
    expect(parsed.ship).toBe("wonder");
    expect(parsed.wreck).toBeUndefined();
    expect(wreckOf(parsed)).toBe("titanic");
    const kept = parseSaveSalvaging({
      ...emptySave(),
      ship: "wonder",
      wreck: "concordia",
    })!.save;
    expect(wreckOf(kept)).toBe("concordia");
  });

  it("chooses 'Like the Titanic' when she is picked", () => {
    const surprise: ShipwreckSave = { ...emptySave(), likeStory: false };
    expect(withShip(surprise, "icon").likeStory).toBe(true);
    expect(withShip(surprise, "legend").likeStory).toBe(true);
    expect(withShip(surprise, "wonder").likeStory).toBe(true);
    expect(withShip(surprise, "titanic").likeStory).toBe(false);
    expect(withShip(emptySave(), "titanic").likeStory).toBeUndefined();
  });
});
