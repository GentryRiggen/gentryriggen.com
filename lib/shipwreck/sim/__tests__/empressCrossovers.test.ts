import {
  SHIP_IDS,
  WRECK_IDS,
  empress,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { simulate } from "../run";

/**
 * The Empress of Ireland's night for every ship, the Empress in every
 * other wreck, and the Storstad in every wreck (the Empress spec's R9):
 * each run plays to an end the sim already has, its frames finite (a
 * sims-lane test: jest.sims.js). Real runs, portholes open, as
 * `crossoverRuns`; a break is "sank" with `brokeAtT`.
 *
 * Every ship in the Empress's night (the Storstad strikes her at the same
 * share of her length; the Storstad herself is struck by the Empress):
 *
 * | Ship in the Empress's night | Outcome | Notes                                      |
 * | --------------------------- | ------- | ------------------------------------------ |
 * | Titanic                     | floated | floating steady, 2° list                   |
 * | Olympic                     | floated | as the Titanic                             |
 * | Lusitania                   | sank    | gone at 27 min, at rest at 52°             |
 * | Storstad (the Empress hits) | sank    | settles level over her machinery, 101 min  |
 * | Edmund Fitzgerald           | floated | 6° list, floating steady                   |
 * | Carpathia                   | floated | her starboard bunker, 2° list              |
 * | Britannic                   | floated | 4° list                                    |
 * | Costa Concordia             | floated | floating steady                            |
 * | Poseidon                    | floated | 13° list                                   |
 * | Carnival Triumph            | floated | floating steady, level                     |
 * | Icon of the Seas            | floated | 12° list                                   |
 * | American Heritage           | floated | two spaces open, level, floating steady    |
 * | Atlantic Asphalt            | floated | a wing tank open, 12 t aboard              |
 * | Normandie                   | floated | floating steady                            |
 * | Arizona                     | sank    | rolls over, gone at 24 min                 |
 * | Endurance                   | floated | a wooden hull: a little water, level       |
 * | Andrea Doria                | floated | floating steady, level                     |
 * | Stockholm                   | floated | floating steady, level                     |
 *
 * The Empress in each other wreck (minutes after its first event):
 *
 * | Empress in the wreck of | Outcome | Notes                                    |
 * | ----------------------- | ------- | ---------------------------------------- |
 * | Titanic                 | sank    | gone at 171 min, level                   |
 * | Olympic                 | floated | the Hawke crash: reaches Cowes Roads     |
 * | Lusitania               | sank    | gone at 68 min, at rest at 68°           |
 * | Edmund Fitzgerald       | floated | reaches Whitefish Bay                    |
 * | Carpathia               | sank    | breaks and is gone at 98 min             |
 * | Britannic               | floated | floating steady                          |
 * | Costa Concordia         | sank    | breaks at 34 min, gone at 39             |
 * | Poseidon                | sank    | turned over by the wave, gone at 4 min   |
 * | American Heritage       | aground | on the 7.6 m floor at the wharf, upright |
 * | Normandie               | aground | on the mud at Pier 88, 16° at most       |
 * | Arizona                 | aground | settles on the harbour bottom, upright   |
 * | Carnival Triumph        | floated | adrift, 5.6° list, towed to Mobile       |
 * | Endurance               | sank    | 45 s after the ice lets her go           |
 * | Andrea Doria            | floated | the Stockholm's blow: floating steady, level |
 *
 * The Storstad in each wreck: a laden shelter-deck collier with her
 * bulkheads to the upper deck, about 1 m over her waterline, she sinks
 * from most holes near her middle.
 *
 * | Storstad in the wreck of | Outcome | Notes                                        |
 * | ------------------------ | ------- | -------------------------------------------- |
 * | Titanic                  | sank    | settles level, gone at 57 min                |
 * | Olympic                  | floated | the Hawke crash: her after peak; Cowes Roads |
 * | Lusitania                | sank    | gone at 15 min                               |
 * | Empress of Ireland       | sank    | as above (her default story)                 |
 * | Edmund Fitzgerald        | floated | about 2,800 t aboard, upright                |
 * | Carpathia                | sank    | gone at 8 min                                |
 * | Britannic                | floated | hold 1 full, floating steady                 |
 * | Costa Concordia          | sank    | rolls over, gone at 20 min                   |
 * | Poseidon                 | sank    | turned over by the wave                      |
 * | American Heritage        | aground | struck by her; on the 7.6 m floor, upright   |
 * | Normandie                | floated | the hoses' water lies low in her             |
 * | Arizona                  | aground | settles upright on the harbour bottom        |
 * | Carnival Triumph         | floated | adrift (no hole), 5.6° list, towed to Mobile |
 * | Endurance                | sank    | 26 s after the ice lets her go               |
 * | Andrea Doria             | floated | the Stockholm's swap hits her: floating steady |
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const IN_EMPRESS: Record<Exclude<ShipId, "empress">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "sank",
  storstad: "sank",
  fitzgerald: "floated",
  carpathia: "floated",
  britannic: "floated",
  concordia: "floated",
  poseidon: "floated",
  triumph: "floated",
  icon: "floated",
  legend: "floated",
  wonder: "floated",
  heritage: "floated",
  asphalt: "floated",
  normandie: "floated",
  arizona: "sank",
  endurance: "floated",
  doria: "floated",
  stockholm: "floated",
  elizabeth: "floated",
  mary: "floated",
  vasa: "sank",
  lexington: "floated",
  felicity: "floated",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "sank",
  arabia: "sank",
  icecream: "floated",
};

const EMPRESS_IN: Record<Exclude<WreckId, "empress">, Outcome> = {
  titanic: "sank",
  olympic: "floated",
  lusitania: "sank",
  fitzgerald: "floated",
  carpathia: "sank",
  britannic: "floated",
  concordia: "sank",
  poseidon: "sank",
  triumph: "floated",
  heritage: "aground",
  normandie: "aground",
  arizona: "aground",
  endurance: "sank",
  doria: "floated",
  elizabeth: "aground",
  mary: "floated",
  vasa: "floated",
  lexington: "sank",
  felicity: "floated",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

const STORSTAD_IN: Record<WreckId, Outcome> = {
  titanic: "sank",
  olympic: "floated",
  lusitania: "sank",
  empress: "sank",
  fitzgerald: "floated",
  carpathia: "sank",
  britannic: "floated",
  concordia: "sank",
  poseidon: "sank",
  triumph: "floated",
  heritage: "aground",
  normandie: "floated",
  arizona: "aground",
  endurance: "sank",
  doria: "floated",
  elizabeth: "floated",
  mary: "floated",
  vasa: "floated",
  lexington: "sank",
  felicity: "floated",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

function run(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight, {
    portholesOpen: true,
    storm: "real",
    wave: "real",
  });
  expect(tr.frames.length).toBeGreaterThan(10);
  for (const f of tr.frames)
    for (const b of f.bodies)
      for (const v of [b.x, b.y, b.z, b.pitch, b.roll, b.yaw])
        expect(Number.isFinite(v)).toBe(true);
  if (tr.outcome === "sank") expect(tr.sankAtT).not.toBeNull();
  return { spec, tr };
}

describe("every ship in the Empress of Ireland's night (R9)", () => {
  it.each(SHIP_IDS.filter((id) => id !== "empress"))(
    "the %s in the Empress's night plays to its end",
    (id) => {
      const { spec, tr } = run(id, "empress");
      expect(tr.outcome).toBe(IN_EMPRESS[id as Exclude<ShipId, "empress">]);
      // The Storstad strikes her at the Empress's share of her length; the
      // Storstad herself is struck by the Empress (the swap).
      const share = empress.rammer!.hitX / empress.lbp;
      expect(spec.rammer!.hitX / spec.lbp).toBeCloseTo(share, 2);
      expect(spec.rammer!.kind).toBe(
        id === "storstad" ? "empress" : "storstad"
      );
    },
    120_000
  );
});

describe("the Empress of Ireland in every other wreck (R9)", () => {
  it.each(WRECK_IDS.filter((id) => id !== "empress"))(
    "the Empress in the %s's wreck plays to its end",
    (wreck) => {
      const { tr } = run("empress", wreck);
      expect(tr.outcome).toBe(EMPRESS_IN[wreck as Exclude<WreckId, "empress">]);
    },
    120_000
  );
});

describe("the Storstad in every wreck (R9)", () => {
  it.each(WRECK_IDS)(
    "the Storstad in the %s's wreck plays to its end",
    (wreck) => {
      const { tr } = run("storstad", wreck);
      expect(tr.outcome).toBe(STORSTAD_IN[wreck]);
    },
    120_000
  );
});
