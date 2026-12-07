import { arizona } from "@/lib/shipwreck/ships/arizona";
import { whatIfOpenings } from "@/lib/shipwreck/sim/run";
import {
  PASS_HALF_S,
  PLANES_PER_PASS,
  RAID_COUNTS,
  blastX,
  impacts,
  planeAt,
} from "../raidMath";

const bomb = arizona.bomb!;

describe("the air raid's maths", () => {
  it("flies each pass's three planes over her only around its time", () => {
    const out: [number, number, number, number] = [0, 0, 0, 0];
    const t = bomb.passes[1];
    expect(planeAt(bomb, 1, 0, t - PASS_HALF_S - 1, out)).toBe(false);
    expect(planeAt(bomb, 1, 0, t + PASS_HALF_S + 1, out)).toBe(false);
    expect(planeAt(bomb, 9, 0, t, out)).toBe(false);
    const at: number[][] = [];
    for (let j = 0; j < PLANES_PER_PASS; j += 1) {
      expect(planeAt(bomb, 1, j, t, out)).toBe(true);
      at.push([...out]);
    }
    // High over her middle, the wingmen apart from the leader.
    expect(Math.hypot(at[0][0], at[0][1])).toBeLessThan(60);
    for (const p of at) expect(p[2]).toBeGreaterThan(80);
    expect(
      Math.hypot(at[1][0] - at[2][0], at[1][1] - at[2][1])
    ).toBeGreaterThan(20);
  });

  it("drops the near misses in the water and the big bomb on turret 2", () => {
    const hits = impacts(arizona, arizona.realNight);
    expect(hits.filter((h) => !h.big)).toHaveLength(bomb.nearMisses.length);
    for (const h of hits.filter((h) => !h.big)) {
      expect(h.water).toBe(true);
      expect(Math.abs(h.y)).toBeGreaterThan(arizona.beam / 2);
    }
    const big = hits.find((h) => h.big)!;
    expect(big).toMatchObject({ t: bomb.hitT, x: bomb.hitX, water: false });
    expect(blastX(bomb, arizona.realNight)).not.toBeNull();
  });

  it("splashes the big bomb beside her when it misses (What if)", () => {
    const openings = whatIfOpenings(arizona, []);
    const big = impacts(arizona, openings).find((h) => h.big)!;
    expect(big.water).toBe(true);
    expect(Math.abs(big.y)).toBeGreaterThan(arizona.beam / 2);
    expect(blastX(bomb, openings)).toBeNull();
  });

  it("draws less at the lower tiers", () => {
    const keys = Object.keys(
      RAID_COUNTS.high
    ) as (keyof typeof RAID_COUNTS.high)[];
    for (const k of keys) {
      expect(RAID_COUNTS.medium[k]).toBeLessThan(RAID_COUNTS.high[k]);
      expect(RAID_COUNTS.low[k]).toBeLessThan(RAID_COUNTS.medium[k]);
    }
  });

  it("is nothing for a ship with no air raid", () => {
    expect(impacts({ ...arizona, bomb: undefined }, arizona.realNight)).toEqual(
      []
    );
  });
});
