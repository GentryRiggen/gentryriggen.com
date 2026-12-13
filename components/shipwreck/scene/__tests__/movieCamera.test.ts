import type { View } from "../cameraMath";
import {
  CUT_DIP_S,
  FRAMED_PULL_BACK,
  ORBIT,
  PUSH_IN,
  SHAKE,
  SHAKE_S,
  SLIDE,
  SWAY,
  createCut,
  cutDip,
  decayShake,
  insideBoxes,
  sameSideOfSea,
  settleMove,
  shakeOffset,
  shotKind,
  shotMove,
  stepCut,
  type ShotKind,
} from "../movieCamera";

const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function view(pos: number[], target: number[], framed?: boolean): View {
  return {
    pos: pos as View["pos"],
    target: target as View["target"],
    framed,
  };
}

describe("cutDip", () => {
  it("rises to black, switches at the middle, clears by CUT_DIP_S", () => {
    expect(cutDip(0)).toEqual({ dip: 0, showNew: false });
    const q = cutDip(CUT_DIP_S / 4);
    expect(q.dip).toBeGreaterThan(0);
    expect(q.dip).toBeLessThan(1);
    expect(q.showNew).toBe(false);
    expect(cutDip(CUT_DIP_S / 2)).toEqual({ dip: 1, showNew: true });
    expect(cutDip(CUT_DIP_S * 0.75).dip).toBeCloseTo(q.dip, 6);
    expect(cutDip(CUT_DIP_S).dip).toBe(0);
    expect(cutDip(5).dip).toBe(0);
    let last = -1;
    for (let t = 0; t <= CUT_DIP_S / 2; t += 0.01) {
      const d = cutDip(t).dip;
      expect(d).toBeGreaterThanOrEqual(last);
      last = d;
    }
  });
});

describe("stepCut", () => {
  function run(
    shots: (t: number) => string,
    from: number,
    to: number,
    instant = false
  ) {
    const c = createCut();
    stepCut(c, shots(from), from, true);
    const out: { t: number; dip: number; shown: string; cut: boolean }[] = [];
    for (let t = from; t <= to + 1e-9; t += 1 / 60) {
      stepCut(c, shots(t), t, instant);
      out.push({ t, dip: c.dip, shown: c.shown, cut: c.cutNow });
    }
    return out;
  }

  it("holds the old shot, cuts at the darkest moment, clears after", () => {
    const f = run((t) => (t < 1 ? "a" : "b"), 0, 2);
    const cuts = f.filter((x) => x.cut);
    expect(cuts).toHaveLength(1);
    expect(cuts[0].t).toBeGreaterThanOrEqual(1 + CUT_DIP_S / 2 - 1e-6);
    expect(cuts[0].t).toBeLessThan(1 + CUT_DIP_S / 2 + 1 / 30);
    expect(cuts[0].dip).toBeGreaterThan(0.9);
    for (const x of f) {
      if (x.t < 1) expect(x.dip).toBe(0);
      if (x.t < cuts[0].t) expect(x.shown).toBe("a");
      else expect(x.shown).toBe("b");
      if (x.t > 1 + CUT_DIP_S + 1e-6) expect(x.dip).toBe(0);
    }
  });

  it("reduced motion (instant): a plain cut, never a dip", () => {
    const f = run((t) => (t < 1 ? "a" : "b"), 0, 2, true);
    expect(f.every((x) => x.dip === 0)).toBe(true);
    const cut = f.find((x) => x.cut)!;
    expect(cut.t).toBeGreaterThanOrEqual(1);
    expect(cut.t).toBeLessThan(1 + 1 / 30);
  });

  it("a second change mid-dip cuts to the latest, once, without flicker", () => {
    const f = run((t) => (t < 1 ? "a" : t < 1.08 ? "b" : "c"), 0, 2);
    expect(f.filter((x) => x.cut).map((x) => x.shown)).toEqual(["c"]);
    for (let i = 1; i < f.length; i += 1)
      expect(Math.abs(f[i].dip - f[i - 1].dip)).toBeLessThan(0.3);
  });

  it("a change back before the jump fades back in (no cut)", () => {
    const f = run((t) => (t >= 1 && t < 1.06 ? "b" : "a"), 0, 2);
    expect(f.some((x) => x.cut)).toBe(false);
    expect(f[f.length - 1].dip).toBe(0);
    for (let i = 1; i < f.length; i += 1)
      expect(Math.abs(f[i].dip - f[i - 1].dip)).toBeLessThan(0.3);
  });

  it("a change while fading in dips again from there (no jump)", () => {
    const f = run((t) => (t < 1 ? "a" : t < 1.25 ? "b" : "c"), 0, 3);
    expect(f.filter((x) => x.cut).map((x) => x.shown)).toEqual(["b", "c"]);
    for (let i = 1; i < f.length; i += 1)
      expect(Math.abs(f[i].dip - f[i - 1].dip)).toBeLessThan(0.3);
    expect(f[f.length - 1].dip).toBe(0);
  });

  it("a long frame still switches and clears", () => {
    const c = createCut();
    stepCut(c, "a", 0, true);
    stepCut(c, "b", 1, false);
    expect(c.shown).toBe("a");
    stepCut(c, "b", 3, false);
    expect(c.shown).toBe("b");
    expect(c.cutNow).toBe(true);
    expect(c.dip).toBe(0);
  });
});

