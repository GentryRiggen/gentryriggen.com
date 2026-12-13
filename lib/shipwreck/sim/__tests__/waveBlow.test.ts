import type { ShipSpec, WaveBlow } from "../../ships/types";
import { type Body } from "../body";
import { GRAV, RHO, ROLL_ADDED, ROLL_GYRATION } from "../constants";
import { simulate, withoutTroops } from "../run";
import {
  blowAim,
  blowImpulse,
  blowPeakMoment,
  blowStep,
  blowStruck,
  blowTerms,
  groupPassT,
  rogueGroup,
  rulePeakDeg,
  swellFade,
  waveStartT,
} from "../wave";
import { stormOf } from "../waves";
import { threeShip } from "./testShips";

/**
 * The wave's blow (`wave.blow`, the Queen Mary's; sim README "The blow"):
 * physics, a heeling moment in her roll equation, never a rule. On the
 * three-hold box (120 m × 20 m × 12 m, draught 5 m, KG 7 m) in a calm sea
 * with one 10 m, 10 s breaking crest from her starboard beam at 20 s: its
 * band (4.2 to 7.8 m over the sea) reaches over her 7 m freeboard, so it
 * strikes her side from 4.2 m to her deck edge.
 */

const DEG = Math.PI / 180;
const L = 120;
const B = 20;
const T = 5;
const KG = 7;
const MASS = L * B * T * RHO;
/** The wave's time as given (the run locks it on the sea's crest). */
const WAVE_T = 20;

const BLOW: WaveBlow = {
  curl: 0.46,
  cs: 2 * Math.PI,
  crestRatio: 0.78,
  lengthM: 150,
  fadeS: 5,
};

/** The box with a blow wave travelling toward `dirDeg` (+ toward port). */
function blowShip(dirDeg = 90, heightM = 10): ShipSpec {
  return threeShip({
    extra: {
      cause: "wave",
      wave: {
        group: { t: WAVE_T, heightM, count: 1, periodS: 10, dirDeg },
        blow: BLOW,
        smaller: { heightM: 5 },
        ahead: { dirDeg: 0 },
        spots: [],
      },
    },
  });
}

interface Step {
  t: number;
  roll: number;
  wr: number;
  mass: number;
}

function run(spec: ShipSpec, wave: "real" | "smaller" | "ahead" = "real") {
  const steps: Step[] = [];
  simulate(spec, [], {
    endT: 60,
    wave,
    probe: (p) => {
      const b = p.bodies[0] as Body;
      steps.push({ t: p.t, roll: b.roll, wr: b.wr, mass: b.mass });
    },
  });
  return steps;
}

const peakOf = (steps: Step[]) =>
  steps.reduce((m, s) => (Math.abs(s.roll) > Math.abs(m) ? s.roll : m), 0);

