import { normandie } from "../ships/normandie";
import { simulate, whatIfOpenings } from "../sim/run";
import {
  FIRE_ROLLED_TITLE,
  FIRE_UPRIGHT_TITLE,
  captionContext,
  captionEventsBetween,
  captionText,
  endWords,
} from "../story";

/**
 * The Normandie's end card and captions on her real runs (R10, R12, R17):
 * the words follow the run, never the choices. Real runs take about 16 s
 * each: a sims-lane test (jest.sims.js).
 */

jest.setTimeout(120_000);

const run = (opts: Parameters<typeof simulate>[2]) =>
  simulate(normandie, whatIfOpenings(normandie, []), opts);

describe("the Normandie's ends, on her real runs", () => {
  it("her real night: she rolled over at the pier, with every caption kind", () => {
    const tr = simulate(normandie, normandie.realNight, {
      fireWater: "real",
      seaCocks: false,
    });
    const end = endWords(tr, normandie, 0, { fireWater: "real" });
    expect(end.title).toBe(FIRE_ROLLED_TITLE);
    const fire = { water: "real" as const, seaCocks: false };
    const said = captionEventsBetween(tr, normandie, -1, tr.endT)
      .map((e) =>
        captionText(e, normandie, {
          ...captionContext(tr, e.t, e),
          fire,
        })
      )
      .filter((t): t is string => t !== null);
    expect(said[0]).toMatch(/^Sparks from a worker's tool/);
    expect(said).toContain(
      "In the night, she rolls over onto her side in the mud!"
    );
    for (const t of said) expect(t).not.toMatch(/\bsank\b|\bsink/i);
  });

  it("her sea cocks open: she sat down on the river bottom, upright", () => {
    const tr = run({ seaCocks: true });
    const end = endWords(tr, normandie, 0, { seaCocks: true });
    expect(end.title).toBe(FIRE_UPRIGHT_TITLE);
  });

  it("a little water: she stayed upright at the pier", () => {
    const tr = run({ fireWater: "little" });
    const end = endWords(tr, normandie, 0, { fireWater: "little" });
    expect(end.title).toBe("She stayed upright at the pier!");
  });
});
