import {
  SHIPS,
  SHIP_IDS,
  WRECK_IDS,
  specFor,
  type ShipId,
  type WreckId,
} from "../../ships";
import { storyClockS } from "../../ships/clockLapse";
import { createSimRunner, simulate } from "../run";
import { createStoryReplayRunner } from "../storyReplay";

/**
 * The Lexington in every other wreck, and every other ship in her day
 * (a sims-lane test; the sim README, "The Lexington's crossovers").
 *
 * In another wreck she is a big, stiff ship with a deep side protection:
 * most stories' holes leave her afloat; the Carpathia's three torpedoes,
 * the Poseidon's wave and the Endurance's ice sink her, and the harbour
 * stories set her on their floors.
 *
 * In her day another ship takes the story's two aerial torpedoes (moved
 * to the same places along her), its blasts' one hull opening, and the
 * escort's three torpedoes at evening; the oil the Lexington's crew moved
 * to level her was hers, so another ship moves none (`muster.ownList`),
 * and the bulkheads the blasts tore were hers too (no `damage` doors).
 * The smaller ships sink to the aerial torpedoes; the big liners last the
 * afternoon and sink to the escort's.
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<Exclude<WreckId, "lexington">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "floated",
  empress: "floated",
  fitzgerald: "floated",
  // Her bulkheads to her hangar deck (as built, 1.62): the three torpedoes
  // flood one space and her port wings, and she floats on.
  carpathia: "floated",
  britannic: "floated",
  concordia: "floated",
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
  felicity: "floated",
  winterhaven: "floated",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

const IN_HER_DAY: Record<Exclude<ShipId, "lexington">, Outcome> = {
  titanic: "sank",
  olympic: "sank",
  lusitania: "sank",
  empress: "sank",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "sank",
  britannic: "floated",
  concordia: "floated",
  poseidon: "sank",
  triumph: "floated",
  icon: "sank",
  legend: "sank",
  wonder: "floated",
  heritage: "sank",
  asphalt: "floated",
  normandie: "floated",
  arizona: "sank",
  endurance: "sank",
  doria: "sank",
  stockholm: "sank",
  elizabeth: "floated",
  mary: "sank",
  vasa: "sank",
  felicity: "sank",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "sank",
  arabia: "sank",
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

describe("the Lexington in every other wreck", () => {
  it.each(WRECK_IDS.filter((id) => id !== "lexington"))(
    "the Lexington in the %s's wreck plays to its end",
    (wreck) => {
      const { spec, tr } = play("lexington", wreck);
      expect(tr.outcome).toBe(HER_IN[wreck as Exclude<WreckId, "lexington">]);
      // Her own day's tears and oil stay hers.
      expect(spec.doors?.some((d) => d.kind === "damage") ?? false).toBe(false);
      expect(spec.heel?.muster?.ownList).toBeUndefined();
      expect(spec.airstrike).toBeUndefined();
    },
    300_000
  );
});

describe("every other ship in her day", () => {
  const her = SHIPS.lexington;
  const clock = (t: number) => storyClockS(her, t) + her.clockStartS;

  it.each(SHIP_IDS.filter((id) => id !== "lexington"))(
    "the %s in the Coral Sea",
    (ship) => {
      const { spec, tr } = play(ship, "lexington");
      expect(spec.cause).toBe("airstrike");
      expect(spec.airstrike).toBe(her.airstrike);
      expect(spec.heel?.muster).toBeUndefined();
      expect(spec.doors?.some((d) => d.kind === "damage") ?? false).toBe(false);
      expect(spec.realNight.filter((o) => o.from === "torpedo").length).toBe(2);
      expect(tr.outcome).toBe(IN_HER_DAY[ship as Exclude<ShipId, "lexington">]);
      // A ship that floats sees her whole day, to midnight.
      if (tr.outcome === "floated")
        expect(Math.abs(clock(tr.endT) - 24 * 3600)).toBeLessThan(120);
    },
    300_000
  );

  it("just like the real Lexington, the Titanic sinks when she did", () => {
    const real = simulate(her, her.realNight);
    const runner = createStoryReplayRunner(
      specFor("titanic", "lexington"),
      her,
      createSimRunner
    );
    runner.advance(Infinity);
    const tr = runner.track();
    expect(tr.outcome).toBe(real.outcome);
    expect(tr.sankAtT).toBe(real.sankAtT);
  }, 300_000);
});
