import {
  add,
  len,
  qFromAxisAngle,
  qMul,
  qRotate,
  scale,
  v3,
  type Quat,
  type Vec3,
} from "../math";
import { ROOT_UID, type PlaneDesign } from "../build/design";
import { layout, partBox, type ResolvedPart } from "../build/layout";
import { PARTS } from "../parts/catalog";
import {
  WATER_HIT,
  applyImpacts,
  dropOff,
  stepDebris,
  subtreeOf,
  tearOff,
  type Debris,
} from "../sim/damage";
import {
  STEP,
  attitudeOf,
  createFlight,
  step,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "../sim/flight";
import { massProps } from "../sim/mass";
import { HOME } from "../world/home";
import type { World } from "../world/world";
import {
  boosterPlane,
  floatPlane,
  backwardsPropPlane,
  noWingsPlane,
  testPlane,
  wingTankPlane,
} from "./fixtures";

const D = Math.PI / 180;
const HANDS_OFF: FlightInput = { pitch: 0, roll: 0 };
const RW = HOME.runways[0];

function fly(
  s: FlightState,
  seconds: number,
  world: World = HOME,
  input: (s: FlightState) => FlightInput = () => HANDS_OFF,
  each?: (s: FlightState, ev: FlightEvent[]) => boolean | void
): FlightEvent[] {
  const all: FlightEvent[] = [];
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    const ev = step(s, input(s), world);
    all.push(...ev);
    if (each && each(s, ev) === true) break;
  }
  return all;
}

/**
 * A plane in the air, flying along `heading`, the nose `pitch` up (negative
 * dives) and `bank` right wing down, moving along the nose at `speed`.
 */
function launch(
  design: PlaneDesign,
  at: Vec3,
  speed: number,
  heading: number,
  pitch = 0,
  bank = 0
): FlightState {
  const s = createFlight(design, HOME);
  const rot: Quat = qMul(
    qFromAxisAngle(v3(0, 1, 0), -heading),
    qMul(qFromAxisAngle(v3(0, 0, 1), pitch), qFromAxisAngle(v3(1, 0, 0), bank))
  );
  s.rot = rot;
  s.pos = at;
  s.vel = scale(qRotate(rot, v3(1, 0, 0)), speed);
  s.phase = "flying";
  s.airborneOnce = true;
  s.onGround = false;
  return s;
}

const surface = (w: World, x: number, z: number) =>
  Math.max(w.heightAt(x, z), w.seaLevel);

function corners(centre: Vec3, rot: Quat, half: Vec3): Vec3[] {
  const out: Vec3[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1])
        out.push(
          add(centre, qRotate(rot, v3(sx * half.x, sy * half.y, sz * half.z)))
        );
  return out;
}

/** Lowest height of a debris box above the terrain or sea under it. */
function debrisClearance(d: Debris, w: World): number {
  let low = Infinity;
  for (const c of corners(d.pos, d.rot, scale(PARTS[d.part].size, 0.5)))
    low = Math.min(low, c.y - surface(w, c.x, c.z));
  return low;
}

/** Lowest height of the plane's parts above the terrain or sea. */
function planeClearance(s: FlightState, w: World): number {
  let low = Infinity;
  for (const p of s.parts) {
    const b = partBox(p);
    const centre = add(s.pos, qRotate(s.rot, b.centre));
    for (const c of corners(centre, qMul(s.rot, b.rot), b.half))
      low = Math.min(low, c.y - surface(w, c.x, c.z));
  }
  return low;
}

const uidsOf = (parts: ResolvedPart[]) => parts.map((p) => p.placed.uid);
const rightWing = (parts: ResolvedPart[]) =>
  parts.find((p) => p.def.group === "wings" && !p.mirrored)!;

// The hill's summit is near (-200, -350); its east face is about 34 degrees
// where this dive meets it.
const HILL_HIT = v3(-80, HOME.heightAt(-80, -350), -350);

/** The starter diving 30 degrees at 50 m/s into the hill's east face. */
function hillDive(): FlightState {
  const back = 25;
  return launch(
    testPlane(),
    v3(HILL_HIT.x + back, HILL_HIT.y + back * Math.tan(30 * D) + 3, -350),
    50,
    Math.PI,
    -30 * D
  );
}

describe("subtreeOf", () => {
  it("returns a wing and its tank, not the other wing", () => {
    const parts = layout(wingTankPlane().parts);
    const wing = rightWing(parts);
    const tank = parts.find((p) => p.placed.parent === wing.placed.uid)!;
    expect(tank.def.id).toBe("tank-small");
    expect([...subtreeOf(parts, wing.placed.uid)].sort()).toEqual(
      [wing.placed.uid, tank.placed.uid].sort()
    );
  });

  it("from the cockpit is the whole plane; an unknown uid is nothing", () => {
    const parts = layout(wingTankPlane().parts);
    expect([...subtreeOf(parts, ROOT_UID)].sort()).toEqual(
      uidsOf(parts).sort()
    );
    expect(subtreeOf(parts, "nope")).toEqual([]);
  });
});