describe("shotKind", () => {
  const high = view([300, 40, 200], [0, 10, 0]);
  const low = view([300, 3, 200], [0, 10, 0]);
  const under = view([60, -30, 40], [0, -40, 0]);
  it.each<[string, View, ShotKind]>([
    ["establishing", high, "establishing"],
    ["afternoon", low, "establishing"],
    ["doria-night", high, "establishing"],
    ["along-hull", low, "along"],
    ["wreck", under, "wreck"],
    ["on-floor", under, "wreck"],
    ["fog-wreck", high, "wreck"],
    ["river-under", high, "wreck"],
    ["poseidon-floor", under, "wreck"],
    ["lifeboat", low, "water"],
    ["port-boats", high, "water"],
    ["ice-boats", high, "water"],
    ["deck", high, "aboard"],
    ["follow-bow", under, "wreck"],
    ["wide-starboard", high, "default"],
    ["hit", low, "water"],
    ["break", high, "default"],
  ])("%s is %s", (id, v, kind) => {
    expect(shotKind(id, v)).toBe(kind);
  });
});

describe("shotMove", () => {
  const kinds: ShotKind[] = [
    "establishing",
    "along",
    "wreck",
    "water",
    "aboard",
    "default",
  ];
  const v = view([200, 30, 150], [0, 10, 0]);
  const d0 = dist(v.pos, v.target);

  it("is the shot itself at the cut", () => {
    for (const k of kinds) {
      const m = shotMove(v, k, 0, 123.4);
      expect(dist(m.pos, v.pos)).toBeLessThan(1e-9);
      expect(dist(m.target, v.target)).toBeLessThan(1e-9);
    }
  });

  it("stays bounded over long wall times (never drifts away)", () => {
    const camBound: Record<ShotKind, number> = {
      establishing: PUSH_IN.establishing * d0,
      along: Math.min(SLIDE.maxM, SLIDE.share * d0),
      wreck: 2 * Math.sin(ORBIT.maxRad / 2) * Math.hypot(200, 150),
      water: PUSH_IN.water * d0 + Math.hypot(SWAY.upM, SWAY.sideM),
      aboard: Math.hypot(SWAY.upM, SWAY.sideM),
      default: PUSH_IN.default * d0 + 4,
    };
    for (const k of kinds) {
      for (let t = 0; t < 20000; t += 7.3) {
        const m = shotMove(v, k, t, t + 1000);
        expect(dist(m.pos, v.pos)).toBeLessThanOrEqual(camBound[k] + 1e-6);
        expect(dist(m.target, v.target)).toBeLessThanOrEqual(
          Math.max(camBound[k], SWAY.aimRad * d0 * 1.5) + 1e-6
        );
      }
    }
  });

  it("moves slowly (no jumps frame to frame)", () => {
    for (const k of kinds) {
      let prev = shotMove(v, k, 0, 0);
      for (let t = 1 / 60; t < 60; t += 1 / 60) {
        const m = shotMove(v, k, t, t);
        // At most ~1.7 degrees a second as seen from the target.
        expect(dist(m.pos, prev.pos)).toBeLessThan(0.0005 * d0);
        prev = m;
      }
    }
  });

  it("never pushes in on a framed view (a giant still fits)", () => {
    const f = view([600, 80, 500], [0, 20, 0], true);
    const fd = dist(f.pos, f.target);
    for (const k of kinds)
      for (let t = 0; t < 600; t += 3.1) {
        const m = shotMove(f, k, t, t, { framed: true });
        expect(dist(m.pos, m.target)).toBeGreaterThanOrEqual(fd - 0.5);
        expect(m.framed).toBe(true);
      }
    const held = shotMove(f, "establishing", 600, 600, { framed: true });
    expect(dist(held.pos, held.target)).toBeCloseTo(
      fd * (1 + FRAMED_PULL_BACK),
      3
    );
  });

  it("pushes in on an establishing shot, at most 10%", () => {
    const m = shotMove(v, "establishing", 1000, 1000);
    expect(dist(m.pos, m.target)).toBeCloseTo(d0 * 0.9, 3);
  });

  it("orbits a wreck at its own distance and height", () => {
    const u = view([60, -30, 40], [0, -40, 0]);
    for (let t = 0; t < 200; t += 4.7) {
      const m = shotMove(u, "wreck", t, t);
      expect(dist(m.pos, m.target)).toBeCloseTo(dist(u.pos, u.target), 6);
      expect(m.pos[1]).toBe(-30);
    }
  });

  it("slides along her heading, camera and target together", () => {
    const m = shotMove(v, "along", 1000, 1000, { along: [0, 0, -2] });
    expect(m.pos[0]).toBeCloseTo(200, 6);
    expect(m.pos[2] - 150).toBeCloseTo(m.target[2], 6);
    expect(m.target[2]).toBeLessThan(0);
  });
});

