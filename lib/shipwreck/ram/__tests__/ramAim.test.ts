import { KNOT_MS } from "../../sim/constants";
import { SHIPS, specFor } from "../../ships";
import type { ShipId } from "../../ships/types";
import { MINORSKY_MJ0 } from "../energy";
import { crushOpenings } from "../openings";
import {
  RAM_ANGLE_DEG,
  RAM_ANGLE_MAX_DEG,
  RAM_ANGLE_MIN_DEG,
  RAM_SPEEDS,
  RAM_SPEED_FRACTION,
  type RamChoice,
  clampRamAngle,
  isRamSpeed,
  ramRun,
} from "../ramSpec";

/**
 * Ram mode 2.0, aim it yourself: the angle and the rammer's speed. The
 * physics is 1.x's (Minorsky, `energy.ts`); these check what an aimed
 * blow honestly gives, including where it is not what a child might
 * expect (README, "The aim").
 */

const damageOf = (t: ShipId, r: ShipId, c: RamChoice = {}) =>
  ramRun(t, r, c).damage!;
const roomsOf = (t: ShipId, r: ShipId, c: RamChoice = {}) =>
  new Set(ramRun(t, r, c).target.realNight.map((o) => o.compartmentId));

describe("the aim's choices", () => {
  it("clamps an angle to whole degrees in the aim's range", () => {
    expect(clampRamAngle(undefined)).toBe(RAM_ANGLE_DEG);
    expect(clampRamAngle(Number.NaN)).toBe(RAM_ANGLE_DEG);
    expect(clampRamAngle(Infinity)).toBe(RAM_ANGLE_DEG);
    expect(clampRamAngle("45")).toBe(RAM_ANGLE_DEG);
    expect(clampRamAngle(5)).toBe(RAM_ANGLE_MIN_DEG);
    expect(clampRamAngle(-90)).toBe(RAM_ANGLE_MIN_DEG);
    expect(clampRamAngle(200)).toBe(RAM_ANGLE_MAX_DEG);
    expect(clampRamAngle(44.6)).toBe(45);
    expect(clampRamAngle(90)).toBe(90);
  });

  it("knows its speeds, slow under half under full (her service speed)", () => {
    for (const s of RAM_SPEEDS) expect(isRamSpeed(s)).toBe(true);
    for (const v of ["Full", "fast", "", 1, null, undefined])
      expect(isRamSpeed(v)).toBe(false);
    expect(RAM_SPEED_FRACTION.full).toBe(1);
    expect(RAM_SPEED_FRACTION.slow).toBeLessThan(RAM_SPEED_FRACTION.half);
    expect(RAM_SPEED_FRACTION.half).toBeLessThan(RAM_SPEED_FRACTION.full);
  });
});

