import {
  SHIPS,
  SHIP_IDS,
  WRECK_IDS,
  olympic,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { simulate } from "../run";

/**
 * The Hawke crash for every ship, and the Olympic in every wreck (spec
 * R13): each run plays to an end the sim already has, and what struck
 * the Olympic strikes each ship at the same share of her length. A
 * sims-lane test (jest.sims.js).
 *
 * Outcomes (real runs, portholes open, as `crossoverRuns`; a break is
 * "sank" with `brokeAtT`, the sim has no separate broke-in-two outcome).
 * Every ship in the Hawke crash floats, settles by the stern and reaches
 * Cowes Roads at 40 minutes, floating steady first:
 *
 * | Ship in the Hawke crash | Outcome | Stern down | Flooded                 |
 * | ----------------------- | ------- | ---------- | ----------------------- |
 * | Titanic                 | floated | 1.92 m     | aft-peak, tunnel-2      |
 * | Lusitania               | floated | 3.22 m     | tunnels                 |
 * | Empress of Ireland      | floated | 0.38 m     | aft-peak (28%)          |
 * | Storstad                | floated |            | aft-peak                |
 * | Edmund Fitzgerald       | floated | 5.99 m     | engine (94%)            |
 * | Carpathia               | floated | 2.76 m     | aft-peak                |
 * | Britannic               | floated | 2.06 m     | aft-peak, tunnel-2      |
 * | Costa Concordia         | floated | 0.84 m     | wtc2                    |
 * | Poseidon                | floated | 0.89 m     | wtc2                    |
 * | Icon of the Seas        | floated | 0.55 m     | wtc1                    |
 * | Carnival Triumph        | floated |            |                         |
 * | Normandie               | floated |            |                         |
 * | Arizona                 | floated |            |                         |
 * | American Heritage       | floated |            | 210 t aboard            |
 * | Endurance               | floated |            |                         |
 * | Andrea Doria            | floated |            |                         |
 * | Stockholm               | floated |            |                         |
 *
 * The Olympic in each other wreck (minutes after its first event) runs
 * as the Titanic does there (she is the Titanic's copy):
 *
 * | Olympic in the wreck of | Outcome | Notes                                   |
 * | ----------------------- | ------- | --------------------------------------- |
 * | Titanic                 | sank    | breaks at 154 min, gone at 156 min      |
 * | Lusitania               | floated | down by the bow, floating steady        |
 * | Empress of Ireland      | floated | br3 half full, 2° list, floating steady |
 * | Edmund Fitzgerald       | floated | reaches Whitefish Bay                   |
 * | Carpathia               | sank    | breaks at 157 min, gone at 158 min      |
 * | Britannic               | floated | floating steady                         |
 * | Costa Concordia         | floated | her stern on the floor, floating steady |
 * | Poseidon                | sank    | turned over by the wave, gone at 1 min  |
 * | Normandie               | aground | lists on the mud at Pier 88, as the Titanic |
 * | Arizona                 | aground | settles on the harbour bottom, bow first |
 * | American Heritage       | aground | on the 7.6 m floor at the wharf          |
 * | Atlantic Asphalt        | floated | about 3,300 t aboard, sheltered          |
 * | Carnival Triumph        | floated | adrift (no hole), towed to Mobile        |
 * | Endurance               | sank    | 3 min after the ice lets her go          |
 * | Andrea Doria            | floated | the Stockholm's blow: floating steady    |
 */

const OTHERS = SHIP_IDS.filter((id) => id !== "olympic");
/** The other wrecks (a ship with no wreck of her own has none to play). */
const OTHER_WRECKS = WRECK_IDS.filter((id) => id !== "olympic");

const HAWKE_CRASH: Record<Exclude<ShipId, "olympic">, string> = {
  titanic: "floated",
  lusitania: "floated",
  empress: "floated",
  storstad: "floated",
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
  arizona: "floated",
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
  arabia: "floated",
  icecream: "floated",
};

const IN_WRECK: Record<Exclude<WreckId, "olympic">, string> = {
  titanic: "sank",
  lusitania: "floated",
  empress: "floated",
  fitzgerald: "floated",
  carpathia: "sank",
  britannic: "floated",
  concordia: "floated",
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
  winterhaven: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

const ENDS = ["floated", "sank", "aground", "capsized"];

function run(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight, {
    portholesOpen: true,
    storm: "real",
    wave: "real",
  });
  expect(ENDS).toContain(tr.outcome);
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

describe("the Hawke crash for every ship (R13)", () => {
  it.each(OTHERS)(
    "the %s in the Hawke crash plays to its end",
    (id) => {
      const { spec, tr } = run(id, "olympic");
      expect(tr.outcome).toBe(HAWKE_CRASH[id as Exclude<ShipId, "olympic">]);
      // The Hawke strikes her at the Olympic's share of her length.
      expect(spec.rammer).toBeDefined();
      const share = olympic.rammer!.hitX / olympic.lbp;
      expect(Math.abs(spec.rammer!.hitX / spec.lbp - share)).toBeLessThan(
        0.01 * Math.abs(share)
      );
      expect(spec.rammer!.side).toBe(olympic.rammer!.side);
      expect(spec.rammer!.kind).toBe("hawke");
      // Nothing scripted in her story (R9), and the shelter ends a run
      // still afloat.
      expect(spec.scripted).toHaveLength(0);
      if (tr.outcome === "floated") {
        const kinds = tr.events.map((e) => e.kind);
        expect(kinds).toContain("sheltered");
        expect(kinds.indexOf("floating-steady")).toBeLessThan(
          kinds.indexOf("sheltered")
        );
      }
    },
    120_000
  );

  it.each(OTHER_WRECKS)(
    "the Olympic in the %s's wreck plays to its end",
    (wreck) => {
      const { spec, tr } = run("olympic", wreck);
      expect(tr.outcome).toBe(IN_WRECK[wreck as Exclude<WreckId, "olympic">]);
      // Only a collision story has a rammer: the Olympic's own (the
      // Hawke), the Empress of Ireland's, the American Heritage's and the
      // Andrea Doria's.
      if (wreck === "empress" || wreck === "heritage" || wreck === "doria") {
        expect(spec.cause).toBe("collision");
        expect(spec.rammer?.kind).toBe(SHIPS[wreck].rammer!.kind);
      } else {
        expect(spec.rammer).toBeUndefined();
        expect(spec.cause).not.toBe("collision");
      }
    },
    120_000
  );
});