describe("the wave's blow", () => {
  const spec = blowShip();
  const terms = blowTerms(spec, "real")!;
  // Upright and settled: a ship-frame height less her draught.
  const atRest = (_x: number, z: number) => z - T;
  const struck = blowStruck(spec, terms, atRest);
  // G over the still sea: KG − draught.
  const mPeak = blowPeakMoment(terms, struck, KG - T, 0);
  const impulse = (mPeak * terms.tauS) / 2;
  const aim = blowAim(terms, struck, KG - T, 0);
  const ir = MASS * (ROLL_GYRATION * B) ** 2 * (1 + ROLL_ADDED);
  // The blow's start as the run has it: the group locked on her.
  const t0 = waveStartT(rogueGroup(stormOf(spec, "real"))!);

  it("is the breaking crest's slam with the stated inputs", () => {
    const c = (GRAV * 10) / (2 * Math.PI);
    const crest = 0.78 * 10;
    const band = 0.46 * crest;
    expect(terms.pressurePa).toBeCloseTo(0.5 * RHO * 2 * Math.PI * c * c, 6);
    expect(terms.slamPa * c * c).toBeCloseTo(terms.pressurePa, 6);
    expect(terms.speedMps).toBeCloseTo(c, 12);
    expect(terms.zLo).toBeCloseTo(crest - band, 12);
    expect(terms.zHi).toBeCloseTo(crest, 12);
    // L = 150 m is capped at her 120 m.
    expect(terms.lengthM).toBe(L);
    expect(terms.tauS).toBeCloseTo(band / c, 12);
    // Her side from the band's foot to her deck edge (7 m over the sea).
    const top = 12 - T;
    expect(struck.areaM2).toBeCloseTo(L * (top - terms.zLo), 6);
    expect(struck.midZ).toBeCloseTo((terms.zLo + top) / 2, 9);
    // Toward port: she heels to port (negative), full on the beam.
    const force = terms.pressurePa * struck.areaM2;
    expect(mPeak).toBeCloseTo(-force * (struck.midZ - (KG - T)), 0);
  });

  it("strikes the whole band on a side that stands over it", () => {
    const tall = blowStruck({ ...spec, sheerZ: () => 20 }, terms, atRest);
    const band = terms.zHi - terms.zLo;
    expect(tall.areaM2).toBeCloseTo(L * band, 6);
    expect(tall.midZ).toBeCloseTo(terms.zHi - band / 2, 9);
    // A deckhouse over her deck edge counts, a gap under it does not.
    const housed = blowStruck(
      {
        ...spec,
        superstructure: [{ fromX: -60, toX: 60, baseZ: 12.4, topZ: 20 }],
      },
      terms,
      atRest
    );
    expect(housed.areaM2).toBeCloseTo(
      L * (7 - terms.zLo) + L * (terms.zHi - 7.4),
      6
    );
    // A low ship the band passes over is not struck at all.
    expect(blowStruck({ ...spec, sheerZ: () => 8 }, terms, atRest).areaM2).toBe(
      0
    );
  });

  it("integrates its triangle exactly at any step size", () => {
    for (const dt of [0.1, 0.037, 1]) {
      let sum = 0;
      // Steps not aligned with the blow's start.
      for (let t = WAVE_T - 0.913; t < WAVE_T + 2; t += dt)
        sum += blowImpulse(mPeak, WAVE_T, terms.tauS, t, t + dt);
      expect(Math.abs(sum / impulse - 1)).toBeLessThan(0.01);
    }
  });

  it("slams with the relative speed squared, the same at any step", () => {
    // On a side at rest it starts at the still side's moment.
    const dt = 1e-6;
    expect(blowStep(aim, ir, 0, 0, terms.tauS, 0, dt) / dt).toBeCloseTo(
      mPeak,
      -4
    );
    // The whole blow on a free side: 1/v grows by K τ/2 (K = F/v² · lever²
    // / ir), the impulse ir (v0 − v1) / lever, less than M τ/2.
    const k = (aim.forcePerV2 * aim.leverM ** 2) / ir;
    const v0 = aim.normalMps;
    const v1 = v0 / (1 + (v0 * k * terms.tauS) / 2);
    const whole = (aim.dir * ir * (v0 - v1)) / aim.leverM;
    expect(blowStep(aim, ir, 0, 0, terms.tauS, 0, terms.tauS)).toBeCloseTo(
      whole,
      -2
    );
    expect(Math.abs(whole)).toBeLessThan(Math.abs(impulse));
    // Stepped, each step from the rate the last one left: the same.
    for (const n of [3, 7, 40]) {
      let wr = 0;
      for (let i = 0; i < n; i += 1) {
        const ta = (i * terms.tauS) / n;
        wr +=
          blowStep(aim, ir, wr, 0, terms.tauS, ta, ta + terms.tauS / n) / ir;
      }
      expect(Math.abs((wr * ir) / whole - 1)).toBeLessThan(1e-9);
    }
    // A side already moving away as fast as the crest takes nothing.
    const away = (aim.dir * aim.normalMps) / aim.leverM;
    expect(blowStep(aim, ir, away, 0, terms.tauS, 0, terms.tauS)).toBe(0);
  });

  it("sets no rule for any variant", () => {
    for (const v of ["real", "smaller", "ahead"] as const)
      expect(rulePeakDeg(spec, v)).toBeNull();
  });

  const real = run(spec);

  it("never sets her roll: every step's roll is its rate times the step", () => {
    for (let i = 1; i < real.length; i += 1) {
      const dt = real[i].t - real[i - 1].t;
      const moved = real[i].roll - real[i - 1].roll;
      expect(Math.abs(moved - real[i].wr * dt)).toBeLessThan(1e-9);
    }
    // Nothing before the wave.
    for (const s of real)
      if (s.t <= t0) expect(Math.abs(s.roll)).toBeLessThan(1e-9);
  });

  it("takes small steps from just before the blow", () => {
    const after = real.filter((s, i) => i > 0 && s.t > t0);
    expect(after.length).toBeGreaterThan(0);
    const i0 = real.indexOf(after[0]);
    expect(real[i0].t - real[i0 - 1].t).toBeCloseTo(0.1, 9);
  });

  it("gives her the roll rate of the relative-speed impulse", () => {
    expect(real[0].mass).toBeCloseTo(MASS, -3);
    // Her rate once the blow is over, taken back to the blow's centroid
    // (about t0 + τ/3) along its slope just after: her damping and
    // righting lever slow her from the first instant, the blow alone
    // gives the jump.
    const i1 = real.findIndex((s) => s.t >= t0 + terms.tauS + 0.1);
    const [s1, s2] = [real[i1], real[i1 + 2]];
    const slope = (s2.wr - s1.wr) / (s2.t - s1.t);
    const jump = s1.wr + slope * (t0 + terms.tauS / 3 - s1.t);
    const want = blowStep(aim, ir, 0, 0, terms.tauS, 0, terms.tauS) / ir;
    expect(jump).toBeLessThan(0);
    expect(Math.abs(jump / want - 1)).toBeLessThan(0.03);
  });

  it("heels her away from where the wave comes from", () => {
    const toPort = peakOf(real);
    const toStarboard = peakOf(run(blowShip(-90)));
    expect(toPort / DEG).toBeLessThan(-5);
    expect(toStarboard / DEG).toBeGreaterThan(5);
    expect(Math.abs(toPort + toStarboard)).toBeLessThan(0.5 * DEG);
  });

  it("from ahead does not roll her", () => {
    expect(Math.abs(peakOf(run(spec, "ahead")))).toBeLessThan(0.1 * DEG);
    expect(
      blowPeakMoment(blowTerms(spec, "ahead")!, struck, KG - T, 0)
    ).toBeCloseTo(0, 6);
  });

  it("is much smaller from the smaller wave", () => {
    const big = Math.abs(peakOf(real));
    const small = Math.abs(peakOf(run(spec, "smaller")));
    expect(small).toBeGreaterThan(0);
    expect(small).toBeLessThan(0.25 * big);
  });

  it("fades her swell's ride out at the wave and back once it has passed", () => {
    const storm = stormOf(spec, "real");
    const g = rogueGroup(storm)!;
    const t0 = waveStartT(g);
    const back = groupPassT(g);
    expect(back).toBeGreaterThan(t0 + 2 * BLOW.fadeS);
    expect(swellFade(spec, storm, t0 - 1)).toBe(1);
    expect(swellFade(spec, storm, t0 + BLOW.fadeS / 2)).toBeCloseTo(0.5, 9);
    expect(swellFade(spec, storm, t0 + BLOW.fadeS)).toBe(0);
    expect(swellFade(spec, storm, back)).toBe(0);
    expect(swellFade(spec, storm, back + BLOW.fadeS)).toBe(1);
  });
});

