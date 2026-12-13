import { getShip } from "@/lib/shipwreck/ships";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import {
  framePoints,
  portraitPullBack,
  shotView,
  type ShotContext,
  type ShotId,
  type View,
} from "../cameraMath";
import {
  CUT_DIP_S,
  ORBIT,
  PORTRAIT_FILL,
  PORTRAIT_FIT_MAX,
  PORTRAIT_FIT_TWO_MAX,
  clipToFrame,
  WIDE_REF_ASPECT,
  PUSH_IN,
  SHAKE,
  SHAKE_S,
  SLIDE,
  SWAY,
  createCut,
  cutDip,
  decayShake,
  frameEdge,
  insideBoxes,
  moveReach,
  portraitFit,
  sameSideOfSea,
  settleMove,
  shakeOffset,
  shotKind,
  shotMove,
  standShot,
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

  it("a seek mid-dip clears the black at once (no stuck dip)", () => {
    const c = createCut();
    stepCut(c, "a", 0, true);
    stepCut(c, "b", 1, false);
    stepCut(c, "b", 1 + CUT_DIP_S / 2 - 0.01, false);
    expect(c.dip).toBeGreaterThan(0.9);
    // The seek (a `snapId` bump): a plain cut to where it landed.
    stepCut(c, "c", 1.2, true);
    expect(c.dip).toBe(0);
    expect(c.shown).toBe("c");
    expect(c.cutNow).toBe(true);
    // And it stays clear while that shot holds.
    for (let t = 1.2; t < 3; t += 1 / 60) {
      stepCut(c, "c", t, false);
      expect(c.dip).toBe(0);
      expect(c.cutNow).toBe(false);
    }
    // A seek that lands on the same shot mid-dip clears it too.
    stepCut(c, "d", 3, false);
    stepCut(c, "d", 3 + CUT_DIP_S / 4, false);
    expect(c.dip).toBeGreaterThan(0.3);
    stepCut(c, "c", 3 + CUT_DIP_S / 4 + 0.01, true);
    expect(c.dip).toBe(0);
    expect(c.shown).toBe("c");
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

  it("never pushes in on a framed view, nor pulls back (a giant still fits)", () => {
    const f = view([600, 80, 500], [0, 20, 0], true);
    const fd = dist(f.pos, f.target);
    for (const k of kinds)
      for (let t = 0; t < 600; t += 3.1) {
        const m = shotMove(f, k, t, t, { framed: true });
        expect(dist(m.pos, m.target)).toBeGreaterThanOrEqual(fd - 0.5);
        expect(m.framed).toBe(true);
      }
    // Framing fitted her to the screen already: no pull-back on top.
    for (const k of ["establishing", "default"] as ShotKind[]) {
      const held = shotMove(f, k, 600, 600, { framed: true });
      expect(dist(held.pos, held.target)).toBeCloseTo(fd, 6);
    }
    // On the water only its sway (a few decimetres).
    const sway = shotMove(f, "water", 600, 600, { framed: true });
    expect(Math.abs(dist(sway.pos, sway.target) - fd)).toBeLessThan(0.5);
    for (const k of kinds) expect(moveReach(k, true)).toBe(0);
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

describe("portraitFit (the cinematic camera on a portrait screen)", () => {
  const FOV = 42;
  const titanic = getShip("titanic");
  const afloat: BodyPose = {
    part: "whole",
    x: 0,
    y: 0,
    z: -titanic.draught,
    roll: 0,
    pitch: 0,
    yaw: 0,
  };
  const pts = framePoints([afloat], "titanic", null);
  const ctx = (t: number, iceberg = false): ShotContext => ({
    t,
    wall: 0,
    bodies: [afloat],
    breakX: null,
    seaDepthM: titanic.seaDepthM,
    ship: "titanic",
    hull: "titanic",
    hitX: 10,
    hitAt: [10, 0, 20],
    iceberg,
  });
  /** Her share of the width (left edge to right edge, 0–1 of it). */
  function across(v: View, aspect: number) {
    const tanX = Math.tan((FOV * Math.PI) / 360) * aspect;
    let fx = v.target[0] - v.pos[0];
    const fy = v.target[1] - v.pos[1];
    let fz = v.target[2] - v.pos[2];
    const fl = Math.hypot(fx, fy, fz);
    fx /= fl;
    fz /= fl;
    const rl = Math.hypot(fx, fz);
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of pts) {
      const d = [p[0] - v.pos[0], p[1] - v.pos[1], p[2] - v.pos[2]];
      const depth = (d[0] * fx * fl + d[1] * fy + d[2] * fz * fl) / fl;
      const x = (d[0] * -fz + d[2] * fx) / rl / (tanX * depth);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    return { share: (hi - lo) / 2, lo, hi };
  }
  function stood(v: View, aspect: number, kind: ShotKind) {
    const f = portraitFit(v, pts, aspect, FOV, moveReach(kind));
    const u = view([0, 0, 0], [0, 0, 0]);
    standShot(v, f.back, f.pan, 0, u.pos, u.target);
    return { f, u };
  }

  // A phone and an iPad held upright, an iPad mini's 3:4.
  for (const aspect of [390 / 844, 744 / 1133, 0.75])
    for (const [shot, t, iceberg] of [
      ["establishing", 0, true],
      ["establishing", 0, false],
      ["establishing", 400, true],
      ["wide-starboard", 3000, false],
      ["break", 3000, false],
    ] as [ShotId, number, boolean][])
      it(`fills ${aspect.toFixed(2)} across with her in ${shot} (t ${t}${iceberg ? ", berg" : ""}), never cropped by its move`, () => {
        const v = shotView(shot, ctx(t, iceberg));
        const kind = shotKind(shot, v);
        const { f, u } = stood(v, aspect, kind);
        expect(f.back).toBeGreaterThanOrEqual(1);
        expect(f.back).toBeLessThan(PORTRAIT_FIT_MAX);
        const tanY = Math.tan((FOV * Math.PI) / 360);
        // From the cut to the end of its move: most of the width, whole.
        let most = 0;
        for (let s = 0; s <= 60; s += 0.5) {
          const m = shotMove(u, kind, s, s);
          const a = across(m, aspect);
          expect(a.share).toBeGreaterThan(0.8);
          most = Math.max(most, a.share);
          expect(
            frameEdge(m.pos, m.target, pts, tanY * aspect, tanY)
          ).toBeLessThanOrEqual(PORTRAIT_FILL + 0.01);
        }
        // At the closest of its move she reaches the fill (85–96%).
        expect(most).toBeGreaterThan(0.85);
        expect(most).toBeLessThanOrEqual(PORTRAIT_FILL + 0.01);
        // Bigger than the old fixed pull-back made her (at least as big).
        const old = view([0, 0, 0], [0, 0, 0]);
        standShot(v, portraitPullBack(aspect), 0, 0, old.pos, old.target);
        expect(across(u, aspect).share).toBeGreaterThanOrEqual(
          Math.min(across(old, aspect).share, 0.8)
        );
      });

  it("keeps a second ship whole on a phone held upright, as the landscape shot shows it (1.53)", () => {
    const v = shotView("establishing", ctx(0, true));
    const tanY = Math.tan((FOV * Math.PI) / 360);
    // A second ship beside her, across the view: right at the landscape
    // shot's edge (inside it), well outside her own portrait fit.
    const fx = v.target[0] - v.pos[0];
    const fz = v.target[2] - v.pos[2];
    const fl = Math.hypot(fx, fz);
    const right = [-fz / fl, 0, fx / fl];
    const depth = Math.hypot(fx, v.target[1] - v.pos[1], fz);
    const across = 0.9 * tanY * WIDE_REF_ASPECT * depth;
    const at = (k: number, y: number) => [
      v.target[0] + right[0] * across * k,
      y,
      v.target[2] + right[2] * across * k,
    ];
    const other = [at(0.8, 0), at(0.95, 5), at(1, 0)];
    expect(
      frameEdge(v.pos, v.target, other, tanY * WIDE_REF_ASPECT, tanY)
    ).toBeLessThanOrEqual(1);
    for (const aspect of [390 / 844, 744 / 1133]) {
      const alone = portraitFit(v, pts, aspect, FOV, PUSH_IN.establishing);
      const two = portraitFit(
        v,
        pts,
        aspect,
        FOV,
        PUSH_IN.establishing,
        undefined,
        other
      );
      expect(two.wide).toBe(true);
      expect(two.back).toBeGreaterThan(alone.back);
      expect(two.back).toBeLessThanOrEqual(PORTRAIT_FIT_TWO_MAX);
      // Both whole through the shot's move.
      const u = view([0, 0, 0], [0, 0, 0]);
      standShot(v, two.back, two.pan, 0, u.pos, u.target);
      for (let t = 0; t <= 60; t += 2) {
        const m = shotMove(u, "establishing", t, t);
        expect(
          frameEdge(m.pos, m.target, [...pts, ...other], tanY * aspect, tanY)
        ).toBeLessThanOrEqual(PORTRAIT_FILL + 0.01);
      }
    }
  });

  it("a close two-ship shot (the Stockholm closing in) holds both as landscape does (1.53)", () => {
    // The rig's numbers for the Andrea Doria's "doria-closing" 6 s before
    // the blow, on a phone (390×844): too close to hold all of her even on
    // a landscape iPad, the Stockholm in the shot beside her.
    const v = view([136.21, 34, 120], [-38.26, 8, 63.32]);
    const her = [
      [-176.79, 28, 13.85],
      [37.41, 28, 13.85],
      [-176.79, 28, -13.85],
      [37.41, 28, -13.85],
      [-176.79, 0, 13.85],
      [37.41, 0, 13.85],
      [-176.79, 0, -13.85],
      [37.41, 0, -13.85],
    ];
    const stockholm = [
      [1.57, 0, 58.9],
      [-43.73, 5, 126.05],
      [-87.95, 0, 191.61],
    ];
    const aspect = 390 / 844;
    const tanY = Math.tan((FOV * Math.PI) / 360);
    const wideX = tanY * WIDE_REF_ASPECT;
    expect(frameEdge(v.pos, v.target, her, wideX, tanY)).toBeGreaterThan(1);
    const alone = portraitFit(v, her, aspect, FOV, moveReach("default"));
    expect(alone.back).toBe(portraitPullBack(aspect));
    const two = portraitFit(
      v,
      her,
      aspect,
      FOV,
      moveReach("default"),
      undefined,
      stockholm
    );
    expect(two.wide).toBe(true);
    expect(two.back).toBeGreaterThan(alone.back);
    // What landscape holds of both ships, inside the phone's frame.
    const held = [...her, ...stockholm]
      .map((p) => clipToFrame(v.pos, v.target, p, wideX, tanY))
      .filter((p): p is number[] => p !== null);
    const u = view([0, 0, 0], [0, 0, 0]);
    standShot(v, two.back, two.pan, 0, u.pos, u.target);
    expect(
      frameEdge(u.pos, u.target, held, tanY * aspect, tanY)
    ).toBeLessThanOrEqual(1);
    // The Stockholm's stem and middle whole on the phone.
    expect(
      frameEdge(u.pos, u.target, stockholm.slice(0, 2), tanY * aspect, tanY)
    ).toBeLessThanOrEqual(1);
  });

  it("clipToFrame pulls a point in to the frame's edge at its depth", () => {
    const pos = [0, 0, 0];
    const target = [0, 0, -100];
    const tan = Math.tan((FOV * Math.PI) / 360);
    expect(clipToFrame(pos, target, [5, 2, -50], tan, tan)).toEqual([
      5, 2, -50,
    ]);
    const q = clipToFrame(pos, target, [500, 0, -50], tan, tan)!;
    expect(q[2]).toBeCloseTo(-50, 6);
    expect(frameEdge(pos, target, [q], tan, tan)).toBeCloseTo(1, 6);
    expect(clipToFrame(pos, target, [0, 0, 10], tan, tan)).toBeNull();
  });

  it("leaves out a second ship the landscape shot does not show (1.53)", () => {
    const v = shotView("establishing", ctx(0, true));
    // Far behind the camera's back: in no shot.
    const behind = [
      v.pos[0] * 3 - v.target[0] * 2,
      0,
      v.pos[2] * 3 - v.target[2] * 2,
    ];
    for (const aspect of [390 / 844, 744 / 1133]) {
      const alone = portraitFit(v, pts, aspect, FOV, PUSH_IN.establishing);
      const two = portraitFit(
        v,
        pts,
        aspect,
        FOV,
        PUSH_IN.establishing,
        undefined,
        [behind]
      );
      expect(two).toEqual(alone);
    }
  });

  it("lets her fill an iPad held upright far more than the fixed pull-back", () => {
    const aspect = 744 / 1133;
    const v = shotView("establishing", ctx(0, true));
    const old = view([0, 0, 0], [0, 0, 0]);
    standShot(v, portraitPullBack(aspect), 0, 0, old.pos, old.target);
    expect(across(old, aspect).share).toBeLessThan(0.6);
    const { u } = stood(v, aspect, "establishing");
    expect(across(u, aspect).share).toBeGreaterThan(0.8);
  });

  it("leaves landscape screens as they were", () => {
    const v = shotView("establishing", ctx(0, true));
    for (const aspect of [1, 1.1, 1180 / 820, 844 / 390]) {
      const f = portraitFit(v, pts, aspect, FOV, PUSH_IN.establishing);
      expect(f.back).toBe(portraitPullBack(aspect));
      expect(f.pan).toBe(0);
    }
  });

  it("keeps the fixed pull-back for a close shot that crops her by design", () => {
    const v = shotView("along-hull", ctx(900));
    for (const aspect of [390 / 844, 744 / 1133]) {
      const f = portraitFit(v, pts, aspect, FOV, moveReach("along"));
      expect(f.back).toBe(portraitPullBack(aspect));
      expect(f.pan).toBe(0);
    }
    // Nothing of her above the sea: the same.
    const f = portraitFit(v, [], 0.5, FOV);
    expect(f.back).toBe(portraitPullBack(0.5));
  });

  it("stands as the rig did with the fixed pull-back and no turn", () => {
    const v = view([200, 30, 150], [0, 10, 0]);
    const u = view([0, 0, 0], [0, 0, 0]);
    standShot(v, 1.5, 0, 0, u.pos, u.target);
    expect(u.pos[0]).toBeCloseTo(300, 9);
    expect(u.pos[1]).toBe(30);
    expect(u.pos[2]).toBeCloseTo(225, 9);
    expect(u.target).toEqual([0, 10, 0]);
  });
});
