import {
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { SIM_STEP_S } from "../constants";
import { simulate } from "../run";

/**
 * The fire at Pier 88 for every ship, and the Normandie in every wreck
 * (spec R19): each run plays to an end the sim already has, its frames
 * finite (a sims-lane test: jest.sims.js). In the fire the story's hoses
 * pour onto her own superstructure at rates scaled by its deck area
 * against the Normandie's three burning decks, port share two thirds.
 *
 * | Ship in the fire at Pier 88 | Outcome | Most list | Hose water by 8 PM |
 * | --------------------------- | ------- | --------- | ------------------ |
 * | Titanic                     | aground | 26°       | 2,300 t            |
 * | Olympic                     | aground | 26°       | 2,300 t            |
 * | Lusitania                   | aground | 17°       | 2,000 t            |
 * | Empress of Ireland          | aground | 24°       | 1,900 t            |
 * | Storstad                    | floated |           |                    |
 * | Edmund Fitzgerald           | floated | 0°        | 400 t              |
 * | Carpathia                   | floated | 21°       | 780 t              |
 * | Britannic                   | aground | 19°       | 2,350 t            |
 * | Costa Concordia             | aground | 25°       | 5,700 t            |
 * | Poseidon                    | aground | 26°       | 9,000 t            |
 * | Icon of the Seas            | aground | 23°       | 17,900 t           |
 * | Carnival Triumph            | aground | 23°       |                    |
 * | American Heritage           | capsized | over at 85 min | 670 t        |
 * | Atlantic Asphalt            | floated | 0°        | 240 t              |
 * | Arizona                     | aground | 79°       | (her own run)      |
 * | Endurance                   | floated | 0°        |                    |
 * | Andrea Doria                | aground | 33°       |                    |
 * | Stockholm                   | floated | 22°       |                    |
 *
 * None goes over by 6 AM but the American Heritage: a light river boat
 * with five tall decks, the hoses' water high in her houses turns her
 * over at 85 minutes. Each other keeps her own compartments, keel to deck
 * with no tween-deck rooms, so the river that comes in falls low and
 * steadies her (the Normandie's own sweeps without hers show the same:
 * sim README, "The Normandie's calibration"). The Fitzgerald's water lies
 * level in her deckhouses (no rooms), and 400 t does not list a laker.
 *
 * The Normandie in each other wreck floats (a big, light liner with 13
 * compartments and no wing bunkers, so a hole on one side does not list
 * her), except the Poseidon's wave, which turns her over, and the
 * Heritage's wharf, where she comes to sit on the river bed (moored, so
 * aground). In the Carnival Triumph's days adrift nothing opens her: she
 * takes the list (3.4°) and is towed to Mobile. In the Endurance's ice
 * she floats too, settling until her bridge is under and floating steady
 * near the end of the night: hours of a big liner afloat, the slowest run
 * here (about 70 s alone), so it has a longer timeout. The Icon of the
 * Seas has no wreck of her own, so there is no Normandie in it.
 */

const OTHERS = SHIP_IDS.filter((id) => id !== "normandie");
type Other = Exclude<ShipId, "normandie">;
/** The other wrecks (the Icon of the Seas has none of her own). */
const OTHER_WRECKS = WRECK_IDS.filter((id) => id !== "normandie");
type OtherWreck = Exclude<WreckId, "normandie">;

const IN_FIRE: Record<Other, string> = {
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
  heritage: "capsized",
  asphalt: "floated",
  arizona: "aground",
  endurance: "floated",
  doria: "aground",
  stockholm: "floated",
  elizabeth: "aground",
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

const IN_WRECK: Record<OtherWreck, string> = {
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
  arizona: "aground",
  endurance: "floated",
  doria: "floated",
  elizabeth: "aground",
  mary: "floated",
  vasa: "floated",
  lexington: "floated",
  felicity: "floated",
  winterhaven: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

function run(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight);
  expect(["floated", "sank", "aground", "capsized"]).toContain(tr.outcome);
  expect(tr.frames.length).toBeGreaterThan(10);
  for (const f of tr.frames)
    for (const b of f.bodies)
      for (const v of [b.x, b.y, b.z, b.pitch, b.roll, b.yaw])
        expect(Number.isFinite(v)).toBe(true);
  return { spec, tr };
}

describe("the fire at Pier 88 for every ship (R19)", () => {
  it.each(OTHERS)(
    "the %s in the fire plays to its end",
    (id) => {
      const { spec, tr } = run(id, "normandie");
      expect(tr.outcome).toBe(IN_FIRE[id as Other]);
      // The hoses pour onto her own boxes, port two thirds.
      expect(spec.hoses).toHaveLength(2);
      const ids = spec.superstructure.map((b) => b.id);
      for (const h of spec.hoses!)
        for (const k of h.into) expect(ids).toContain(k);
      const [port, stbd] = spec.hoses!;
      expect(port.side).toBe("port");
      expect(port.m3s / (port.m3s + stbd.m3s)).toBeCloseTo(2 / 3, 2);
      expect(spec.slowOnFloor).toBe(true);
      // At 6 AM, within the step that crosses it. The tolerance is one
      // SIM_STEP_S for every ship here, not 1e-6 as before: a run ends on
      // the step that crosses `endS`, and a hull that the sim steps finer
      // or coarser than the slow step on the floor (the American Heritage
      // in the fire) can cross it a fraction of a step late. One step is
      // the most any run can overshoot.
      expect(tr.endT).toBeLessThanOrEqual(spec.endS! + SIM_STEP_S);
    },
    120_000
  );
});

describe("the Normandie in every wreck (R19)", () => {
  it.each(OTHER_WRECKS)(
    "the Normandie in the %s's wreck plays to its end",
    (id) => {
      const { spec, tr } = run("normandie", id);
      expect(tr.outcome).toBe(IN_WRECK[id as OtherWreck]);
      // No hoses, no sea cocks, the story's own step: except in the other
      // fire (the Queen Elizabeth's), where the fireboats' hoses play on
      // her too (`hosesFor`) and her sea cocks open at its time; and the
      // Felicity Ace's, whose salvors' tugs cool whoever lies there.
      if (id === "elizabeth") {
        expect(spec.hoses?.map((h) => h.id)).toEqual(
          SHIPS.elizabeth.hoses!.map((h) => h.id)
        );
        // Her own sea cocks, opened at the story's time (its What if).
        expect(spec.seaCocks?.[0].t).toBe(SHIPS.elizabeth.seaCocks![0].t);
      } else if (id === "felicity") {
        expect(spec.hoses?.map((h) => h.id)).toEqual(
          SHIPS.felicity.hoses!.map((h) => h.id)
        );
      } else {
        expect(spec.hoses).toBeUndefined();
        expect(spec.seaCocks).toBeUndefined();
        expect(spec.slowOnFloor).toBeUndefined();
      }
    },
    300_000
  );
});
