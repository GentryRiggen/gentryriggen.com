import { len, qFromAxisAngle, qMul, v3, type Vec3 } from "../math";
import { layout } from "../build/layout";
import type { PlaneDesign } from "../build/design";
import { buildPlane, TAIL, WINGS } from "../starter";
import { CHUTE_SAFE_SINK, balloonsLift, cleverKinds } from "../sim/clever";
import { analyse } from "../sim/verdict";
import {
  STEP,
  attitudeOf,
  canTakeOffAgain,
  createFlight,
  step,
  takeOff,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "../sim/flight";
import { HOME } from "../world/home";
import { onRunway } from "../world/world";
import {
  amphibianPlane,
  balloonPlane,
  boosterPlane,
  chutePlane,
  floatPlane,
  heavyChutePlane,
  oneFloatPlane,
  rocketsOnlyPlane,
  testPlane,
  threeBalloonPlane,
  fiveBalloonPlane,
  wingsOffBalloonPlane,
} from "./fixtures";

const D = Math.PI / 180;
const HANDS_OFF: FlightInput = { pitch: 0, roll: 0 };
const RW = HOME.runways[0];
/** Open water east of the island. */
const SEA = v3(1300, 0, 0);
/** Gently rolling grass inland, well clear of the runway. */
const FIELD = v3(60, 0, 120);

/** Run up to `seconds`; `until` may stop early. Returns every event. */
function fly(
  s: FlightState,
  seconds: number,
  input: (s: FlightState) => FlightInput = () => HANDS_OFF,
  each?: (s: FlightState, ev: FlightEvent[]) => boolean | void
): FlightEvent[] {
  const all: FlightEvent[] = [];
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    const ev = step(s, input(s), HOME);
    all.push(...ev);
    if (each && each(s, ev) === true) break;
  }
  return all;
}

/** One step with a clever button pressed. */
function press(s: FlightState, kind: FlightInput["actions"]): FlightEvent[] {
  return step(s, { ...HANDS_OFF, actions: kind }, HOME);
}

/** A plane already in the air: level, flying along +x. */
function launch(
  design: PlaneDesign,
  at: Vec3,
  speed: number,
  climb = 0
): FlightState {
  const s = createFlight(design, HOME);
  s.pos = at;
  s.vel = v3(speed, climb, 0);
  s.phase = "flying";
  s.airborneOnce = true;
  s.onGround = false;
  return s;
}

const finite = (s: FlightState) =>
  [s.pos, s.vel, s.omega].every((v) =>
    [v.x, v.y, v.z].every((x) => Number.isFinite(x))
  );
const ended = (s: FlightState) => s.phase !== "flying" && s.phase !== "rolling";
const types = (ev: FlightEvent[]) => ev.map((e) => e.type);