describe("ramRun with an aim", () => {
  it("strikes at the chosen angle and speed, and says so to the scene", () => {
    const run = ramRun("titanic", "fitzgerald", {
      angleDeg: 40,
      speed: "half",
    });
    const kn = RAM_SPEED_FRACTION.half * SHIPS.fitzgerald.serviceSpeedKn;
    expect(run.target.rammer).toMatchObject({ angleDeg: 40, speedKn: kn });
    expect(run.damage!.normalMs).toBeCloseTo(
      kn * KNOT_MS * Math.sin((40 * Math.PI) / 180),
      9
    );
  });

  it("caches each aim as its own run; a clamped or bad aim is the run it clamps to", () => {
    const base = ramRun("britannic", "concordia");
    const aimed = ramRun("britannic", "concordia", { angleDeg: 45 });
    expect(aimed).not.toBe(base);
    expect(ramRun("britannic", "concordia", { angleDeg: 45 })).toBe(aimed);
    expect(ramRun("britannic", "concordia", { speed: "slow" })).not.toBe(base);
    expect(ramRun("britannic", "concordia", { angleDeg: 5 })).toBe(
      ramRun("britannic", "concordia", { angleDeg: RAM_ANGLE_MIN_DEG })
    );
    const bad = { speed: "warp" } as unknown as RamChoice;
    expect(ramRun("britannic", "concordia", bad)).toBe(base);
  });

  it("loses more way and goes in deeper the faster she comes", () => {
    for (const angleDeg of [90, 45]) {
      const [slow, half, full] = RAM_SPEEDS.map((speed) =>
        damageOf("titanic", "fitzgerald", { angleDeg, speed })
      );
      // E ∝ v²: exactly, as each speed's share squared.
      expect(slow.energyMJ).toBeCloseTo(
        full.energyMJ * RAM_SPEED_FRACTION.slow ** 2,
        6
      );
      expect(slow.energyMJ).toBeLessThan(half.energyMJ);
      expect(half.energyMJ).toBeLessThan(full.energyMJ);
      expect(slow.penetrationM).toBeLessThan(half.penetrationM);
      expect(half.penetrationM).toBeLessThan(full.penetrationM);
    }
  });

  it("goes deepest square on (the Fitzgerald into the Titanic, steaming)", () => {
    const p = (angleDeg: number) =>
      damageOf("titanic", "fitzgerald", { angleDeg }).penetrationM;
    for (const a of [20, 30, 45, 60, 120, 135, 150, 160])
      expect(p(a)).toBeLessThan(p(90));
    // Energy alone is symmetric about 90° (v_n = v sin θ); the depth is
    // not quite, because the slide differs: from astern she nearly keeps
    // pace with the Titanic, from ahead the two speeds add.
    const e = (a: number) =>
      damageOf("titanic", "fitzgerald", { angleDeg: a }).energyMJ;
    expect(e(60)).toBeCloseTo(e(120), 9);
  });

  it("splits the blow into its way normal to her side and along it", () => {
    const v = SHIPS.fitzgerald.serviceSpeedKn * KNOT_MS;
    const vT = ramRun("titanic", "fitzgerald").target.headway!.startMs;
    const square = damageOf("titanic", "fitzgerald");
    expect(square.normalMs).toBeCloseTo(v, 9);
    // Square on her own way is all the slide: she steams past the bow.
    expect(square.tangentialMs).toBeCloseTo(-vT, 9);
    expect(square.tearDir).toBe(-1);
    // Stopped and square on: no slide at all.
    const still = damageOf("titanic", "fitzgerald", { stopped: true });
    expect(still.tangentialMs).toBeCloseTo(0, 9);
    expect(still.tearM).toBeCloseTo(0, 9);
    // From ahead, the two speeds along her side add.
    const ahead = damageOf("titanic", "fitzgerald", { angleDeg: 150 });
    expect(ahead.tangentialMs).toBeCloseTo(
      v * Math.cos((150 * Math.PI) / 180) - vT,
      9
    );
    expect(ahead.tangentialMs).toBeLessThan(square.tangentialMs);
    // The gash is the hole's whole length along her.
    for (const d of [square, still, ahead])
      expect(d.gashLengthM).toBe(d.hole.lengthM);
  });

  it("mirrors from ahead and from astern when she is stopped", () => {
    const a = damageOf("titanic", "fitzgerald", {
      stopped: true,
      angleDeg: 30,
    });
    const b = damageOf("titanic", "fitzgerald", {
      stopped: true,
      angleDeg: 150,
    });
    expect(a.energyMJ).toBeCloseTo(b.energyMJ, 9);
    expect(a.penetrationM).toBeCloseTo(b.penetrationM, 6);
    expect(a.gashLengthM).toBeCloseTo(b.gashLengthM, 6);
    expect(a.tearDir).toBe(1);
    expect(b.tearDir).toBe(-1);
  });

  it("tears a longer, shallower gash glancing into a stopped ship (the Concordia into the Lusitania)", () => {
    const square = damageOf("lusitania", "concordia", { stopped: true });
    const glancing = damageOf("lusitania", "concordia", {
      stopped: true,
      angleDeg: 20,
    });
    expect(glancing.gashLengthM).toBeGreaterThan(2 * square.gashLengthM);
    expect(glancing.penetrationM).toBeLessThan(square.penetrationM / 2);
    // It runs along her wing bunkers into more rooms, not into the
    // boiler room behind them.
    const sq = roomsOf("lusitania", "concordia", { stopped: true });
    const gl = roomsOf("lusitania", "concordia", {
      stopped: true,
      angleDeg: 20,
    });
    expect(gl.size).toBeGreaterThan(sq.size);
    expect([...gl].some((id) => !sq.has(id))).toBe(true);
  });

  it("is honest when glancing gives a shorter gash: from astern into a steaming ship", () => {
    // The Fitzgerald at 20° into the Titanic at 16 knots nearly keeps pace
    // with her along her side (v_R cos θ − v_T about −1.5 m/s), and has
    // an eighth of the square-on energy: a short, shallow hole.
    const square = damageOf("titanic", "fitzgerald");
    const glancing = damageOf("titanic", "fitzgerald", { angleDeg: 20 });
    expect(Math.abs(glancing.tangentialMs)).toBeLessThan(2);
    expect(glancing.gashLengthM).toBeLessThan(square.gashLengthM);
    expect(roomsOf("titanic", "fitzgerald", { angleDeg: 20 }).size).toBe(1);
  });

  it("dents only where the slow blow's energy is under Minorsky's threshold", () => {
    // The Storstad at slow ahead (5 knots) into the Carpathia: under
    // 32.7 MJ, a dent; at full speed she holes her.
    const slow = ramRun("carpathia", "storstad", { speed: "slow" });
    expect(slow.damage!.energyMJ).toBeLessThan(MINORSKY_MJ0);
    expect(slow.damage!.holed).toBe(false);
    expect(slow.target.realNight).toEqual([]);
    expect(slow.rammer!.realNight).toEqual([]);
    expect(damageOf("carpathia", "storstad").holed).toBe(true);
    // The Fitzgerald at slow ahead still holes the Titanic: 154 MJ.
    const laker = ramRun("titanic", "fitzgerald", { speed: "slow" });
    expect(laker.damage!.energyMJ).toBeGreaterThan(MINORSKY_MJ0);
    expect(laker.target.realNight.length).toBeGreaterThan(0);
  });

  it("gives the rammer her crushed bow and her way after an angled blow", () => {
    let last = 0;
    for (const angleDeg of [90, 60, 30]) {
      const run = ramRun("titanic", "carpathia", { angleDeg });
      const d = run.damage!;
      expect(run.rammer!.realNight).toEqual(
        crushOpenings(specFor("carpathia", "olympic"), d.reachM)
      );
      expect(run.rammer!.headway!.startMs).toBe(
        Math.round(d.rammerAfterMs * 100) / 100
      );
      // The shallower the blow, the more of her way she keeps.
      expect(d.rammerAfterMs).toBeGreaterThan(last);
      expect(d.rammerAfterMs).toBeLessThanOrEqual(
        SHIPS.carpathia.serviceSpeedKn * KNOT_MS
      );
      last = d.rammerAfterMs;
    }
  });
});