describe("tearOff", () => {
  it("takes the subtree away as debris and the plane flies on lighter", () => {
    const s = launch(wingTankPlane(), v3(0, 400, 0), 45, 0);
    s.omega = v3(0.5, 0, 0);
    const before = s.parts;
    const mass = s.mp.mass;
    const vel = s.vel;
    const wing = rightWing(before);
    const got = tearOff(s, wing.placed.uid, v3(0, -25, 0));
    expect(got).toHaveLength(2);
    expect(got).toContain(wing.placed.uid);
    expect(s.parts).toHaveLength(before.length - 2);
    expect(uidsOf(s.parts)).not.toContain(wing.placed.uid);
    // The build itself is never changed.
    expect(before).toHaveLength(12);
    expect(s.mp.mass).toBeLessThan(mass - 22);
    expect(s.mp.mass).toBeCloseTo(
      massProps(s.parts, s.fuel, s.cargoKg).mass,
      9
    );
    // Its tip tank's fuel went with it.
    expect(s.fuelMax).toBe(80);
    expect(s.fuel).toBeLessThanOrEqual(80);
    expect(s.debris.map((d) => d.uid).sort()).toEqual([...got].sort());
    for (const d of s.debris) {
      expect(d.resting).toBe(false);
      // Leaves with its spot's velocity (spinning right wing down makes the
      // right side go down) and a small kick outward.
      expect(d.vel.y).toBeLessThan(vel.y);
      expect(d.vel.z).toBeGreaterThan(0);
      expect(len(d.vel)).toBeLessThan(len(vel) + 10);
    }
    // The plane keeps its velocity (at the new centre of mass).
    expect(len(s.vel) - len(vel)).toBeLessThan(2);
  });

  it("never tears the cockpit", () => {
    const s = launch(testPlane(), v3(0, 400, 0), 45, 0);
    expect(tearOff(s, ROOT_UID, v3(0, -40, 0))).toEqual([]);
    expect(s.parts).toHaveLength(10);
    expect(s.debris).toHaveLength(0);
  });
});

describe("dropOff", () => {
  it("lets burnt-out boosters go as debris: a drop, never a tear", () => {
    const s = launch(boosterPlane(), v3(0, 400, 0), 45, 0);
    const mass = s.mp.mass;
    const fuel = s.fuel;
    const n = s.parts.length;
    const boosters = s.parts
      .filter((p) => p.def.booster)
      .map((p) => p.placed.uid);
    const ev = dropOff(s, boosters);
    expect(ev).toEqual([{ type: "drop", uids: boosters }]);
    expect(s.parts).toHaveLength(n - 2);
    expect(s.mp.mass).toBeCloseTo(mass - 2 * PARTS.booster.mass, 6);
    // Boosters hold no fuel: the tanks keep theirs.
    expect(s.fuel).toBe(fuel);
    expect(s.debris.map((d) => d.part)).toEqual(["booster", "booster"]);
    for (const d of s.debris) {
      expect(len(d.omega)).toBeGreaterThan(0);
      expect(Number.isFinite(d.pos.x + d.pos.y + d.pos.z)).toBe(true);
    }
    // Gone already: nothing more to drop, no event.
    expect(dropOff(s, boosters)).toEqual([]);
  });
});

