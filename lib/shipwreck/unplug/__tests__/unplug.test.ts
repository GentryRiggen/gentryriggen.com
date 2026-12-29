import { SHIP_IDS } from "../../ships";
import {
  ALL_FINDS,
  A_VISIT,
  ESCAPES,
  GOLDEN,
  isHeap,
  SEABED_FINDS,
  seabedVisit,
} from "../finds";
import {
  dipAt,
  DRY_Y,
  fleetOf,
  FLOOR_Y,
  heave,
  HEAVES,
  newRun,
  refill,
  ride,
  rideOver,
  shove,
  SHOVES,
  starOf,
  step,
  STUCK_Y,
  type UnplugEvent,
} from "../run";

const DT = 1 / 60;

describe("pulling the plug", () => {
  it("drains the sea, sticks, gulps, and fills it up again", () => {
    const run = newRun();
    const seen: UnplugEvent[] = [];
    const play = (s: number) => {
      for (let t = 0; t < s; t += DT) {
        const before = run.level;
        seen.push(...step(run, DT));
        expect(Math.abs(run.level - before)).toBeLessThan(1);
        expect(run.whirl).toBeGreaterThanOrEqual(0);
        expect(run.whirl).toBeLessThanOrEqual(1);
      }
    };
    play(5);
    expect(run.phase).toBe("ready");
    expect(shove(run)).toEqual([]);
    expect(refill(run)).toEqual([]);
    for (let i = 0; i < HEAVES; i += 1) seen.push(...heave(run));
    expect(run.phase).toBe("pop");
    play(40);
    // She holds the sea up until she is shoved, however long that takes.
    expect(run.phase).toBe("stuck");
    expect(run.level).toBe(STUCK_Y);
    for (let i = 0; i < SHOVES; i += 1) seen.push(...shove(run));
    play(20);
    // After her, down the drain; the sea waits, and goes on after.
    expect(run.phase).toBe("ride");
    rideOver(run);
    expect(run.phase).toBe("gulp");
    play(20);
    expect(run.phase).toBe("dry");
    expect(run.level).toBe(DRY_Y);
    seen.push(...refill(run));
    play(30);
    expect(run.phase).toBe("full");
    expect(run.level).toBe(0);
    // Again, for fun: it ends where it began.
    expect(ride(run)).toEqual(["ride"]);
    expect(ride(run)).toEqual([]);
    rideOver(run);
    expect(run.phase).toBe("full");
    expect(seen.filter((e) => e !== "heave" && e !== "shove")).toEqual([
      "pop",
      "whirl",
      "stuck",
      "gulp",
      "ride",
      "slurp",
      "dry",
      "plug",
      "tap",
      "splutter",
      "ship",
      "full",
    ]);
  });

  it("makes a funnel down to the hole at its strongest", () => {
    expect(-dipAt(0, 1, 0)).toBeLessThan(FLOOR_Y);
    expect(dipAt(0, 1, 400)).toBeLessThan(2);
    expect(dipAt(0, 0, 0)).toBe(0);
  });

  it("has a ship to put down the hole, whichever is picked", () => {
    for (const id of SHIP_IDS) {
      const star = starOf(id);
      expect(["arizona", "lexington", "fitzgerald"]).not.toContain(star);
      const fleet = fleetOf(star);
      expect(fleet).toHaveLength(3);
      expect(fleet).not.toContain(star);
    }
  });
});

describe("the sea bed", () => {
  it("lays out eight things, each in its own place, for any seed", () => {
    for (let i = 0; i < 300; i += 1) {
      const v = seabedVisit(i / 300);
      const counted = v.finds.filter((id) => id !== GOLDEN.id);
      expect(counted).toHaveLength(A_VISIT);
      expect(new Set(v.finds).size).toBe(v.finds.length);
      expect(counted).toContain("octopus");
      expect(v.escapes).toHaveLength(ESCAPES);
      const spots = [...v.things, ...v.escapes].map((s) => [
        Math.cos(s.angle) * s.r,
        Math.sin(s.angle) * s.r,
      ]);
      for (let a = 0; a < spots.length; a += 1)
        for (let b = 0; b < a; b += 1)
          expect(
            Math.hypot(spots[a][0] - spots[b][0], spots[a][1] - spots[b][1])
          ).toBeGreaterThan(9);
    }
  });

  it("brings what was never found first, and all of it in time", () => {
    const found = new Set<string>();
    let last = null;
    for (let i = 0; i < 4; i += 1) {
      const v = seabedVisit((i + 0.5) / 7, [...found], last);
      for (const id of v.finds) found.add(id);
      last = v;
    }
    for (const f of SEABED_FINDS) expect(found).toContain(f.id);
  });

  it("brings the Golden Duck now and then", () => {
    let n = 0;
    for (let i = 0; i < 600; i += 1)
      if (seabedVisit(i / 600).finds.includes(GOLDEN.id)) n += 1;
    expect(n).toBeGreaterThan(50);
    expect(n).toBeLessThan(160);
  });

  it("has words for everything", () => {
    for (const f of ALL_FINDS) {
      expect(isHeap(f.id)).toBe(false);
      expect(f.id).toMatch(/^[a-z-]+$/);
      expect(f.fact.length).toBeLessThan(170);
    }
  });
});
