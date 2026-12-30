import {
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { simulate } from "../run";

/**
 * The Queen Mary in every other wreck, and every other ship in her giant
 * wave (R13 of every story; a sims-lane test).
 *
 * She is a big liner with bulkheads to D deck and her soldiers aboard (her
 * own `troops`, carried into every story): she floats in the open-sea
 * wrecks; the Poseidon's wave (its rule) sinks her, and in the harbour and
 * river stories (the American Heritage's wharf, the Normandie's slip, the
 * Arizona's harbour, the Queen Elizabeth's fire) she settles onto the
 * floor.
 *
 * In her wave every ship takes the blow (R4) on her own side within the
 * breaking band (`blowStruck`), with the slam on the band's speed
 * relative to the crest's: the liners heel far and right themselves, the
 * low or small ships hardly feel it (the blow passes over their sides),
 * and the American Heritage, a 90 m riverboat with tall sealed decks,
 * rolls past her beam ends (about 120°) and comes back. No ship rolls
 * round: the relative speed bounds the blow's impulse. The Edmund
 * Fitzgerald sinks of her own leaking hatches in the gale, as in her own
 * story.
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<Exclude<WreckId, "mary">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "floated",
  empress: "floated",
  fitzgerald: "floated",
  carpathia: "floated",
  britannic: "floated",
  concordia: "floated",
  poseidon: "sank",
  triumph: "floated",
  heritage: "aground",
  normandie: "aground",
  arizona: "aground",
  endurance: "floated",
  doria: "floated",
  elizabeth: "aground",
  vasa: "floated",
  lexington: "sank",
  felicity: "floated",
  winterhaven: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

const IN_HER_WAVE: Record<Exclude<ShipId, "mary">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "floated",
  empress: "floated",
  storstad: "floated",
  fitzgerald: "sank", // her own leaking hatches in the gale
  carpathia: "floated",
  britannic: "floated",
  concordia: "floated",
  poseidon: "floated",
  triumph: "floated",
  icon: "floated",
  legend: "floated",
  wonder: "floated",
  heritage: "floated", // past her beam ends and back
  asphalt: "floated",
  normandie: "floated",
  arizona: "floated",
  endurance: "floated",
  doria: "floated",
  stockholm: "floated",
  elizabeth: "floated",
  vasa: "sank",
  lexington: "floated",
  felicity: "floated",
  winterhaven: "floated",
  tokio: "floated",
  revenge: "floated",
  arabia: "floated",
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

describe("the Queen Mary in every other wreck", () => {
  it.each(WRECK_IDS.filter((id) => id !== "mary"))(
    "the Queen Mary in the %s's wreck plays to its end",
    (wreck) => {
      const { spec, tr } = play("mary", wreck);
      expect(tr.outcome).toBe(HER_IN[wreck as Exclude<WreckId, "mary">]);
      // Her soldiers sail with her into every story.
      expect(spec.troops).toEqual({ massT: 1250, z: 24 });
    },
    300_000
  );
});

describe("every other ship in her giant wave", () => {
  it.each(SHIP_IDS.filter((id) => id !== "mary"))(
    "the %s in the Queen Mary's wave plays to its end",
    (ship) => {
      const { spec, tr } = play(ship, "mary");
      expect(tr.outcome).toBe(IN_HER_WAVE[ship as Exclude<ShipId, "mary">]);
      // Never round and over: at most past her beam ends once.
      for (const f of tr.frames)
        expect(Math.abs(f.bodies[0].roll)).toBeLessThan(Math.PI * (5 / 6));
      // The story's blow, with her own hull taking it.
      expect(spec.wave?.blow).toBeDefined();
      expect(spec.realNight).toEqual([]);
    },
    300_000
  );
});
