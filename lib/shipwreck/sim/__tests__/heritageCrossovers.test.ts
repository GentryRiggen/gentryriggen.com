import { SHIP_IDS, specFor, type ShipId, type WreckId } from "../../ships";
import { simulate } from "../run";

/**
 * The American Heritage's afternoon for every ship, and the Atlantic
 * Asphalt in other wrecks (the American Heritage spec's R8): each run
 * plays to an end the sim already has, its frames finite (a sims-lane
 * test: jest.sims.js). Real runs, portholes open, as `crossoverRuns`.
 *
 * Every ship at the Thalia Street Wharf, struck by the Atlantic Asphalt at
 * the American Heritage's share of her length (the Atlantic Asphalt
 * herself is struck by the American Heritage: the swap). The wharf face
 * stands beside each ship's own side (`wharfFaceY`). A deep ship starts on
 * the 7.6 m floor (her keel below it: she lands at once and the floor
 * holds her) and fills to the river's level there, a little listed: a
 * ship moored at a wharf sitting on the river bed is `aground` (as at Pier
 * 88), never "floated". None lists the 20° the rest aground asks, and its
 * gate (physics still rolling her on) would hold those that list most.
 *
 * | Ship at the wharf  | Outcome | Water aboard | Most list   |
 * | ------------------ | ------- | ------------ | ----------- |
 * | Titanic            | aground | 3,200 t      | 1.8° port   |
 * | Olympic            | aground | 3,200 t      | 1.8° port   |
 * | Lusitania          | aground | 4,000 t      | 1.2° port   |
 * | Empress of Ireland | aground | 270 t        | 0.3° port   |
 * | Storstad           | aground | 1,700 t      | 0°          |
 * | Edmund Fitzgerald  | aground | 1,300 t      | 1.0° port   |
 * | Carpathia          | aground | 140 t        | 1.0° port   |
 * | Britannic          | aground | 80 t         | 1.6° port   |
 * | Costa Concordia    | aground | 2,600 t      | 0.1° port   |
 * | Poseidon           | aground | 1,800 t      | 9.9° port   |
 * | Carnival Triumph   | aground |              | 0.7° port   |
 * | Icon of the Seas   | aground | 3,200 t      | 11.4° port  |
 * | Normandie          | aground | 4,600 t      | 7.4° port   |
 * | Arizona            | aground | 3,500 t      | 1.3° port   |
 * | Endurance          | floated |              |             |
 * | Andrea Doria       | aground | 4,300 t      | 1°          |
 * | Stockholm          | aground | 3,400 t      | 0°          |
 * | Atlantic Asphalt   | floated | 12 t         | 0.1° port   |
 *
 * The Atlantic Asphalt in other wrecks: the Titanic's iceberg (390 t, her
 * double hull holds), the Empress's night (the Storstad holes a full
 * ballast tank, 12 t) and the Hawke crash (3,300 t, sheltered).
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const AT_THE_WHARF: Record<Exclude<ShipId, "heritage">, Outcome> = {
  titanic: "aground",
  olympic: "aground",
  lusitania: "aground",
  empress: "aground",
  storstad: "aground",
  fitzgerald: "aground",
  carpathia: "aground",
  britannic: "aground",
  concordia: "aground",
  poseidon: "aground",
  triumph: "aground",
  icon: "aground",
  legend: "aground",
  wonder: "aground",
  asphalt: "floated",
  normandie: "aground",
  arizona: "aground",
  endurance: "floated",
  doria: "aground",
  stockholm: "aground",
  elizabeth: "aground",
  mary: "aground",
  vasa: "aground",
  lexington: "aground",
  felicity: "aground",
  winterhaven: "sank",
  tokio: "aground",
  revenge: "aground",
  arabia: "aground",
  icecream: "floated",
};

const ASPHALT_IN: readonly (readonly [WreckId, Outcome, string])[] = [
  ["titanic", "floated", ""],
  ["empress", "floated", "storstad"],
  ["olympic", "floated", "hawke"],
];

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
  return { spec, tr };
}

describe("the swap (R8)", () => {
  it("the American Heritage strikes the Atlantic Asphalt in her own story", () => {
    const spec = specFor("asphalt", "heritage");
    expect(spec.rammer?.kind).toBe("heritage");
    expect(specFor("titanic", "heritage").rammer?.kind).toBe("asphalt");
  });
});

describe("every ship at the Thalia Street Wharf (R8)", () => {
  it.each(SHIP_IDS.filter((id) => id !== "heritage"))(
    "the %s at the wharf plays to its end",
    (id) => {
      const { tr } = run(id, "heritage");
      expect(tr.outcome).toBe(AT_THE_WHARF[id as Exclude<ShipId, "heritage">]);
    },
    120_000
  );
});

describe("the Atlantic Asphalt in other wrecks (R8)", () => {
  it.each(ASPHALT_IN)(
    "the Atlantic Asphalt in the %s's wreck plays to its end",
    (wreck, outcome, rammer) => {
      const { spec, tr } = run("asphalt", wreck);
      expect(tr.outcome).toBe(outcome);
      expect(spec.rammer?.kind ?? "").toBe(rammer);
    },
    120_000
  );
});
