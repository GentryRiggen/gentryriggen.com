import {
  SHIPS,
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { createSimRunner, simulate } from "../run";
import { createStoryReplayRunner } from "../storyReplay";

/**
 * The Vasa in every other wreck, and every other ship in her afternoon
 * (a sims-lane test).
 *
 * She is one open hold from stem to stern with a GM of 0.3 m: any hole
 * sinks her (the harbour and river stories set her on their floors), the
 * Poseidon's wave and the Queen Mary's blow roll her past her beam ends,
 * and the Carnival Triumph's list weight leans her past her open gunports.
 *
 * In her afternoon another ship sets no sails: the story's wind blows on
 * her own side and upperworks (the hull's share of the Vasa's windage,
 * scaled by hers, at her own lever), gusts and all. Every steel ship
 * leans a degree or two and sails on to the shelter.
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<Exclude<WreckId, "vasa">, Outcome> = {
  titanic: "sank",
  olympic: "sank",
  lusitania: "sank",
  empress: "sank",
  fitzgerald: "sank",
  carpathia: "sank",
  britannic: "sank",
  concordia: "sank",
  poseidon: "sank",
  triumph: "sank",
  heritage: "aground",
  normandie: "aground",
  arizona: "aground",
  endurance: "sank",
  doria: "sank",
  elizabeth: "aground",
  mary: "sank",
  lexington: "sank",
  felicity: "floated",
  winterhaven: "sank",
  tokio: "sank",
  revenge: "aground",
  arabia: "aground",
  icecream: "sank",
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

describe("the Vasa in every other wreck", () => {
  it.each(WRECK_IDS.filter((id) => id !== "vasa"))(
    "the Vasa in the %s's wreck plays to its end",
    (wreck) => {
      const { spec, tr } = play("vasa", wreck);
      expect(tr.outcome).toBe(HER_IN[wreck as Exclude<WreckId, "vasa">]);
      // Her extra ballast is hers (a What if only), never stowed here.
      expect(spec.ballast).toEqual(SHIPS.vasa.ballast);
      expect(spec.displacementT).toBe(SHIPS.vasa.displacementT);
    },
    300_000
  );
});

describe("every other ship in her afternoon", () => {
  const story = SHIPS.vasa.heel!.wind!;

  it.each(SHIP_IDS.filter((id) => id !== "vasa"))(
    "the %s sails on through the gusts",
    (ship) => {
      const { spec, tr } = play(ship, "vasa");
      expect(spec.cause).toBe("gust");
      expect(spec.realNight).toEqual([]);
      expect(tr.outcome).toBe("floated");
      expect(tr.events.map((e) => e.kind)).toEqual(["collision", "sheltered"]);
      // The story's gusts and heeled power, without the Vasa's sails.
      const w = spec.heel!.wind!;
      expect(w.gusts).toEqual(story.gusts);
      expect(w.heelPower).toBe(story.heelPower);
      expect(w.sails).toBeUndefined();
      expect(w.areaM2).toBeGreaterThan(0);
      // A degree or two at most: steel ships, a light wind.
      for (const f of tr.frames) expect(Math.abs(f.listDeg)).toBeLessThan(3);
    },
    120_000
  );

  it("just like the real Vasa, the Titanic sinks when she did", () => {
    const real = simulate(SHIPS.vasa, SHIPS.vasa.realNight);
    const runner = createStoryReplayRunner(
      specFor("titanic", "vasa"),
      SHIPS.vasa,
      createSimRunner
    );
    runner.advance(Infinity);
    const tr = runner.track();
    expect(tr.outcome).toBe(real.outcome);
    expect(tr.sankAtT).toBe(real.sankAtT);
  });
});
