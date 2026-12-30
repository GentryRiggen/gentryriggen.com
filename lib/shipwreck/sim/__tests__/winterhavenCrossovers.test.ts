import { SHIPS, SHIP_IDS, WRECK_IDS, specFor } from "../../ships";
import { leaksPluggedSpec } from "../../ships/leaksPlugged";
import { lakeDepthFor, leakScaleFor } from "../../ships/quarry";
import type { ShipId, WreckId } from "../../ships/types";
import { createSimRunner, simulate } from "../run";
import { createStoryReplayRunner } from "../storyReplay";
import type { SimTrack } from "../track";

/**
 * The $1 Yacht in every other wreck, and every other ship in her quarry (a
 * sims-lane test). She is 22 t where the next smallest ship is 350 t: each
 * run plays to its end with no NaN and nothing thrown about, and each fate
 * is recorded (a regression net).
 *
 * In the others' wrecks their holes swallow her: she sinks in all but the
 * quiet ones (the Triumph's days adrift, the Felicity Ace's, the Queen
 * Mary's wave, which she rides like a cork, and the Vasa's gusts: she has
 * no sails). In her quarry the lake is as much deeper as the guest is
 * longer, the leaks grow with the guest's skin, and a guest leaks all over
 * (`quarry.ts`): every one of them sinks, even the Titanic.
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<Exclude<WreckId, "winterhaven">, Outcome> = {
  titanic: "sank",
  olympic: "sank",
  lusitania: "sank",
  empress: "sank",
  fitzgerald: "sank",
  carpathia: "sank",
  britannic: "sank",
  concordia: "sank",
  poseidon: "sank",
  triumph: "floated",
  heritage: "sank",
  normandie: "sank",
  arizona: "sank",
  endurance: "sank",
  doria: "sank",
  elizabeth: "sank",
  mary: "floated",
  vasa: "floated",
  lexington: "sank",
  felicity: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "aground",
  icecream: "sank",
};

const her = SHIPS.winterhaven;

function expectFinite(tr: SimTrack): void {
  expect(tr.frames.length).toBeGreaterThan(10);
  for (const f of tr.frames) {
    expect(Number.isFinite(f.waterAboardT)).toBe(true);
    for (const b of f.bodies)
      for (const v of [b.x, b.y, b.z, b.roll, b.pitch, b.yaw])
        expect(Number.isFinite(v)).toBe(true);
  }
}

/** The most her height (her own, m) changes between two frames, over what
 *  falling `mS` metres a shown second would. */
function worstJump(tr: SimTrack, mS: number): number {
  let worst = 0;
  for (let i = 1; i < tr.frames.length; i += 1) {
    const a = tr.frames[i - 1];
    const b = tr.frames[i];
    const dz = Math.abs(b.bodies[0].z - a.bodies[0].z);
    worst = Math.max(worst, dz - mS * (b.t - a.t));
  }
  return worst;
}

function play(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight);
  expectFinite(tr);
  if (tr.outcome === "sank") expect(tr.sankAtT).not.toBeNull();
  return { spec, tr };
}

function replay(ship: ShipId, wreck: WreckId): SimTrack {
  const runner = createStoryReplayRunner(
    specFor(ship, wreck),
    SHIPS[wreck],
    createSimRunner
  );
  runner.advance(Infinity);
  return runner.track();
}

describe("the $1 Yacht in every other wreck", () => {
  it.each(WRECK_IDS.filter((id) => id !== "winterhaven"))(
    "in the %s's wreck plays to its end, never thrown about",
    (wreck) => {
      const { spec, tr } = play("winterhaven", wreck);
      expect(tr.outcome).toBe(HER_IN[wreck as Exclude<WreckId, "winterhaven">]);
      // Her fine step goes with her; her plugs, lake and leaks do not.
      expect(spec.smallCraft).toBe(her.smallCraft);
      expect(spec.seaDepthM).toBe(SHIPS[wreck].seaDepthM);
      expect(leaksPluggedSpec(spec)).toBe(spec);
      // She never leaps out of the water (the Poseidon's wave is 27 m).
      for (const f of tr.frames) expect(f.bodies[0].z).toBeLessThan(4);
    },
    300_000
  );
});

describe("every other ship in her quarry", () => {
  it.each(SHIP_IDS.filter((id) => id !== "winterhaven"))(
    "the %s in the quarry",
    (ship) => {
      const { spec, tr } = play(ship, "winterhaven");
      expect(spec.cause).toBe("leaky");
      expect(spec.seaDepthM).toBe(lakeDepthFor(SHIPS[ship], her));
      expect(spec.seaDepthM).toBeGreaterThan(her.seaDepthM);
      // The yacht's own leaks, grown with her skin, then one everywhere else.
      const leaks = (list: typeof spec.realNight) =>
        list.reduce((sum, o) => sum + o.areaM2, 0);
      const n = her.realNight.length;
      expect(
        leaks(spec.realNight.slice(0, n)) / leaks(her.realNight)
      ).toBeCloseTo(leakScaleFor(SHIPS[ship], her), 6);
      const leaky = new Set(spec.realNight.map((o) => o.compartmentId));
      for (const r of [...spec.compartments, ...spec.superstructure])
        expect(leaky.has(r.id!)).toBe(true);
      // Every guest sinks, in no more than a child will wait for.
      expect(tr.outcome).toBe("sank");
      expect(tr.sankAtT!).toBeLessThan(20 * 60);
    },
    300_000
  );

  it.each(["titanic", "heritage", "elizabeth", "icon", "vasa"] as const)(
    "plugged, the %s floats dry",
    (ship) => {
      const spec = leaksPluggedSpec(specFor(ship, "winterhaven"));
      const tr = simulate(spec, spec.realNight);
      expect(tr.outcome).toBe("floated");
      expect(tr.frames[tr.frames.length - 1].waterAboardT).toBe(0);
    },
    300_000
  );
});

describe("just like", () => {
  it("a guest sinks when she did, onto the floor of the bigger lake", () => {
    const real = simulate(her, her.realNight);
    for (const ship of ["titanic", "endurance"] as const) {
      const tr = replay(ship, "winterhaven");
      expectFinite(tr);
      expect(tr.outcome).toBe("sank");
      expect(tr.sankAtT).toBe(real.sankAtT);
      const depth = specFor(ship, "winterhaven").seaDepthM;
      const rest = tr.frames[tr.frames.length - 1].bodies[0].z;
      expect(Math.abs(rest + depth)).toBeLessThan(0.05 * depth);
    }
  });

  // A liner's middle goes up and down tens of metres with her ends at the
  // surface: the yacht stays by the surface, then falls at a boat's pace.
  it.each(["lusitania", "britannic", "fitzgerald", "vasa"] as const)(
    "she goes as the %s did, with no leap to the floor",
    (wreck) => {
      const story = SHIPS[wreck];
      const real = simulate(story, story.realNight);
      const tr = replay("winterhaven", wreck);
      expectFinite(tr);
      expect(tr.outcome).toBe(real.outcome);
      expect(tr.sankAtT).toBe(real.sankAtT);
      for (const f of tr.frames) expect(f.bodies[0].z).toBeLessThan(1);
      // 5 m a second, or twice the story ship's own fall.
      expect(worstJump(tr, 5)).toBeLessThan(2 * worstJump(real, 2.5) + 0.1);
      const rest = tr.frames[tr.frames.length - 1].bodies[0].z;
      expect(Math.abs(rest + story.seaDepthM)).toBeLessThan(6);
    },
    300_000
  );
});