describe("crashes", () => {
  it("diving into the hill at 50 m/s tears parts off, then crashes", () => {
    const s = hillDive();
    const ev = fly(s, 3);
    const types = ev.map((e) => e.type);
    expect(types).toContain("tear");
    const crash = ev.filter((e) => e.type === "crash");
    expect(crash).toEqual([{ type: "crash", cause: "ground" }]);
    expect(types.indexOf("tear")).toBeLessThan(types.indexOf("crash"));
    expect(s.phase).toBe("crashed");
    expect(s.debris.length).toBeGreaterThan(0);
    const tear = ev.find((e) => e.type === "tear")!;
    expect(tear.type === "tear" && tear.speed).toBeGreaterThan(20);
  });

  it("a wing clipping a rock at about 24 m/s tears off with its tank; the plane flies on and rolls toward that side", () => {
    // Flat ground 20 m up and a round rock (a dome, so the ground never
    // bends up under the plane) whose top is on the right wing tip's track,
    // just above it. The tip meets its flank at 23-25 m/s across it; the
    // propeller, wheels and tail pass at least half a metre clear.
    const base = 20;
    const top = v3(50, base + 26, 2.8);
    const rock: World = {
      ...HOME,
      runways: [],
      heightAt: (x, z) =>
        Math.max(base, top.y - 0.1 * ((x - top.x) ** 2 + (z - top.z) ** 2)),
    };
    const make = () =>
      launch(wingTankPlane(), v3(44, base + 28, 0), 45, 0, 0, 50 * D);
    const s = make();
    const wing = rightWing(s.parts);
    const tank = s.parts.find((p) => p.placed.parent === wing.placed.uid)!;
    let tearBank = NaN;
    const ev = fly(s, 1.5, rock, undefined, (st, e) => {
      if (e.some((x) => x.type === "tear")) tearBank = attitudeOf(st.rot).bank;
    });
    const tears = ev.filter((e) => e.type === "tear");
    expect(tears).toHaveLength(1);
    const t = tears[0];
    if (t.type !== "tear") throw new Error("not a tear");
    expect([...t.uids].sort()).toEqual(
      [wing.placed.uid, tank.placed.uid].sort()
    );
    expect(t.speed).toBeGreaterThan(22);
    expect(t.speed).toBeLessThan(30);
    expect(ev.some((e) => e.type === "crash")).toBe(false);
    expect(s.phase).toBe("flying");
    expect(s.parts).toHaveLength(10);
    // Missing its right wing, it rolls further right; the whole plane, flown
    // the same way past no rock, rolls back toward level.
    expect(attitudeOf(s.rot).bank).toBeGreaterThan(tearBank);
    expect(attitudeOf(s.rot).bank).toBeGreaterThan(55 * D);
    const whole = make();
    fly(whole, 1.5, { ...rock, heightAt: () => base });
    expect(attitudeOf(whole.rot).bank).toBeLessThan(45 * D);
  });

  it("a wing tip brushing the sea is not a crash", () => {
    expect(WATER_HIT).toBe(4);
    const brush = (speed: number) => {
      const s = launch(testPlane(), v3(1300, 2, 0), 30, 0);
      const wing = s.parts.indexOf(rightWing(s.parts));
      const ev = applyImpacts(s, [
        {
          part: wing,
          speed,
          vel: v3(30, -speed, 0),
          n: v3(0, 1, 0),
          sea: true,
        },
      ]);
      return { types: ev.map((e) => e.type), ev, s };
    };
    const soft = brush(1);
    expect(soft.types).not.toContain("splash");
    expect(soft.types).not.toContain("crash");
    expect(soft.s.phase).toBe("flying");
    const hard = brush(6);
    expect(hard.types).toContain("splash");
    expect(hard.ev).toContainEqual({ type: "crash", cause: "water" });
  });

  it("floats take a hard hit on the sea without a splash", () => {
    const s = launch(floatPlane(), v3(1300, 2, 0), 25, 0);
    const float = s.parts.findIndex((p) => p.def.float);
    const ev = applyImpacts(s, [
      { part: float, speed: 6, vel: v3(25, -6, 0), n: v3(0, 1, 0), sea: true },
    ]);
    expect(ev).toEqual([]);
    expect(s.phase).toBe("flying");
  });

  it("flying into the sea splashes once, then crashes in the water", () => {
    const s = launch(testPlane(), v3(1300, 12, 0), 45, 0, -20 * D);
    expect(HOME.heightAt(1300, 0)).toBeLessThan(-2);
    const ev = fly(s, 3);
    const types = ev.map((e) => e.type);
    expect(types.filter((t) => t === "splash")).toHaveLength(1);
    expect(ev.filter((e) => e.type === "crash")).toEqual([
      { type: "crash", cause: "water" },
    ]);
    expect(types.indexOf("splash")).toBeLessThan(types.indexOf("crash"));
    expect(s.phase).toBe("crashed");
    // The wreck stays on the surface.
    const later = fly(s, 10);
    expect(later).toEqual([]);
    expect(planeClearance(s, HOME)).toBeGreaterThan(-0.15);
  });

  it("debris comes to rest within 10 s and never goes below the ground or sea; the wreck settles on top", () => {
    const s = hillDive();
    let worst = Infinity;
    fly(s, 10, HOME, undefined, (st) => {
      for (const d of st.debris)
        worst = Math.min(worst, debrisClearance(d, HOME));
    });
    expect(s.phase).toBe("crashed");
    expect(s.debris.length).toBeGreaterThan(0);
    expect(s.debris.every((d) => d.resting)).toBe(true);
    expect(worst).toBeGreaterThan(-1e-6);
    for (const d of s.debris) {
      expect(debrisClearance(d, HOME)).toBeLessThan(0.05);
      expect(len(d.vel)).toBe(0);
    }
    expect(planeClearance(s, HOME)).toBeGreaterThan(-0.15);
    expect(len(s.vel)).toBeLessThan(0.3);
  });

  it("a torn-off wing comes to rest lying flat, never stood on its tip", () => {
    // Flat ground at 0. The wing falls tip first (its span upright) and has
    // had its bounce, so the next touch lays it down.
    const flat: World = { ...HOME, runways: [], heightAt: () => 0 };
    const half = scale(PARTS["wing-small"].size, 0.5);
    const d: Debris = {
      uid: "w",
      part: "wing-small",
      pos: v3(0, half.z + 0.5, 0),
      vel: v3(2, -1, 0),
      rot: qFromAxisAngle(v3(1, 0, 0), Math.PI / 2 - 0.2),
      omega: v3(0, 0, 0),
      resting: false,
      bounced: true,
    };
    for (let i = 0; i < 120 && !d.resting; i++) stepDebris(d, flat, STEP);
    expect(d.resting).toBe(true);
    // Its thin side down: the wing's own up is the ground's up (either way).
    expect(Math.abs(qRotate(d.rot, v3(0, 1, 0)).y)).toBeGreaterThan(0.99);
    expect(d.pos.y).toBeCloseTo(half.y, 2);
  });

  it("the wreck ignores the finger and stays deterministic", () => {
    const run = (input: FlightInput) => {
      const s = hillDive();
      fly(s, 1.2);
      expect(s.phase).toBe("crashed");
      fly(s, 4, HOME, () => input);
      return s;
    };
    const a = run(HANDS_OFF);
    const b = run({ pitch: 1, roll: -1 });
    for (const k of ["pos", "vel", "omega"] as const)
      for (const c of ["x", "y", "z"] as const) expect(a[k][c]).toBe(b[k][c]);
    expect(a.debris).toEqual(b.debris);
    expect(a.throttle).toBe(0);
  });
});

