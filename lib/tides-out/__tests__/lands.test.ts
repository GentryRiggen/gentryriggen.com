import { STEP, type Stats } from "../drive";
import {
  flagsIn,
  isLandOpen,
  LAND_IDS,
  LAND_LINES,
  LANDS,
  LEVEL_IDS,
  nextLevel,
  type Land,
  type LandWorld,
  type Level,
} from "../lands";
import { enterLand, standBy } from "../lands/enter";
import { newProgress, statsOf } from "../progress";
import { stepSession, type Session, type SessionEvent } from "../session";

const STATS: Stats = statsOf(newProgress());

/** Drives at the flag, or wherever the level says, till she has it. */
function play(land: Land, level: Level, seed: number, most = 60) {
  const { world, session: s } = enterLand(land, level.id, STATS, seed);
  const events: SessionEvent[] = [];
  let t = 0;
  while (t < most && s.land!.wonT < 0) {
    const q = s.land!;
    const { drive: d } = s;
    const to = level.bot?.({ q, d, world }) ?? {
      x: q.flag!.x,
      z: q.flag!.z,
    };
    const {
      gas = 1,
      isHonk = false,
      isTurbo = false,
    } = {
      ...{ gas: undefined, isHonk: undefined, isTurbo: undefined },
      ...to,
    } as { gas?: number; isHonk?: boolean; isTurbo?: boolean };
    events.push(
      ...stepSession(s, {
        yaw: Math.atan2(to.z - d.z, to.x - d.x),
        gas,
        isTurbo,
        isPing: isHonk,
      })
    );
    t += STEP;
    if (![d.x, d.y, d.z, d.vx, d.vy, d.vz].every(Number.isFinite))
      throw new Error(`${level.id} lost her at ${t}`);
  }
  return { s, world, t, events };
}
const run = (s: Session, seconds: number, gas = 0, yaw = 0) => {
  const events: SessionEvent[] = [];
  for (let t = 0; t < seconds; t += STEP)
    events.push(...stepSession(s, { yaw, gas, isTurbo: false, isPing: false }));
  return events;
};

describe.each(LANDS)("$name", (land) => {
  it("has six levels, each with a joke at both ends", () => {
    expect(land.levels.map((l) => l.id)).toEqual(
      LEVEL_IDS.filter((id) => id.startsWith(land.id))
    );
    for (const l of land.levels) {
      expect(l.name.length).toBeLessThan(26);
      expect(l.won.length).toBeGreaterThan(0);
      expect(l.quick).toBeGreaterThan(5);
    }
  });

  it.each(land.levels)("$id can be won, from any seed", (level) => {
    const times = [1, 2, 3, 4, 5, 6].map((seed) => {
      const { s, t, events } = play(land, level, seed / 7);
      expect(s.land!.wonT).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThan(60);
      expect(events.filter((e) => e.kind === "won")).toHaveLength(1);
      for (const e of events)
        if (e.kind === "tell") expect(LAND_LINES).toContain(e.text);
      // The party goes on a while, and nothing breaks.
      run(s, 4);
      expect(Number.isFinite(s.drive.y)).toBe(true);
      return t;
    });
    if (process.env.TIMES)
      console.log(level.id, times.map((t) => t.toFixed(1)).join(" "));
  });

  it.each(land.levels)("$id hides its gnome somewhere else each time", (l) => {
    const spots = new Set<string>();
    for (let seed = 1; seed <= 8; seed += 1) {
      const { world, session: s } = enterLand(land, l.id, STATS, seed / 9);
      run(s, 0.1);
      const { gnome } = s.land!;
      expect(gnome).not.toBeNull();
      const { x, y, z } = gnome!;
      spots.add(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
      if (l.id === "moon-2") continue;
      // On something she can stand on, and nothing in the way.
      expect(world.ground(x, z)).toBeGreaterThan(world.floor);
      Object.assign(s.drive, { x, z, y: world.ground(x, z), vx: 0, vz: 0 });
      expect(run(s, 0.4).some((e) => e.kind === "goldgnome")).toBe(true);
    }
    expect(spots.size).toBeGreaterThan(3);
  });

  it.each(land.levels)("$id puts her back when she falls off", (l) => {
    const { world, session: s } = enterLand(land, l.id, STATS, 0.5);
    run(s, 0.5);
    const { x } = s.drive;
    // Where there is an edge to go over.
    if (world.ground(x, 500) > world.floor) return;
    Object.assign(s.drive, { z: 500, y: world.floor + 1, vy: -9 });
    s.drive.isAir = true;
    const events = run(s, 0.4);
    expect(events.some((e) => e.kind === "fell")).toBe(true);
    expect(s.drive.y).toBeGreaterThan(world.floor + 5);
    expect(Math.abs(s.drive.x - x)).toBeLessThan(40);
  });

  it("is somewhere to drive about, with ways in and out", () => {
    const { world, session: s } = enterLand(land, null, STATS, 0.3);
    const w = world as LandWorld;
    expect(w.arches).toHaveLength(6);
    expect(w.doors.map((d) => d.to).sort()).toEqual(["home", "next"]);
    for (const a of w.arches) {
      standBy(s, a.n);
      const events: SessionEvent[] = [];
      for (let t = 0; t < 5; t += 0.1)
        events.push(
          ...run(s, 0.1, 1, Math.atan2(a.z - s.drive.z, a.x - s.drive.x))
        );
      expect(events).toContainEqual({
        kind: "level",
        id: `${land.id}-${a.n}`,
      });
      // Out again, it doesn't swallow her at once.
      standBy(s, a.n);
      expect(run(s, 1).some((e) => e.kind === "level")).toBe(false);
    }
  });
});

it("opens the next land at three flags, and never shuts it", () => {
  const got = { quick: false, gnome: false };
  const p = { lands: { "moon-1": got, "moon-3": got } };
  expect(isLandOpen({ lands: {} }, LAND_IDS[0])).toBe(true);
  expect(flagsIn(p, "moon")).toBe(2);
  expect(nextLevel(p, "moon-1")).toBe("moon-2");
  expect(nextLevel(p, "moon-6")).toBe("moon-2");
  const all = Object.fromEntries(LEVEL_IDS.map((id) => [id, got]));
  expect(nextLevel({ lands: all }, "moon-2")).toBe("moon-3");
  expect(nextLevel({ lands: all }, "moon-6")).toBeNull();
});

it("says plain sentences: no numbers, nothing typed in", () => {
  for (const line of LAND_LINES) {
    expect(line).not.toMatch(/\d|\$\{|undefined/);
    expect(line.length).toBeLessThan(110);
  }
});
