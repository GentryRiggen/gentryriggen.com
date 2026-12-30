import {
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { ENDURANCE_RELEASE_T, endurance } from "../../ships/endurance";
import { simulate } from "../run";

/**
 * The Endurance's weeks in the ice for every ship, and the Endurance in
 * every other wreck (spec R7): each run plays to an end the sim already
 * has, its frames finite (a sims-lane test: jest.sims.js). Real runs,
 * portholes open, as `crossoverRuns`.
 *
 * Every ship in her ice: South's openings at the same share of her length
 * and depth, the ice's pace (heave by her draught) and its release, the
 * stern hold at the same share; her own pumps at the story's times.
 * Almost every ship, flooded through the weeks the ice held her, goes
 * when it lets her go:
 *
 * | Ship in the ice     | Outcome | Notes                                     |
 * | ------------------- | ------- | ----------------------------------------- |
 * | Titanic             | sank    | 3 min after the ice lets her go           |
 * | Olympic             | sank    | as the Titanic                            |
 * | Lusitania           | sank    | 69 s after                                |
 * | Empress of Ireland  | sank    | 45 s after                                |
 * | Storstad            | sank    | 26 s after                                |
 * | Edmund Fitzgerald   | sank    | 14 s after                                |
 * | Carpathia           | sank    | 24 s after                                |
 * | Britannic           | sank    | 7 min after                               |
 * | Costa Concordia     | sank    | about 3 hours after                       |
 * | Poseidon            | sank    | about 2 hours after                       |
 * | Carnival Triumph    | sank    | 67 min after                              |
 * | Icon of the Seas    | sank    | about 3 hours after                       |
 * | Legend of the Seas  | sank    | as the Icon                               |
 * | Wonder of the Seas  | floated | settles 20° by the head, still afloat     |
 * | American Heritage   | sank    | 10 min after                              |
 * | Atlantic Asphalt    | sank    | 60 s after                                |
 * | Normandie           | floated | her bridge under, floating steady         |
 * | Arizona             | sank    | 18 s after                                |
 * | Andrea Doria        | sank    | after the ice lets her go                 |
 * | Stockholm           | sank    | after the ice lets her go                 |
 *
 * The Endurance in each other wreck (a 44 m wooden ship struck as any
 * ship is):
 *
 * | Endurance in the wreck of | Outcome | Notes                             |
 * | ------------------------- | ------- | --------------------------------- |
 * | Titanic                   | sank    | the iceberg: gone at 289 min      |
 * | Olympic                   | floated | the Hawke crash: Cowes Roads      |
 * | Lusitania                 | sank    | gone in about a minute            |
 * | Empress of Ireland        | floated | the Storstad's blow, floating steady |
 * | Edmund Fitzgerald         | sank    | gone at 290 min                   |
 * | Carpathia                 | sank    | gone at 2 min                     |
 * | Britannic                 | floated | the mine, still afloat            |
 * | Costa Concordia           | sank    | gone at 2 min                     |
 * | Poseidon                  | sank    | turned over by the wave           |
 * | Carnival Triumph          | floated | adrift, 5.1° list, towed to Mobile |
 * | American Heritage         | floated | struck at the wharf, floats       |
 * | Normandie                 | floated | the hoses' water, floats          |
 * | Arizona                   | floated | the bombs, still afloat           |
 * | Andrea Doria              | sank    | the ice lets her go               |
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const OTHERS = SHIP_IDS.filter((id) => id !== "endurance");
const OTHER_WRECKS = WRECK_IDS.filter((id) => id !== "endurance");

const IN_THE_ICE: Record<Exclude<ShipId, "endurance">, Outcome> = {
  titanic: "sank",
  olympic: "sank",
  lusitania: "sank",
  empress: "sank",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "sank",
  britannic: "sank",
  concordia: "sank",
  poseidon: "sank",
  triumph: "sank",
  icon: "sank",
  legend: "sank",
  wonder: "floated",
  heritage: "sank",
  asphalt: "sank",
  normandie: "floated",
  arizona: "sank",
  doria: "sank",
  stockholm: "sank",
  elizabeth: "floated",
  mary: "floated",
  vasa: "sank",
  lexington: "sank",
  felicity: "sank",
  winterhaven: "sank",
  tokio: "sank",
  revenge: "sank",
  arabia: "sank",
  icecream: "floated",
};

const SHE_IN: Record<Exclude<WreckId, "endurance">, Outcome> = {
  titanic: "sank",
  olympic: "floated",
  lusitania: "sank",
  empress: "floated",
  fitzgerald: "sank",
  carpathia: "sank",
  britannic: "floated",
  concordia: "sank",
  poseidon: "sank",
  triumph: "floated",
  heritage: "floated",
  normandie: "floated",
  arizona: "floated",
  doria: "sank",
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

describe("every ship in the Endurance's ice (R7)", () => {
  it.each(OTHERS)(
    "the %s in the ice plays to its end",
    (id) => {
      const { spec, tr } = run(id, "endurance");
      expect(tr.outcome).toBe(IN_THE_ICE[id as Exclude<ShipId, "endurance">]);
      // The ice holds her until its release: nothing sinks her before.
      expect(spec.iceGrip?.releaseT).toBe(ENDURANCE_RELEASE_T);
      if (tr.sankAtT !== null)
        expect(tr.sankAtT).toBeGreaterThan(ENDURANCE_RELEASE_T);
      // Her gear and its weight stay in the Endurance's own run.
      expect(spec.cargoOff).toBeUndefined();
    },
    // The Normandie afloat to the end of the night is the slowest (about
    // 70 s alone).
    300_000
  );
});

describe("the Endurance in every other wreck (R7)", () => {
  it.each(OTHER_WRECKS)(
    "she plays the %s's wreck to its end",
    (wreck) => {
      const { spec, tr } = run("endurance", wreck);
      expect(tr.outcome).toBe(SHE_IN[wreck as Exclude<WreckId, "endurance">]);
      // The ice, its clock and her gear stay in her own story; the
      // story's own date comes with it (the Andrea Doria's night).
      expect(spec.iceGrip).toBeUndefined();
      expect(spec.cargoOff).toBeUndefined();
      expect(spec.clockDate).toEqual(specFor(wreck, wreck).clockDate);
      expect(spec.cause).toBe(specFor(wreck, wreck).cause);
    },
    120_000
  );

  it("is her own story by default", () => {
    expect(specFor("endurance")).toBe(endurance);
  });
});
