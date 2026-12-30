import {
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  doria,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { simulate } from "../run";

/**
 * The Andrea Doria's night for every ship, the Doria in every other
 * wreck, and the Stockholm in every wreck (the Doria spec's R7): each run
 * plays to an end the sim already has, its frames finite (a sims-lane
 * test: jest.sims.js). Real runs, portholes open, as `crossoverRuns`; a
 * break is "sank" with `brokeAtT`. A ship in her night copies her lapse
 * and lapse physics (her clock to 2 PM).
 *
 * Every ship in the Doria's night (the Stockholm strikes her at the same
 * share of her length; the Stockholm herself is struck by the Doria):
 *
 * | Ship in the Doria's night    | Outcome | Notes                         |
 * | ---------------------------- | ------- | ----------------------------- |
 * | Titanic                      | floated | 2° list                       |
 * | Olympic                      | floated | as the Titanic                |
 * | Lusitania                    | sank    | gone at 20 min, at rest 74°   |
 * | Empress of Ireland           | floated | 7° list                       |
 * | Storstad                     | floated | 1,400 t aboard, level         |
 * | Edmund Fitzgerald            | sank    | breaks, gone at 13 min        |
 * | Carpathia                    | floated | 4,000 t aboard                |
 * | Britannic                    | floated | 4° list                       |
 * | Costa Concordia              | floated | level                         |
 * | Poseidon                     | floated | 11° list                      |
 * | Carnival Triumph             | floated | level                         |
 * | Icon of the Seas             | floated | 14° list (the Legend as her)  |
 * | Wonder of the Seas           | floated | 15° list                      |
 * | American Heritage            | floated | level                         |
 * | Atlantic Asphalt             | floated | a wing tank open, 12 t aboard |
 * | Normandie                    | floated | level                         |
 * | Arizona                      | floated | level                         |
 * | Endurance                    | sank    | a wooden hull, level          |
 * | Stockholm (the Doria hits)   | floated | 2,500 t aboard, level         |
 *
 * The Doria in each other wreck (clock minutes after its first event):
 *
 * | Doria in the wreck of | Outcome  | Notes                                |
 * | --------------------- | -------- | ------------------------------------ |
 * | Titanic               | floated  | 40° list, 16,000 t aboard            |
 * | Olympic               | floated  | the Hawke crash: reaches Cowes Roads |
 * | Lusitania             | sank     | gone at 297 min, at rest 76°         |
 * | Empress of Ireland    | floated  | level                                |
 * | Edmund Fitzgerald     | floated  | reaches Whitefish Bay                |
 * | Carpathia             | floated  | 20,000 t aboard, level               |
 * | Britannic             | floated  | level                                |
 * | Costa Concordia       | aground  | on her side by Giglio, 65°           |
 * | Poseidon              | capsized | turned over by the wave              |
 * | Carnival Triumph      | floated  | adrift, 7° list, towed to Mobile     |
 * | American Heritage     | aground  | on the 7.6 m floor at the wharf      |
 * | Normandie             | aground  | on the mud at Pier 88, 33°           |
 * | Arizona               | aground  | settles on the harbour bottom        |
 * | Endurance             | sank     | after the ice lets her go            |
 *
 * The Stockholm in each wreck: a 1940s motor liner with her bulkheads to
 * the main deck; she sinks from most holes under water.
 *
 * | Stockholm in the wreck of | Outcome | Notes                           |
 * | ------------------------- | ------- | ------------------------------- |
 * | Titanic                   | sank    | level, gone at 32 min           |
 * | Olympic                   | floated | the Hawke crash; Cowes Roads    |
 * | Lusitania                 | sank    | breaks, gone at 7 min           |
 * | Empress of Ireland        | floated | struck by the Storstad, level   |
 * | Edmund Fitzgerald         | sank    | gone at 176 min                 |
 * | Carpathia                 | sank    | gone at 4 min                   |
 * | Britannic                 | floated | level                           |
 * | Costa Concordia           | sank    | breaks, gone at 10 min          |
 * | Poseidon                  | sank    | turned over by the wave         |
 * | Carnival Triumph          | floated | adrift, 6° list, towed home     |
 * | American Heritage         | aground | on the 7.6 m floor, upright     |
 * | Normandie                 | floated | 22° at most                     |
 * | Arizona                   | aground | settles upright                 |
 * | Endurance                 | sank    | after the ice lets her go       |
 * | Andrea Doria              | floated | her default story (above)       |
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const IN_DORIA: Record<Exclude<ShipId, "doria">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "sank",
  empress: "floated",
  storstad: "floated",
  fitzgerald: "sank",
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
  endurance: "sank",
  stockholm: "floated",
  elizabeth: "floated",
  mary: "floated",
  vasa: "sank",
  lexington: "floated",
  felicity: "sank",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "sank",
  arabia: "sank",
  icecream: "floated",
};

const DORIA_IN: Record<Exclude<WreckId, "doria">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "sank",
  empress: "floated",
  fitzgerald: "floated",
  carpathia: "floated",
  britannic: "floated",
  concordia: "aground",
  poseidon: "capsized",
  triumph: "floated",
  heritage: "aground",
  normandie: "aground",
  arizona: "aground",
  endurance: "sank",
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

const STOCKHOLM_IN: Record<WreckId, Outcome> = {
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
  heritage: "aground",
  normandie: "floated",
  arizona: "aground",
  endurance: "sank",
  doria: "floated",
  elizabeth: "aground",
  mary: "floated",
  vasa: "floated",
  lexington: "sank",
  felicity: "sank",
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

describe("every ship in the Andrea Doria's night (R7)", () => {
  it.each(SHIP_IDS.filter((id) => id !== "doria"))(
    "the %s in the Doria's night plays to its end",
    (id) => {
      const { spec, tr } = run(id, "doria");
      expect(tr.outcome).toBe(IN_DORIA[id as Exclude<ShipId, "doria">]);
      // The Stockholm strikes her at the Doria's share of her length; the
      // Stockholm herself is struck by the Doria (the swap).
      const share = doria.rammer!.hitX / doria.lbp;
      expect(spec.rammer!.hitX / spec.lbp).toBeCloseTo(share, 2);
      expect(spec.rammer!.kind).toBe(
        id === "stockholm" ? "doria" : "stockholm"
      );
      // Her lapse and lapse physics come with her story.
      expect(spec.clockLapse).toBe(doria.clockLapse);
      expect(spec.lapsePhysics).toBe(true);
    },
    120_000
  );
});

describe("the Andrea Doria in every other wreck (R7)", () => {
  it.each(WRECK_IDS.filter((id) => id !== "doria"))(
    "the Doria in the %s's wreck plays to its end",
    (wreck) => {
      const { spec, tr } = run("doria", wreck);
      expect(tr.outcome).toBe(DORIA_IN[wreck as Exclude<WreckId, "doria">]);
      // The story's own clock: lapse physics only where the story has
      // them (the Queen Elizabeth's harbour fire).
      expect(spec.lapsePhysics).toBe(SHIPS[wreck].lapsePhysics);
    },
    120_000
  );
});

describe("the Stockholm in every wreck (R7)", () => {
  it.each(WRECK_IDS)(
    "the Stockholm in the %s's wreck plays to its end",
    (wreck) => {
      const { tr } = run("stockholm", wreck);
      expect(tr.outcome).toBe(STOCKHOLM_IN[wreck]);
    },
    120_000
  );
});
