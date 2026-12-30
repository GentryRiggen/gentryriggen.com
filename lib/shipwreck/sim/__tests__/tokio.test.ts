import {
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { simulate } from "../run";

/**
 * The Tokio Express in every story, and every ship in her storm: each run
 * plays to an end, its frames finite (a sims-lane test: jest.sims.js). She
 * has nine holds and bulkheads to her upper deck, so most stories' holes leave her
 * afloat; the Poseidon's 90-foot wave turns her over. In her storm only a
 * ship whose own holes let the sea in goes down (the Vasa's gunports, the
 * Edmund Fitzgerald's hatches).
 */
type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<WreckId, Outcome> = {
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
  endurance: "sank",
  doria: "floated",
  elizabeth: "aground",
  mary: "floated",
  vasa: "floated",
  lexington: "floated",
  felicity: "floated",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};
/** In her storm every ship floats but these. */
const SINKS: readonly ShipId[] = ["fitzgerald", "vasa"];

function run(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight, {
    portholesOpen: true,
    storm: "real",
    wave: "real",
  });
  for (const f of tr.frames)
    for (const b of f.bodies)
      for (const v of [b.x, b.y, b.z, b.pitch, b.roll, b.yaw])
        expect(Number.isFinite(v)).toBe(true);
  return tr;
}

it.each(WRECK_IDS)("the Tokio Express in the %s's story", (id) => {
  expect(run("tokio", id).outcome).toBe(HER_IN[id]);
});

it.each(SHIP_IDS)("the %s in the Tokio Express's storm", (id) => {
  expect(run(id, "tokio").outcome).toBe(
    SINKS.includes(id) ? "sank" : "floated"
  );
});