describe("wheels", () => {
  const drop = (sink: number) => {
    const s = launch(
      testPlane(),
      v3(RW.centre.x - 100, RW.centre.y + 2.5, 0),
      30,
      0
    );
    s.vel = v3(30, -sink, 0);
    return fly(s, 1);
  };

  it("never tear in a hard landing (below their strength)", () => {
    for (const sink of [2, 5, 9])
      expect(drop(sink).some((e) => e.type === "tear")).toBe(false);
  });

  it("tear like any part in a very hard one", () => {
    const tears = drop(20).filter((e) => e.type === "tear");
    expect(tears.length).toBeGreaterThan(0);
    const t = tears[0];
    expect(t.type === "tear" && t.uids).toContain(
      layout(testPlane().parts).find((p) => p.def.wheel)!.placed.uid
    );
  });
});

describe("builds that can't fly", () => {
  it("no wings, too heavy or the propeller backwards: stuck by 8 s, nothing torn", () => {
    const heavy = createFlight(testPlane(), HOME);
    heavy.cargoKg = 3000;
    heavy.mp = massProps(heavy.parts, heavy.fuel, heavy.cargoKg);
    heavy.mpFuel = heavy.fuel;
    for (const s of [
      createFlight(noWingsPlane(), HOME),
      heavy,
      createFlight(backwardsPropPlane(), HOME),
    ]) {
      let stuckAt = NaN;
      const ev = fly(s, 10, HOME, undefined, (st, e) => {
        if (e.some((x) => x.type === "stuck")) stuckAt = st.t;
      });
      expect(stuckAt).toBeLessThanOrEqual(8);
      expect(ev.some((e) => e.type === "tear" || e.type === "crash")).toBe(
        false
      );
      expect(s.parts.length).toBeGreaterThan(0);
    }
  });

  it("the backwards-propeller plane settles on its propeller without jittering", () => {
    const s = createFlight(backwardsPropPlane(), HOME);
    fly(s, 9);
    expect(s.phase).toBe("stuck");
    let fastest = 0;
    let moved = 0;
    const from = s.pos;
    fly(s, 10, HOME, undefined, (st) => {
      fastest = Math.max(fastest, len(st.vel), len(st.omega));
      moved = Math.max(
        moved,
        len(v3(st.pos.x - from.x, st.pos.y - from.y, st.pos.z - from.z))
      );
    });
    expect(fastest).toBeLessThan(0.1);
    expect(moved).toBeLessThan(0.05);
  });

  it("the starter takes off and lands without losing a part", () => {
    const s = launch(
      testPlane(),
      v3(RW.centre.x - 225 - 400, RW.centre.y + 40, 0),
      30,
      0
    );
    s.vel = v3(30, -2, 0);
    const ev = fly(s, 40, HOME, undefined, (_st, e) =>
      e.some((x) => x.type === "landed")
    );
    expect(ev.some((e) => e.type === "landed")).toBe(true);
    expect(ev.some((e) => e.type === "tear" || e.type === "crash")).toBe(false);
    expect(s.parts).toHaveLength(10);
  });
});
