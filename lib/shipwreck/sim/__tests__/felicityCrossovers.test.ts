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
 * The Felicity Ace in every other wreck, and every other ship in her two
 * weeks (a sims-lane test; the sim README, "The Felicity Ace's
 * crossovers").
 *
 * In another wreck her car decks, open from end to end 3.2 m over her
 * waterline, are what sinks her: a story that floods two of her lower
 * holds puts her freeboard deck under and she goes; the ones that flood
 * one space, or none, leave her afloat.
 *
 * In her story another ship takes the same cooling water and the same four
 * openings just over her own waterline. Most carry their bulkheads or
 * their sides high enough to float on with a small list; the Stockholm,
 * the Poseidon, the Icon-class sisters and the American Heritage do not.
 */

type Outcome = "floated" | "sank" | "aground" | "capsized";

const HER_IN: Record<Exclude<WreckId, "felicity">, Outcome> = {
  titanic: "sank",
  // The run ends at the story's shelter, 38 degrees over and still
  // filling: afloat by the story's rule, and only just.
  olympic: "floated",
  lusitania: "sank",
  empress: "floated",
  fitzgerald: "sank",
  carpathia: "sank",
  britannic: "sank",
  concordia: "sank",
  poseidon: "sank",
  triumph: "floated",
  heritage: "aground",
  normandie: "floated",
  arizona: "aground",
  endurance: "sank",
  doria: "sank",
  elizabeth: "floated",
  mary: "floated",
  vasa: "floated",
  lexington: "sank",
  winterhaven: "sank",
  tokio: "floated",
  revenge: "aground",
  arabia: "floated",
  icecream: "sank",
};

const IN_HER_STORY: Record<Exclude<ShipId, "felicity">, Outcome> = {
  titanic: "floated",
  olympic: "floated",
  lusitania: "floated",
  empress: "floated",
  storstad: "floated",
  fitzgerald: "floated",
  carpathia: "floated",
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
  arizona: "floated",
  endurance: "floated",
  doria: "floated",
  stockholm: "sank",
  elizabeth: "floated",
  mary: "floated",
  vasa: "floated",
  lexington: "floated",
  winterhaven: "floated",
  tokio: "floated",
  revenge: "floated",
  arabia: "floated",
  icecream: "floated",
};

function play(ship: ShipId, wreck: WreckId) {
  const spec = specFor(ship, wreck);
  const tr = simulate(spec, spec.realNight);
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

describe("the Felicity Ace in every other wreck", () => {
  it.each(WRECK_IDS.filter((id) => id !== "felicity"))(
    "the Felicity Ace in the %s's wreck plays to its end",
    (wreck) => {
      const { spec, tr } = play("felicity", wreck);
      expect(tr.outcome).toBe(HER_IN[wreck as Exclude<WreckId, "felicity">]);
      // Her own tow, openings and clock stay in her own story.
      expect(spec.calmTow).toBeUndefined();
      expect(spec.realNight.some((o) => o.from === "sea")).toBe(false);
      expect(spec.clockLapse).toBe(SHIPS[wreck].clockLapse);
    },
    300_000
  );
});

describe("every other ship in her story", () => {
  const her = SHIPS.felicity;

  it.each(SHIP_IDS.filter((id) => id !== "felicity"))(
    "the %s off the Azores",
    (ship) => {
      const { spec, tr } = play(ship, "felicity");
      expect(spec.cause).toBe("carfire");
      expect(spec.clockLapse).toBe(her.clockLapse);
      expect(spec.calmTow).toBe(her.calmTow);
      expect(spec.realNight.filter((o) => o.from === "sea")).toHaveLength(4);
      expect(spec.hoses?.map((h) => h.id)).toEqual(["salvage-tugs"]);
      expect(tr.outcome).toBe(
        IN_HER_STORY[ship as Exclude<ShipId, "felicity">]
      );
    },
    300_000
  );

  it("just like the real Felicity Ace, the Titanic sinks when she did", () => {
    const real = simulate(her, her.realNight);
    const runner = createStoryReplayRunner(
      specFor("titanic", "felicity"),
      her,
      createSimRunner
    );
    runner.advance(Infinity);
    const tr = runner.track();
    expect(tr.outcome).toBe(real.outcome);
    expect(tr.sankAtT).toBe(real.sankAtT);
  }, 300_000);
});