describe("clever parts in flight", () => {
  it("lists the clever kinds on the plane in button order", () => {
    // Built parachute first, floats before the booster: the order is fixed.
    const all = buildPlane("all", "All", 1, [
      { part: "parachute", on: "cockpit", socket: "top" },
      { part: "nose-cone", on: "cockpit", socket: "nose" },
      { part: "floats", on: "cockpit", socket: "bottom" },
      { ...WINGS, key: "wing" },
      { part: "booster", on: "wing", socket: "under", mirror: true },
      { part: "balloon", on: "wing", socket: "tip", mirror: true },
      ...TAIL,
    ]);
    expect(cleverKinds(layout(all.parts))).toEqual([
      "balloon",
      "booster",
      "parachute",
      "floats",
    ]);
    expect(cleverKinds(layout(boosterPlane().parts))).toEqual(["booster"]);
    expect(cleverKinds(layout(testPlane().parts))).toEqual([]);
  });

  it("a float under one wing drags it round: stuck in seconds, not 45", () => {
    const s = createFlight(oneFloatPlane(), HOME);
    const ev = fly(s, 10, undefined, (st) => ended(st));
    expect(types(ev)).toContain("stuck");
    expect(s.t).toBeLessThan(8);
  });

  describe("balloon", () => {
    it("a balloon lifts a plane with no speed", () => {
      const s = createFlight(wingsOffBalloonPlane(), HOME);
      expect(s.clever.balloonOn).toBe(true);
      expect(s.clever.balloonFill).toBe(1);
      const y0 = s.pos.y;
      let fastestClimb = 0;
      const ev = fly(s, 20, undefined, (st) => {
        fastestClimb = Math.max(fastestClimb, st.vel.y);
      });
      expect(types(ev)).toContain("liftoff");
      expect(types(ev)).not.toContain("stuck");
      expect(s.phase).toBe("flying");
      expect(s.throttle).toBe(0);
      expect(s.pos.y).toBeGreaterThan(y0 + 30);
      expect(Math.hypot(s.vel.x, s.vel.z)).toBeLessThan(3);
      // It floats up; it doesn't shoot up.
      expect(fastestClimb).toBeLessThan(15);
    });

    it("a balloon stops rising at its ceiling", () => {
      const s = createFlight(threeBalloonPlane(), HOME);
      let top = -Infinity;
      fly(s, 120, undefined, (st) => {
        top = Math.max(top, st.pos.y);
      });
      expect(finite(s)).toBe(true);
      expect(s.phase).toBe("flying");
      expect(top).toBeLessThan(900);
      expect(s.pos.y).toBeGreaterThan(150);
      expect(Math.abs(s.vel.y)).toBeLessThan(1);
    });

    it("toggling the balloon lets the plane sink", () => {
      const s = createFlight(wingsOffBalloonPlane(), HOME);
      fly(s, 25);
      const top = s.pos.y;
      press(s, ["balloon"]);
      expect(s.clever.balloonOn).toBe(false);
      fly(s, 2.5);
      expect(s.clever.balloonFill).toBeLessThan(0.05);
      let sinking = false;
      fly(s, 10, undefined, (st) => {
        sinking = st.vel.y < -2;
        return sinking;
      });
      expect(sinking).toBe(true);
      expect(s.pos.y).toBeLessThan(top);
      // On again: it fills and stops the fall.
      press(s, ["balloon"]);
      expect(s.clever.balloonOn).toBe(true);
      let stopped = false;
      fly(s, 30, undefined, (st) => {
        stopped = st.vel.y > 0;
        return stopped;
      });
      expect(s.clever.balloonFill).toBe(1);
      expect(stopped).toBe(true);
      expect(s.phase).toBe("flying");
      expect(s.pos.y - HOME.heightAt(s.pos.x, s.pos.z)).toBeGreaterThan(30);
    });

    it("balloons on the starter lift it gently off the runway", () => {
      const s = createFlight(balloonPlane(), HOME);
      let lift = NaN;
      let fastestClimb = 0;
      fly(s, 30, undefined, (st, ev) => {
        if (ev.some((e) => e.type === "liftoff")) lift = st.t;
        fastestClimb = Math.max(fastestClimb, st.vel.y);
      });
      expect(lift).toBeLessThan(5);
      expect(s.phase).toBe("flying");
      expect(fastestClimb).toBeLessThan(15);
    });
  });

  describe("balloons hold their height", () => {
    const HOVERERS: [string, () => PlaneDesign][] = [
      ["five balloons", fiveBalloonPlane],
      ["three balloons", threeBalloonPlane],
      ["one balloon, no wings", wingsOffBalloonPlane],
    ];

    /** Heights every step, hands off, for `seconds`. */
    function heights(s: FlightState, seconds: number): number[] {
      const ys: number[] = [];
      fly(s, seconds, undefined, (st) => {
        ys.push(st.pos.y);
      });
      return ys;
    }

    /** Seconds from first coming within `near` m of `y` to staying within `band`. */
    function settleTime(ys: number[], y: number, near: number, band: number) {
      const first = ys.findIndex((h) => Math.abs(h - y) < near);
      let last = -1;
      ys.forEach((h, i) => {
        if (Math.abs(h - y) > band) last = i;
      });
      return (last + 1 - first) * STEP;
    }

    it.each(HOVERERS)(
      "%s: rises and settles at its hover height within about 10 s",
      (_name, make) => {
        const s = createFlight(make(), HOME);
        const ys = heights(s, 150);
        const hover = ys[ys.length - 1];
        expect(s.phase).toBe("flying");
        expect(Math.abs(s.vel.y)).toBeLessThan(0.2);
        // No bobbing: from 20 m short of it, within 3 m for good in 12 s.
        expect(settleTime(ys, hover, 20, 3)).toBeLessThan(12);
      }
    );

    it.each(HOVERERS)(
      "%s: let down and filled again, it stops its fall and climbs back",
      (_name, make) => {
        const s = createFlight(make(), HOME);
        heights(s, 120);
        const hover = s.pos.y;
        press(s, ["balloon"]);
        fly(s, 2.5);
        press(s, ["balloon"]);
        const ys = heights(s, 40);
        const lowest = Math.min(...ys);
        expect(s.phase).toBe("flying");
        // It drops while the gas is out, then stops: no bounce far below.
        expect(hover - lowest).toBeLessThan(40);
        // Back where it was, and steady there, within 20 s.
        expect(settleTime(ys, hover, Infinity, 5)).toBeLessThan(20);
      }
    );

    it("five balloons rising fast keep the nose level, not at the clamp", () => {
      const s = createFlight(fiveBalloonPlane(), HOME);
      let worst = 0;
      let fastest = 0;
      fly(s, 40, undefined, (st) => {
        if (st.phase !== "flying") return;
        worst = Math.max(worst, Math.abs(attitudeOf(st.rot).pitch));
        fastest = Math.max(fastest, st.vel.y);
      });
      expect(fastest).toBeGreaterThan(10);
      expect(worst).toBeLessThan(15 * D);
    });
  });

  describe("booster", () => {
    it("a burnt-out booster falls away behind and below, never sails on ahead", () => {
      const s = launch(boosterPlane(), v3(0, 200, 0), 30);
      fly(s, 1);
      press(s, ["booster"]);
      fly(s, 6, undefined, (st) => st.debris.length > 0);
      expect(s.debris).toHaveLength(2);
      // A second after letting go, at full speed, the plane's drag slowing
      // it and nothing slowing them.
      fly(s, 1);
      const fwd = attitudeOf(s.rot).fwd;
      for (const d of s.debris) {
        const r = v3(d.pos.x - s.pos.x, d.pos.y - s.pos.y, d.pos.z - s.pos.z);
        expect(r.x * fwd.x + r.y * fwd.y + r.z * fwd.z).toBeLessThan(-3);
        expect(r.y).toBeLessThan(-1);
      }
    });

    it("a booster pushes for 4 s, then drops off and the plane flies on", () => {
      const s = launch(boosterPlane(), v3(0, 200, 0), 30);
      fly(s, 2);
      const speed0 = len(s.vel);
      const boosters = s.parts
        .filter((p) => p.def.booster)
        .map((p) => p.placed.uid)
        .sort();
      expect(boosters).toHaveLength(2);
      expect(types(press(s, ["booster"]))).toEqual(["boost"]);
      expect(Object.keys(s.clever.boosterLeft).sort()).toEqual(boosters);
      // Pressing again does nothing.
      expect(types(press(s, ["booster"]))).not.toContain("boost");
      let dropT = NaN;
      let massBefore = NaN;
      let massAfter = NaN;
      let drops: FlightEvent[] = [];
      const ev = fly(s, 10, undefined, (st, e) => {
        const d = e.filter((x) => x.type === "drop");
        if (d.length > 0) {
          drops = d;
          dropT = st.t;
          massAfter = st.mp.mass;
        } else if (Number.isNaN(dropT)) {
          massBefore = st.mp.mass;
        }
      });
      expect(dropT - (2 + STEP)).toBeGreaterThan(3.9);
      expect(dropT - (2 + STEP)).toBeLessThan(4.1);
      expect(drops).toHaveLength(1);
      const drop = drops[0] as Extract<FlightEvent, { type: "drop" }>;
      expect([...drop.uids].sort()).toEqual(boosters);
      // Its mass, give or take the fuel burnt since the last refresh.
      expect(massBefore - massAfter).toBeCloseTo(60, 0);
      expect(types(ev)).not.toContain("tear");
      expect(s.parts.some((p) => p.def.booster)).toBe(false);
      expect(s.debris.map((d) => d.part)).toEqual(["booster", "booster"]);
      expect(s.clever.boosterLeft).toEqual({});
      expect(s.phase).toBe("flying");
      expect(finite(s)).toBe(true);
      expect(s.debris.every((d) => Number.isFinite(d.pos.y))).toBe(true);
      expect(speed0).toBeGreaterThan(20);
    });

    it("a lit booster speeds the plane up", () => {
      const lit = launch(boosterPlane(), v3(0, 200, 0), 30);
      const plain = launch(boosterPlane(), v3(0, 200, 0), 30);
      press(lit, ["booster"]);
      step(plain, HANDS_OFF, HOME);
      fly(lit, 3);
      fly(plain, 3);
      expect(len(lit.vel)).toBeGreaterThan(len(plain.vel) + 10);
    });

    it("boosters alone light themselves on the roll and take off", () => {
      const s = createFlight(rocketsOnlyPlane(), HOME);
      expect(s.fuelMax).toBe(0);
      // No press: nothing else pushes, so they light as the roll starts.
      expect(types(step(s, HANDS_OFF, HOME))).toEqual(["boost"]);
      const ev = fly(s, 20, undefined, (st) => ended(st));
      expect(types(ev)).toContain("liftoff");
      expect(types(ev)).toContain("drop");
      expect(types(ev)).not.toContain("stuck");
      expect(finite(s)).toBe(true);
      // And the hangar says the same.
      expect(analyse(rocketsOnlyPlane()).verdict).toMatchObject({
        good: true,
        canFly: true,
      });
    });

    it("a plane with an engine keeps its boosters for the button", () => {
      const s = createFlight(boosterPlane(), HOME);
      const ev = fly(s, 2);
      expect(types(ev)).not.toContain("boost");
      expect(s.clever.boosterLeft).toEqual({});
    });
  });

  describe("parachute", () => {
    it("a parachute lands the plane anywhere, slowly", () => {
      const ground = HOME.heightAt(FIELD.x, FIELD.z);
      expect(ground).toBeGreaterThan(HOME.seaLevel + 2);
      const s = launch(
        chutePlane(),
        v3(FIELD.x - 40, ground + 150, FIELD.z),
        30
      );
      const parts = s.parts.length;
      expect(types(press(s, ["parachute"]))).toEqual(["chute"]);
      expect(s.clever.chuteOpen).toBe(true);
      // It can't close.
      press(s, ["parachute"]);
      expect(s.clever.chuteOpen).toBe(true);
      let touch = NaN;
      let lowSink = 0;
      const ev = fly(s, 90, undefined, (st) => {
        const h = st.pos.y - HOME.heightAt(st.pos.x, st.pos.z);
        if (h < 50 && Number.isNaN(touch))
          lowSink = Math.max(lowSink, -st.vel.y);
        if (st.onGround && Number.isNaN(touch)) touch = -st.vel.y;
        return ended(st);
      });
      expect(s.clever.chuteOpenness).toBe(1);
      expect(lowSink).toBeLessThan(6);
      const td = ev.find((e) => e.type === "touchdown");
      expect(td).toBeDefined();
      expect((td as { speed: number }).speed).toBeLessThan(6);
      expect(types(ev)).not.toContain("tear");
      expect(types(ev)).not.toContain("crash");
      expect(s.parts).toHaveLength(parts);
      expect(s.phase).toBe("landed");
      expect(onRunway(HOME, s.pos.x, s.pos.z)).toBeNull();
      expect(ev.find((e) => e.type === "landed")).toEqual({
        type: "landed",
        runway: null,
        where: "field",
      });
    });

    it("a heavy plane under a parachute still touches down safely", () => {
      const ground = HOME.heightAt(FIELD.x, FIELD.z);
      const s = launch(
        heavyChutePlane(),
        v3(FIELD.x - 40, ground + 150, FIELD.z),
        30
      );
      expect(s.mp.mass).toBeGreaterThan(700);
      const parts = s.parts.length;
      press(s, ["parachute"]);
      const ev = fly(s, 90, undefined, (st) => ended(st));
      const td = ev.find((e) => e.type === "touchdown") as
        { speed: number } | undefined;
      expect(td).toBeDefined();
      expect(td!.speed).toBeLessThan(CHUTE_SAFE_SINK);
      expect(types(ev)).not.toContain("tear");
      expect(s.parts).toHaveLength(parts);
      expect(s.phase).toBe("landed");
    });

    it("a parachute does nothing before the plane has flown", () => {
      // Its button is greyed until then: a stray tap on the takeoff roll
      // must not end the flight.
      const s = createFlight(chutePlane(), HOME);
      fly(s, 30, undefined, (st) => len(st.vel) > 18);
      expect(s.phase).toBe("rolling");
      const ev = [...press(s, ["parachute"])];
      expect(types(ev)).not.toContain("chute");
      expect(s.clever.chuteOpen).toBe(false);
      expect(s.braking).toBe(false);
      ev.push(...fly(s, 20, undefined, (st) => st.phase !== "rolling"));
      expect(types(ev)).toContain("liftoff");
    });

    it("a parachute opened on a landing roll only brakes", () => {
      const s = createFlight(chutePlane(), HOME);
      fly(s, 30, undefined, (st) => len(st.vel) > 18);
      expect(s.phase).toBe("rolling");
      // As if it had just touched down and were rolling out.
      s.airborneOnce = true;
      const speed = len(s.vel);
      const at = s.t;
      const ev = [...press(s, ["parachute"])];
      let worstPitch = 0;
      let worstBank = 0;
      ev.push(
        ...fly(s, 40, undefined, (st) => {
          const a = attitudeOf(st.rot);
          worstPitch = Math.max(worstPitch, Math.abs(a.pitch));
          worstBank = Math.max(worstBank, Math.abs(a.bank));
          return ended(st);
        })
      );
      expect(types(ev)).toContain("chute");
      expect(types(ev)).not.toContain("liftoff");
      expect(types(ev)).not.toContain("tear");
      expect(types(ev)).not.toContain("crash");
      expect(worstPitch).toBeLessThan(8 * D);
      expect(worstBank).toBeLessThan(3 * D);
      expect(s.phase).toBe("landed");
      expect(ev.find((e) => e.type === "landed")).toEqual({
        type: "landed",
        runway: RW.id,
        where: "runway",
      });
      // Stopped quickly: well inside the time the brakes alone would take.
      expect(s.t - at).toBeLessThan(speed / 2);
    });
  });

  describe("taking off again", () => {
    it("on a runway the tanks refill, so an empty tank is no problem", () => {
      const s = createFlight(testPlane(), HOME);
      s.phase = "landed";
      s.fuel = 0;
      expect(canTakeOffAgain(s, HOME)).toBe(true);
    });

    it("a rocket plane whose boosters are gone can't, even on a runway", () => {
      const s = createFlight(rocketsOnlyPlane(), HOME);
      s.phase = "landed";
      expect(canTakeOffAgain(s, HOME)).toBe(true);
      s.parts = s.parts.filter((p) => !p.def.booster);
      expect(canTakeOffAgain(s, HOME)).toBe(false);
    });

    it("balloons lift it again with no fuel", () => {
      const s = createFlight(fiveBalloonPlane(), HOME);
      s.phase = "landed";
      s.pos = v3(SEA.x, HOME.seaLevel, SEA.z);
      s.fuel = 0;
      expect(canTakeOffAgain(s, HOME)).toBe(true);
    });
  });

  describe("balloon lift is counted once per set of parts", () => {
    it("adds every balloon, and counts again when one is lost", () => {
      const s = createFlight(fiveBalloonPlane(), HOME);
      const each = s.parts.find((p) => p.def.balloon)!.def.balloon!.lift;
      const n = s.parts.filter((p) => p.def.balloon).length;
      expect(balloonsLift(s.parts)).toBeCloseTo(each * n);
      expect(balloonsLift(s.parts)).toBe(balloonsLift(s.parts));
      const fewer = s.parts.filter(
        (p) => p !== s.parts.find((q) => q.def.balloon)
      );
      expect(balloonsLift(fewer)).toBeCloseTo(each * (n - 1));
    });
  });

  describe("floats", () => {
    /** A float plane just above the sea, coming down gently. */
    const alight = (design: PlaneDesign) => {
      expect(HOME.heightAt(SEA.x, SEA.z)).toBeLessThan(-2);
      const s = launch(design, v3(SEA.x, HOME.seaLevel + 3, SEA.z), 25, -2);
      s.fuel = s.fuelMax / 2;
      const ev = fly(s, 60, undefined, (st) => ended(st));
      return { s, ev };
    };

    it("floats land on the sea and take off again", () => {
      const { s, ev } = alight(floatPlane());
      const td = ev.find((e) => e.type === "touchdown");
      expect(td).toBeDefined();
      expect(types(ev)).not.toContain("splash");
      expect(types(ev)).not.toContain("crash");
      expect(s.phase).toBe("landed");
      expect(ev.find((e) => e.type === "landed")).toEqual({
        type: "landed",
        runway: null,
        where: "water",
      });
      // No fuel on the water.
      expect(s.fuel).toBeLessThanOrEqual(s.fuelMax / 2);
      const heading = attitudeOf(s.rot).heading;
      const where = s.pos;
      takeOff(s, HOME);
      expect(s.phase).toBe("rolling");
      expect(Math.hypot(s.pos.x - where.x, s.pos.z - where.z)).toBeLessThan(1);
      expect(attitudeOf(s.rot).heading).toBeCloseTo(heading, 5);
      const off = fly(s, 40, undefined, (_, e) =>
        e.some((x) => x.type === "liftoff" || x.type === "stuck")
      );
      expect(types(off)).toContain("liftoff");
      expect(types(off)).not.toContain("splash");
      expect(HOME.heightAt(s.pos.x, s.pos.z)).toBeLessThan(HOME.seaLevel);
    });

    it("landed on the sea with an empty tank it can't take off again", () => {
      const { s } = alight(floatPlane());
      expect(s.phase).toBe("landed");
      expect(canTakeOffAgain(s, HOME)).toBe(true);
      s.fuel = 0;
      expect(canTakeOffAgain(s, HOME)).toBe(false);
    });

    it("wheels under floats tuck up on the water", () => {
      const { s, ev } = alight(amphibianPlane());
      expect(types(ev)).not.toContain("splash");
      expect(s.phase).toBe("landed");
      expect(ev.find((e) => e.type === "landed")).toMatchObject({
        where: "water",
      });
    });

    it("a float plane takes off from the runway, sliding on its floats", () => {
      const s = createFlight(floatPlane(), HOME);
      const ev = fly(s, 45, undefined, (_, e) =>
        e.some((x) => x.type === "liftoff" || x.type === "stuck")
      );
      expect(types(ev)).toContain("liftoff");
    });

    it("a float plane knifing into the sea on a wing splashes", () => {
      const s = launch(
        floatPlane(),
        v3(SEA.x, HOME.seaLevel + 6, SEA.z),
        40,
        -8
      );
      s.rot = qMul(s.rot, qFromAxisAngle(v3(1, 0, 0), 90 * D));
      const ev = fly(s, 5, undefined, (st) => ended(st));
      expect(types(ev)).toContain("splash");
      expect(ev.find((e) => e.type === "crash")).toEqual({
        type: "crash",
        cause: "water",
      });
      expect(types(ev)).not.toContain("landed");
    });

    it("a plane without floats still splashes on a hard hit", () => {
      const s = launch(
        testPlane(),
        v3(SEA.x, HOME.seaLevel + 2, SEA.z),
        25,
        -7
      );
      const ev = fly(s, 5, undefined, (st) => st.phase === "crashed");
      expect(types(ev)).toContain("splash");
      expect(ev.find((e) => e.type === "crash")).toEqual({
        type: "crash",
        cause: "water",
      });
    });
  });
});
