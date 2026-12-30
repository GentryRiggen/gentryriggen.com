import {
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { simulate } from "../run";

/**
 * The Queen Elizabeth in every other wreck, and every other ship in her
 * fire in Hong Kong harbour (R13 of every story; a sims-lane test).
 *
 * She is a big, light liner with bulkheads to D deck, like the Normandie:
 * a hole on one side does not list her far, so she floats in most other
 * wrecks; the Poseidon's wave turns her over, and in the harbour and river
 * stories (the American Heritage's wharf, the Normandie's slip, the
 * Arizona's harbour) she settles onto the floor.
 *
 * In her fire every ship takes the fireboats' water on her own top boxes
 * (`hosesFor`) and sits on the 15 m harbour floor: most settle there
 * listed (aground), the small or low ones whose houses hold little water
 * float through the night.
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<Exclude<WreckId, "elizabeth">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "floated",
  empress: "floated",
  fitzgerald: "floated",
  carpathia: "floated",
  britannic: "floated",
  concordia: "floated",
  poseidon: "capsized",
  triumph: "floated",
  heritage: "aground",
  normandie: "aground",
  arizona: "aground",
  endurance: "floated",
  doria: "floated",
  mary: "floated",
  vasa: "floated",
  lexington: "floated",
  felicity: "floated",
  winterhaven: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "floated",
};

const IN_HER_FIRE: Record<Exclude<ShipId, "elizabeth">, Outcome> = {
  titanic: "aground",
  olympic: "aground",
  lusitania: "aground",
  empress: "aground",
  storstad: "floated",
  fitzgerald: "floated",
  carpathia: "floated",
  britannic: "aground",
  concordia: "aground",
  poseidon: "aground",
  triumph: "aground",
  icon: "aground",
  legend: "aground",
  wonder: "aground",
  heritage: "capsized", // the riverboat turns right over in the shallows
  asphalt: "floated",
  normandie: "aground",
  arizona: "aground",
  endurance: "floated",
  doria: "aground",
  stockholm: "aground",
  mary: "aground",
  vasa: "aground",
  lexington: "floated",
  felicity: "floated",
  winterhaven: "sank",
  tokio: "aground",
  revenge: "floated",
  arabia: "aground",
  icecream: "floated",
};

function play(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight);
  expect(["floated", "sank", "aground", "capsized"]).toContain(tr.outcome);
  expect(tr.frames.length).toBeGreaterThan(10);
  for (const f of tr.frames)
    for (const b of f.bodies) {
      expect(Number.isFinite(b.z)).toBe(true);
      expect(Number.isFinite(b.roll)).toBe(true);
      expect(Number.isFinite(b.pitch)).toBe(true);
    }
  if (tr.outcome === "sank") expect(tr.sankAtT).not.toBeNull();
  return { spec, tr };
}

describe("the Queen Elizabeth in every other wreck", () => {
  it.each(WRECK_IDS.filter((id) => id !== "elizabeth"))(
    "the Queen Elizabeth in the %s's wreck plays to its end",
    (wreck) => {
      const { tr } = play("elizabeth", wreck);
      expect(tr.outcome).toBe(HER_IN[wreck as Exclude<WreckId, "elizabeth">]);
    },
    300_000
  );
});

describe("every other ship in her fire", () => {
  it.each(SHIP_IDS.filter((id) => id !== "elizabeth"))(
    "the %s in the Queen Elizabeth's fire plays to its end",
    (ship) => {
      const { spec, tr } = play(ship, "elizabeth");
      expect(tr.outcome).toBe(
        IN_HER_FIRE[ship as Exclude<ShipId, "elizabeth">]
      );
      // The fireboats' water on her own top boxes, on her story's clock.
      expect(spec.hoses?.length).toBe(2);
      expect(spec.lapsePhysics).toBe(true);
    },
    300_000
  );
});