describe("settleMove", () => {
  const u = view([0, 5, 0], [10, 5, 0]);
  const m = view([4, 5, 0], [10, 5, 0]);
  const out = view([0, 0, 0], [0, 0, 0]);

  it("keeps the whole move when it is fine", () => {
    expect(settleMove(u, m, 1, () => true, out)).toBe(1);
    expect(out.pos[0]).toBe(4);
  });

  it("stops at her edge when the move goes into her (no jump back)", () => {
    const share = settleMove(u, m, 1, (p) => p[0] < 1.5, out);
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.375);
    expect(out.pos[0]).toBeLessThan(1.5);
    expect(out.pos[0]).toBeGreaterThan(1.2);
    expect(settleMove(u, m, 1, () => false, out)).toBe(0);
    expect(out.pos[0]).toBe(0);
    expect(settleMove(u, m, 0.5, () => true, out)).toBe(0.5);
    expect(out.pos[0]).toBe(2);
  });
});

describe("guards", () => {
  it("insideBoxes", () => {
    const b = [{ x: [-10, 10], y: [-2, 2], z: [0, 5] }] as never;
    expect(insideBoxes([0, 0, 1], b, 0)).toBe(true);
    expect(insideBoxes([0, 2.5, 1], b, 0)).toBe(false);
    expect(insideBoxes([0, 2.5, 1], b, 1)).toBe(true);
  });
  it("sameSideOfSea", () => {
    expect(sameSideOfSea(3, 4)).toBe(true);
    expect(sameSideOfSea(0.5, 4)).toBe(false);
    expect(sameSideOfSea(-3, -20)).toBe(true);
    expect(sameSideOfSea(0.2, -20)).toBe(false);
  });
});

describe("shake", () => {
  it("dies away in SHAKE_S", () => {
    let l = 1;
    let t = 0;
    while (l > 0 && t < 2) {
      l = decayShake(l, 1 / 60);
      t += 1 / 60;
    }
    expect(t).toBeCloseTo(SHAKE_S, 1);
    expect(decayShake(0.4, 0.25)).toBe(0);
    expect(decayShake(0, 0.016)).toBe(0);
  });

  it("is a few decimetres at most, nothing at rest", () => {
    const pos = [0, 0, 0];
    const aim = [0, 0, 0];
    for (let w = 0; w < 3; w += 0.013) {
      shakeOffset(1, w, 300, pos, aim);
      for (const x of pos) expect(Math.abs(x)).toBeLessThanOrEqual(SHAKE.posM);
      for (const x of aim)
        expect(Math.abs(x)).toBeLessThanOrEqual(SHAKE.aimRad * 300);
    }
    shakeOffset(0, 1.234, 300, pos, aim);
    expect([...pos, ...aim].every((x) => Math.abs(x) === 0)).toBe(true);
  });
});