describe("the blow on a light ship with a tall side", () => {
  // The box floating light (1.5 m) under a 30 m deckhouse its whole
  // length, struck by a 28 m, 13 s crest: the slam on a still side would
  // spin her far faster than the crest moves.
  const spec = threeShip({
    draught: 1.5,
    kg: 6,
    extra: {
      superstructure: [{ fromX: -60, toX: 60, topZ: 30, halfBreadthM: 8 }],
      cause: "wave",
      wave: {
        group: { t: WAVE_T, heightM: 28, count: 1, periodS: 13, dirDeg: 90 },
        blow: BLOW,
        smaller: { heightM: 14 },
        ahead: { dirDeg: 0 },
        spots: [],
      },
    },
  });
  const terms = blowTerms(spec, "real")!;
  const struck = blowStruck(spec, terms, (_x, z) => z - 1.5);
  const aim = blowAim(terms, struck, 6 - 1.5, 0);
  const mass = L * B * 1.5 * RHO;
  const ir = mass * (ROLL_GYRATION * B) ** 2 * (1 + ROLL_ADDED);
  const bound = aim.normalMps / aim.leverM;

  it("never rolls her faster than the crest moves her band (c / lever)", () => {
    // The still side's slam would: its impulse over her inertia.
    const still = (blowPeakMoment(terms, struck, 6 - 1.5, 0) * terms.tauS) / 2;
    expect(Math.abs(still / ir)).toBeGreaterThan(bound);
    const t0 = waveStartT(rogueGroup(stormOf(spec, "real"))!);
    let fastest = 0;
    simulate(spec, [], {
      endT: t0 + 3,
      probe: (p) => {
        const b = p.bodies[0] as Body;
        if (p.t <= t0 + terms.tauS + 0.5)
          fastest = Math.max(fastest, Math.abs(b.wr));
      },
    });
    expect(fastest).toBeGreaterThan(0.5 * bound);
    expect(fastest).toBeLessThanOrEqual(bound);
  });
});

describe("her people aboard (`troops`)", () => {
  const TROOPS = { massT: 600, z: 11 };
  const base = threeShip();
  const withPeople: ShipSpec = {
    ...base,
    displacementT: base.displacementT + TROOPS.massT,
    kg:
      (base.displacementT * base.kg + TROOPS.massT * TROOPS.z) /
      (base.displacementT + TROOPS.massT),
    troops: TROOPS,
  };

  it("takes their mass off at their height", () => {
    const off = withoutTroops(withPeople);
    expect(off.displacementT).toBeCloseTo(base.displacementT, 9);
    expect(off.kg).toBeCloseTo(base.kg, 9);
    expect(off.troops).toBeUndefined();
    expect(withoutTroops(base)).toBe(base);
  });

  it("floats her lighter without them", () => {
    const draught = (opts: { troops?: boolean }) => {
      const track = simulate(withPeople, [], { endT: 5, ...opts });
      return -track.frames[track.frames.length - 1].bodies[0].z;
    };
    const area = L * B * RHO;
    expect(draught({})).toBeCloseTo(
      (withPeople.displacementT * 1000) / area,
      2
    );
    expect(draught({ troops: false })).toBeCloseTo(
      (base.displacementT * 1000) / area,
      2
    );
  });
});
