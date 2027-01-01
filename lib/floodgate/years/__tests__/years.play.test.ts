import {
  carryBridge,
  dawn,
  dropBridge,
  goOn,
  growAt,
  newYears,
  rewind,
  stepSession,
} from "../../session";
import { Player } from "../../__tests__/player";
import type { YearWant } from "../../types";
import { YEARS } from "../floods";
import { makeLand } from "../land";
import { newHad } from "../run";
import { SEEDS } from "../seeds";

/** A ring round a home, as a child draws one. */
const ring = (x: number, z: number) =>
  Array.from({ length: 25 }, (_, k) => {
    const a = (k / 24) * Math.PI * 2;
    return [x + Math.cos(a) * 3.4, z + Math.sin(a) * 3.4] as const;
  });
/** Where else it leads the water off from, or puts the bridge, each time. */
const UP = [12, 18, 6, 26, 9, 15];
const OVER = [34, 42, 26, 8, -3, 50];
const MOST_GOES = 9;

/**
 * It watches; rings round whatever got wet (in stone the third time), draws one
 * plain ditch from the river to whoever still wants it (two for the mill), and
 * lets the same flood come again. It knows nothing else.
 */
describe.each(SEEDS.map(({ seed }) => seed))("valley %i", (seed) => {
  it.each([
    ["who wants the river", () => true],
    ["whoever, by turns", (year: number) => year % 2 === 1],
  ])("six years are for anybody: %s", (_, wantsWater) => {
    const { riverX } = makeLand(seed);
    const s = newYears(newHad(seed));
    dawn(s);
    const p = new Player(s).hand(0.7);
    const years = s.years!;
    const from = (z: number) => [riverX(z), z] as const;
    const bring = ({ id, x, z }: YearWant, n: number) => {
      if (id === "bridge") {
        const at = OVER[n % OVER.length];
        carryBridge(s, riverX(at), at);
        dropBridge(s);
        stepSession(s);
        return;
      }
      const top = from(Math.max(-7, z - UP[n % UP.length]));
      if (id !== "wheel") return p.stroke("dig", [top, [x, z]], 30);
      p.stroke("dig", [top, [x, z - 3]], 30);
      p.stroke("dig", [[x, z + 3], from(Math.min(60, z + 12))], 30);
    };
    let idle = 0;
    for (let year = 1; year <= YEARS; year++) {
      const rung = new Map<object, number>();
      const led = new Map<object, number>();
      const again = (map: Map<object, number>, of: object) => {
        const n = (map.get(of) ?? 0) + 1;
        map.set(of, n);
        return n;
      };
      for (let go = 1; go <= MOST_GOES; go++) {
        p.letItCome();
        p.waitFor(() => years.stage !== "flood", 60);
        const wet = years.homes.filter((home) => home.isWet);
        const unmet = years.wants.filter((want) => !want.isMet);
        if (!wet.length && !unmet.length) {
          if (go === 1) idle++;
          break;
        }
        if (go === MOST_GOES) break;
        rewind(s);
        stepSession(s);
        for (const want of unmet) bring(want, again(led, want) - 1);
        for (const home of wet)
          p.stroke(
            again(rung, home) > 2 ? "stone" : "pile",
            ring(home.x, home.z),
            30
          );
      }
      // Dry, or mopped up: nobody is ever stuck.
      expect(goOn(s)).toBe(true);
      if (year === YEARS) break;
      const offers = years.offers!;
      const at = offers.findIndex((o) => !!o.want === wantsWater(year));
      growAt(s, Math.max(0, at));
      stepSession(s);
    }
    expect(years.stage).toBe("end");
    // Most years it is all done in the end.
    expect(years.past.filter((n) => n > 1).length).toBeGreaterThanOrEqual(3);
    // And what was built last year hardly ever does for this one.
    expect(idle).toBeLessThanOrEqual(2);
  });
});
