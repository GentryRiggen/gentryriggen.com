import {
  dawn,
  goOn,
  growAt,
  newYears,
  rewind,
  stepSession,
} from "../../session";
import { Player } from "../../__tests__/player";
import { YEARS } from "../floods";
import { newHad } from "../run";
import { SEEDS } from "../seeds";

/** A ring round a home, as a child draws one. */
const ring = (x: number, z: number) =>
  Array.from({ length: 25 }, (_, k) => {
    const a = (k / 24) * Math.PI * 2;
    return [x + Math.cos(a) * 3.4, z + Math.sin(a) * 3.4] as const;
  });

/**
 * It watches, rings round whatever got wet (in stone the third time), and lets
 * the same flood come again. It knows nothing else, and always lets them build
 * where it is most dangerous, or least.
 */
describe.each(SEEDS.map(({ seed }) => seed))("valley %i", (seed) => {
  it.each([
    ["by the river", 1],
    ["up the hill", -1],
  ])("can be kept dry for six years: %s", (_, sign) => {
    const s = newYears(newHad(seed));
    dawn(s);
    const p = new Player(s).hand(0.6);
    const years = s.years!;
    let idle = 0;
    for (let year = 1; year <= YEARS; year++) {
      const rung = new Map<object, number>();
      for (let go = 1; ; go++) {
        p.letItCome();
        p.waitFor(() => years.stage !== "flood", 60);
        if (years.got!.isDry) {
          if (go === 1) idle++;
          break;
        }
        expect([year, go]).not.toEqual([year, 9]);
        const wet = years.homes.filter((home) => home.isWet);
        rewind(s);
        stepSession(s);
        for (const home of wet) {
          const n = (rung.get(home) ?? 0) + 1;
          rung.set(home, n);
          p.stroke(n > 2 ? "stone" : "pile", ring(home.x, home.z), 30);
        }
      }
      goOn(s);
      if (year === YEARS) break;
      const { offers } = years;
      const risks = offers!.map((offer) => offer.risk * sign);
      growAt(s, risks.indexOf(Math.max(...risks)));
      stepSession(s);
    }
    expect(years.stage).toBe("end");
    // Most years have something to do in them, for whoever dares.
    if (sign > 0) expect(idle).toBeLessThanOrEqual(3);
  });
});
