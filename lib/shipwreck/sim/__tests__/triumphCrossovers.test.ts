import {
  SHIPS,
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { fireNeverStartsSpec } from "../../ships/fireNeverStarts";
import {
  TRIUMPH_CALM_TIMES,
  TRIUMPH_SHELTER_T,
  triumph,
} from "../../ships/triumph";
import { endWords } from "../../story";
import { createSimRunner, simulate } from "../run";
import { createStoryReplayRunner } from "../storyReplay";

/**
 * The Carnival Triumph's days adrift for every ship, and the Carnival
 * Triumph in every other wreck (spec R13): each run plays to an end the
 * sim already has, its frames finite (a sims-lane test: jest.sims.js).
 * Real runs, portholes open, as `crossoverRuns`.
 *
 * Every ship in her days adrift: nothing opens her, her power goes at
 * the fire, she takes the list's weight (scaled by her displacement over
 * the Triumph's, moved by her beam) and is towed to Mobile; her shelter
 * ends the run at shown 4,500, floating steady first. Her own physics
 * (the "Surprise!" run) lists her by her own stability:
 *
 * | Ship in her days adrift | Outcome | List (stbd) |
 * | ----------------------- | ------- | ----------- |
 * | Titanic                 | floated | 8.2°        |
 * | Olympic                 | floated | 8.2°        |
 * | Lusitania               | floated | 8.6°        |
 * | Empress of Ireland      | floated | 5.6°        |
 * | Storstad                | floated | 5.6°        |
 * | Edmund Fitzgerald       | floated | 1.7°        |
 * | Carpathia               | floated | 3.9°        |
 * | Britannic               | floated | 10.4°       |
 * | Costa Concordia         | floated | 4.4°        |
 * | Poseidon                | floated | 4.9°        |
 * | Icon of the Seas        | floated | 5.3°        |
 * | Legend of the Seas      | floated | 5.3°        |
 * | Wonder of the Seas      | floated | 5.2°        |
 * | American Heritage       | floated | 0.9°        |
 * | Atlantic Asphalt        | floated | 1.8°        |
 * | Normandie               | floated | 3.4°        |
 * | Arizona                 | floated | 5.6°        |
 * | Endurance               | floated | 5.1°        |
 * | Andrea Doria            | floated | 7.3°        |
 * | Stockholm               | floated | 5.9°        |
 *
 * The Vasa (1.55) does not ride it out: with her 0.3 m GM and flat
 * righting curve, the list's weight (about 18 t at 4 m off her centre
 * line, scaled by her 1,210 t) leans her past 15°, her open lower
 * gunports dip, and she sinks about 2 minutes after the weight is all
 * aboard (shown 1,021 s).
 *
 * "Just like the real wreck" (the default, `createStoryReplayRunner`)
 * copies her own run: every ship lists her 4.98° and is towed home.
 *
 * The Carnival Triumph in each other wreck (minutes after its first event):
 *
 * | Triumph in the wreck of | Outcome | Notes                                   |
 * | ----------------------- | ------- | --------------------------------------- |
 * | Titanic                 | sank    | gone at 189 min                         |
 * | Olympic                 | floated | the Hawke crash: reaches Cowes Roads    |
 * | Lusitania               | sank    | gone at 112 min                         |
 * | Empress of Ireland      | floated | floating steady, level                  |
 * | Edmund Fitzgerald       | floated | reaches Whitefish Bay                   |
 * | Carpathia               | sank    | gone at 177 min                         |
 * | Britannic               | floated | floating steady                         |
 * | Costa Concordia         | aground | on her side by Giglio, floating steady  |
 * | Poseidon                | sank    | turned over by the wave, gone at 14 min |
 * | American Heritage       | aground | on the 7.6 m floor at the wharf         |
 * | Normandie               | aground | on the mud at Pier 88, 23° at most      |
 * | Arizona                 | aground | settles on the harbour bottom, upright  |
 * | Endurance               | sank    | 67 min after the ice lets her go        |
 * | Andrea Doria            | floated | the Stockholm's blow: floating steady   |
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

/** Every other ship but the Vasa, who sinks in her days (her own test). */
const OTHERS = SHIP_IDS.filter((id) => id !== "triumph" && id !== "vasa");
const OTHER_WRECKS = WRECK_IDS.filter((id) => id !== "triumph");

const IN_HER_STORY: Record<Exclude<ShipId, "triumph" | "vasa">, number> = {
  titanic: 8.2,
  olympic: 8.2,
  lusitania: 8.6,
  empress: 5.6,
  storstad: 5.6,
  fitzgerald: 1.7,
  carpathia: 3.9,
  britannic: 10.4,
  concordia: 4.4,
  poseidon: 4.9,
  icon: 5.3,
  legend: 5.3,
  wonder: 5.2,
  heritage: 0.9,
  asphalt: 1.8,
  normandie: 3.4,
  arizona: 5.6,
  endurance: 5.1,
  doria: 7.3,
  stockholm: 5.9,
  elizabeth: 4.2,
  mary: 7.0,
  lexington: 4.2,
  felicity: 4.5,
  winterhaven: 3,
  tokio: 10.1,
  revenge: 3,
  arabia: 0.6,
  icecream: 2.4,
};

const SHE_IN: Record<Exclude<WreckId, "triumph">, Outcome> = {
  titanic: "sank",
  olympic: "floated",
  lusitania: "sank",
  empress: "floated",
  fitzgerald: "floated",
  carpathia: "sank",
  britannic: "floated",
  concordia: "aground",
  poseidon: "sank",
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
  winterhaven: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

const deg = (r: number) => (r * 180) / Math.PI;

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

describe("every ship in her days adrift (R13)", () => {
  it.each(OTHERS)(
    "the %s floats, lists a little and is towed to Mobile",
    (id) => {
      const { spec, tr } = run(id, "triumph");
      expect(spec.cause).toBe("adrift");
      expect(spec.realNight).toEqual([]);
      expect(tr.outcome).toBe("floated");
      const kinds = tr.events.map((e) => e.kind);
      expect(kinds).toEqual([
        "collision",
        "lights-out",
        "floating-steady",
        "sheltered",
      ]);
      expect(tr.events[3].t).toBe(TRIUMPH_SHELTER_T);
      const last = tr.frames[tr.frames.length - 1];
      for (const w of last.water) expect(w).toBe(0);
      // A modest list to starboard, never over.
      const roll = deg(last.bodies[0].roll);
      expect(roll).toBeGreaterThan(0.5);
      expect(roll).toBeLessThan(12);
      expect(roll).toBeCloseTo(
        IN_HER_STORY[id as Exclude<ShipId, "triumph" | "vasa">],
        0
      );
    },
    120_000
  );

  it("the Vasa lists past her open gunports and sinks", () => {
    const { spec, tr } = run("vasa", "triumph");
    expect(spec.cause).toBe("adrift");
    expect(spec.realNight).toEqual([]);
    expect(tr.outcome).toBe("sank");
    // After the list's weight is aboard (shown 900), through her ports.
    const under = tr.events.find((e) => e.kind === "forecastle-under");
    expect(under?.t).toBeGreaterThan(880);
    expect(tr.sankAtT).toBeGreaterThan(under!.t);
  }, 120_000);

  it.each(["titanic", "icon", "heritage"] as ShipId[])(
    "just like the real Carnival Triumph, the %s gets home",
    (host) => {
      const real = simulate(triumph, triumph.realNight);
      const runner = createStoryReplayRunner(
        specFor(host, "triumph"),
        SHIPS.triumph,
        createSimRunner
      );
      runner.advance(Infinity);
      const tr = runner.track();
      expect(tr.outcome).toBe("floated");
      expect(tr.events.map((e) => e.kind)).toEqual(
        real.events.map((e) => e.kind)
      );
      const last = tr.frames[tr.frames.length - 1];
      expect(deg(last.bodies[0].roll)).toBeCloseTo(
        deg(real.frames[real.frames.length - 1].bodies[0].roll),
        3
      );
      const w = endWords(tr, specFor(host, "triumph"), 0);
      expect(w.title).toBe(`The ${SHIPS[host].name} got home!`);
      expect(w.lines[1]).toMatch(
        /^Just like the real Carnival Triumph, she stayed afloat\. /
      );
    },
    120_000
  );
});

describe('"The fire never starts" with another ship in her story (R11)', () => {
  it.each(["titanic", "britannic", "icon", "heritage"] as ShipId[])(
    "the %s sails home upright and docks in Galveston",
    (id) => {
      const spec = fireNeverStartsSpec(specFor(id, "triumph"));
      const tr = simulate(spec, spec.realNight);
      expect(tr.outcome).toBe("floated");
      expect(tr.events.map((e) => e.kind)).toEqual([
        "collision",
        "floating-steady",
        "sheltered",
      ]);
      expect(tr.events[2].t).toBe(TRIUMPH_CALM_TIMES.shelter);
      // No bilge water lists her: she floats as she started (a hull's own
      // small lean, the Titanic's 1.4° to port, stays as it was).
      const first = tr.frames[0];
      const last = tr.frames[tr.frames.length - 1];
      expect(Math.abs(deg(last.bodies[0].roll))).toBeLessThan(2);
      expect(
        Math.abs(deg(last.bodies[0].roll - first.bodies[0].roll))
      ).toBeLessThan(0.1);
      expect(last.power).toBe(1);
      const w = endWords(tr, spec, 0);
      expect(w.title).toMatch(/^The .+ got home on time!$/);
    },
    120_000
  );
});

describe("the Carnival Triumph in every other wreck", () => {
  it.each(OTHER_WRECKS)(
    "she plays the %s's wreck to its end",
    (wreck) => {
      const { spec, tr } = run("triumph", wreck);
      expect(tr.outcome).toBe(SHE_IN[wreck as Exclude<WreckId, "triumph">]);
      // Her own fire, clock and list stay in her own story (a story with
      // a clock and a lights-out time of its own, the Endurance's, keeps
      // those).
      expect(spec.clockLapse).toBe(SHIPS[wreck].clockLapse);
      expect(spec.blackout?.atT).toBe(SHIPS[wreck].blackout?.atT);
      expect(spec.heel?.muster?.perDisplacement).toBeUndefined();
    },
    120_000
  );
});
