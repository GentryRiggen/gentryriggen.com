import { arizona } from "../../ships";
import { simulate, whatIfOpenings, whatIfRealIds } from "../run";

/**
 * The Arizona's morning (spec R4–R6, R12): the big bomb by turret 2 sets
 * off her forward magazine and she settles upright on the harbour bottom
 * in about nine minutes; with the big bomb missing she floats at her
 * berth. A sims-lane test (jest.sims.js).
 */

const at = (kind: string, tr: ReturnType<typeof simulate>) =>
  tr.events.find((e) => e.kind === kind)?.t ?? null;

describe("the Arizona's morning", () => {
  const real = simulate(arizona, arizona.realNight);

  it("the big bomb sets off her magazine, and she settles upright", () => {
    expect(at("torpedo-hit", real)).toBe(arizona.bomb!.hitT);
    expect(at("explosion", real)).toBe(arizona.bomb!.blastT);
    expect(real.outcome).toBe("aground");
    for (const f of real.frames) {
      expect(Math.abs(f.listDeg)).toBeLessThan(10);
      for (const b of f.bodies)
        for (const v of [b.z, b.roll, b.pitch])
          expect(Number.isFinite(v)).toBe(true);
    }
    expect(real.events.some((e) => e.kind === "capsized")).toBe(false);
  });

  it("is on the bottom 7 to 11 minutes after the big bomb", () => {
    const stern = at("stern-lands", real);
    expect(stern).not.toBeNull();
    const after = (stern! - arizona.bomb!.hitT) / 60;
    expect(after).toBeGreaterThan(7);
    expect(after).toBeLessThan(11);
  });

  it("the big bomb's real spot is her turret 2 magazine", () => {
    expect(whatIfRealIds(arizona)).toEqual(["mag2"]);
  });

  it("What if the big bomb misses: she floats at her berth", () => {
    const tr = simulate(arizona, whatIfOpenings(arizona, []));
    expect(tr.outcome).toBe("floated");
    expect(tr.events.some((e) => e.kind === "explosion")).toBe(false);
  });
});
