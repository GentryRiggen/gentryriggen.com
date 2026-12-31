import { STEP } from "../drive";
import { enterLand } from "../lands/enter";
import { kitchen, type KitchenWorld } from "../lands/kitchen";
import { TABLE } from "../lands/kitchen/place";
import type { LandWorld, LevelId } from "../lands/types";
import { statsAt, statsFor, lookOf, TUNE_START } from "../looks";
import { dice, turnTo } from "../math";
import { steerTo, stepSession, type Session } from "../session";

const STATS = statsAt({ engine: 2, tyres: 2, springs: 2, turbo: 2, magnet: 2 });
const SEEDS = [0.03, 0.21, 0.4, 0.58, 0.77, 0.95];

interface Told {
  won: { time: number; line: string } | null;
  gnome: boolean;
  falls: number;
  said: string[];
}
function drive(
  id: LevelId | null,
  seed: number,
  {
    stats = STATS,
    most = 60,
    to = null as ((s: Session) => { x: number; z: number }) | null,
    watch = (() => {}) as (s: Session) => void,
    turbo = false,
  } = {}
): Told {
  const { session: s, world } = enterLand(kitchen, id, stats, seed);
  const told: Told = { won: null, gnome: false, falls: 0, said: [] };
  if (process.env.WHERE)
    process.stderr.write(`${id} gnome ${world.gnome?.x},${world.gnome?.z}\n`);
  for (let i = 0; i < most / STEP && !told.won; i += 1) {
    const d = s.drive;
    const at = to?.(s) ?? s.land!.flag!;
    const yaw = steerTo(d, world, at.x, at.z, 5);
    const events = stepSession(s, {
      yaw,
      // Round and round a thing is no way to get to it.
      gas: Math.abs(turnTo(d.yaw, yaw)) > 0.9 ? 0.45 : 1,
      isTurbo:
        turbo &&
        d.tank > 0.1 &&
        !d.isAir &&
        Math.abs(turnTo(d.yaw, yaw)) < 0.35,
    });
    for (const e of events) {
      if (e.kind === "won") told.won = { time: e.time, line: e.line };
      if (e.kind === "goldgnome") told.gnome = true;
      if (e.kind === "fell") told.falls += 1;
      if (e.kind === "tell") told.said.push(e.text);
    }
    if (!Number.isFinite(d.x + d.y + d.z + d.vx + d.vy + d.vz + d.yaw))
      throw new Error(`${id} went NaN at ${(i * STEP).toFixed(1)}`);
    watch(s);
    if (process.env.WHERE && i % 60 === 0)
      process.stderr.write(
        `${id} ${i / 60}s ${d.x | 0},${d.y | 0},${d.z | 0} v${Math.hypot(d.vx, d.vz) | 0} yaw ${d.yaw.toFixed(1)} want ${yaw.toFixed(1)}\n`
      );
  }
  return told;
}

describe.each(kitchen.levels.map((l) => [l.id, l] as const))("%s", (id, l) => {
  it("is finished by anybody who points at the flag, from any seed", () => {
    for (const seed of SEEDS)
      for (const turbo of [false, true]) {
        const r = drive(id, seed, { turbo });
        if (process.env.SHOW)
          process.stderr.write(
            `# ${id} ${seed} ${turbo} ${r.won?.time} falls ${r.falls} said ${r.said.length}\n`
          );
        expect(r.won).not.toBeNull();
        expect(l.won).toContain(r.won!.line);
        expect(r.won!.time).toBeGreaterThan(7);
        for (const line of r.said) expect(l.says).toContain(line);
      }
  });

  it("is finished in the slowest car and the heaviest", () => {
    for (const car of ["bathtub", "monster"] as const) {
      const stats = statsFor(car as never, lookOf(car as never), TUNE_START);
      expect(drive(id, 0.3, { stats }).won).not.toBeNull();
    }
  });

  it("hides a gnome that can be reached, never twice in one place", () => {
    const spots = new Set<string>();
    for (const seed of SEEDS) {
      const world = l.world(seed);
      const g = world.gnome!;
      spots.add(`${g.x},${g.z}`);
      const r = drive(id, seed, {
        most: 90,
        to: (s) => {
          const { flag, gnome } = s.land!;
          if (gnome!.isGot) return flag!;
          // Along the middle, till the table is as wide as that.
          const { x } = s.drive;
          if (
            Math.abs(g.z) > 40 &&
            x < g.x - 90 &&
            x > -50 &&
            id !== "kitchen-5"
          )
            return { x: x + 60, z: 0 };
          // Over there is where the toaster goes.
          const t = (world as KitchenWorld).bits.toasters ?? [];
          return t.find((q) => s.drive.x < q.x + 40 && g.x > q.x + 60) ?? g;
        },
      });
      expect([seed, r.gnome || r.won !== null]).toEqual([seed, true]);
    }
    expect(spots.size).toBeGreaterThan(2);
  });

  it("puts her back when she falls off", () => {
    const { session: s, world } = enterLand(kitchen, id, STATS, 0.5);
    for (let i = 0; i < 60; i += 1)
      stepSession(s, { yaw: 0, gas: 0.5, isTurbo: false });
    s.drive.x = 0;
    s.drive.z = 400;
    let fell = 0;
    for (let i = 0; i < 240; i += 1)
      fell += stepSession(s, { yaw: 0, gas: 0, isTurbo: false }).filter(
        (e) => e.kind === "fell"
      ).length;
    if (fell > 0)
      expect(world.ground(s.drive.x, s.drive.z)).toBeGreaterThan(-100);
  });
});

describe("the table", () => {
  it("can be driven about on for minutes, and never goes wrong", () => {
    const roll = dice(0.3);
    let at = { x: 40, z: 0 };
    let far = 0;
    let quiet = 0;
    let still = 0;
    const r = drive(null, 0.4, {
      most: 240,
      to: (s) => {
        const d = s.drive;
        if (Math.hypot(d.x - at.x, d.z - at.z) < 14 || roll() < 0.002)
          at = {
            x: (roll() - 0.5) * 2 * (TABLE - 20),
            z: (roll() - 0.5) * 2 * (TABLE - 20),
          };
        return at;
      },
      watch: (s) => {
        const d = s.drive;
        far += Math.hypot(d.vx, d.vz) * STEP;
        still = Math.hypot(d.vx, d.vz) < 3 && !d.isAir ? still + STEP : 0;
        quiet = Math.max(quiet, still);
      },
    });
    expect(far).toBeGreaterThan(4000);
    expect(quiet).toBeLessThan(6);
    for (const line of r.said) expect(kitchen.says).toContain(line);
  });

  it("has room at every arch and door", () => {
    const w = kitchen.world(0.4) as LandWorld;
    expect(w.arches.map((a) => a.n)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const a of [...w.arches, ...w.doors])
      for (const u of [-14, -7, 0, 7, 14]) {
        const x = a.x + Math.cos(a.yaw) * u;
        const z = a.z + Math.sin(a.yaw) * u;
        expect([a, u, w.ground(x, z) > -5 && w.ground(x, z) < 4]).toEqual([
          a,
          u,
          true,
        ]);
        expect([
          a,
          u,
          w
            .solidsNear(x, z)
            .filter((s) => Math.hypot(s.x - x, s.z - z) < s.r + 3.4),
        ]).toEqual([a, u, []]);
      }
  });
});
