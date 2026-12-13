import type { BodyPose, SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import { VASA_GUSTS, VASA_TIMES, VASA_WIND } from "@/lib/shipwreck/ships/vasa";
import {
  boatPoseAt,
  enToThree,
  HARBOUR_BOATS,
  ROW_MS,
  STOCKHOLM_ISLANDS,
  STOCKHOLM_SHORES,
  STOCKHOLM_SPIRES,
  type BoatPose,
  type EN,
} from "../stockholmLayout";
import {
  firstWaterT,
  gustDarkness,
  gustShare,
  gustShareAt,
  heelPastT,
  rescueOf,
  upwindDir,
} from "../vasaMoments";
import { VASA_SHOT_TIMES, vasaShot } from "../vasaShots";
import type { ShotContext } from "../cameraMath";
import { vasaBridgeView, vasaSternView } from "../vasaShots";

/** Inside a closed outline (even-odd). */
function inside(p: EN, outline: readonly EN[]): boolean {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, yi] = outline[i];
    const [xj, yj] = outline[j];
    if (
      yi > p[1] !== yj > p[1] &&
      p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi
    )
      hit = !hit;
  }
  return hit;
}

/** A metre east and north `d` m along her heading from the origin. */
function along(d: number): EN {
  const h = (100 * Math.PI) / 180;
  return [Math.sin(h) * d, Math.cos(h) * d];
}

describe("Stockholm harbour's layout", () => {
  it("turns east and north into her frame: her course is +x, Södermalm (south) +z", () => {
    const [x, z] = enToThree(...along(250));
    expect(x).toBeCloseTo(250);
    expect(z).toBeCloseTo(0);
    // Due south of her is to starboard (+z) and a little ahead.
    const [, zs] = enToThree(0, -100);
    expect(zs).toBeGreaterThan(90);
  });

  it("keeps her course and the wreck site on open water", () => {
    for (const d of [-60, 0, 120, 250, 280]) {
      const p = along(d);
      for (const isl of STOCKHOLM_ISLANDS)
        expect([isl.id, d, inside(p, isl.outline)]).toEqual([isl.id, d, false]);
      for (const s of STOCKHOLM_SHORES)
        for (const q of s.points)
          expect(Math.hypot(q[0] - p[0], q[1] - p[1])).toBeGreaterThan(120);
    }
  });

  it("puts the Tre Kronor's tower on the town's island, the tallest spire", () => {
    const town = STOCKHOLM_ISLANDS.find((i) => i.id === "stadsholmen")!;
    const tk = STOCKHOLM_SPIRES.find((s) => s.id === "tre-kronor")!;
    expect(inside([tk.e, tk.n], town.outline)).toBe(true);
    for (const s of STOCKHOLM_SPIRES)
      expect(s.tipM).toBeLessThanOrEqual(tk.tipM);
  });

  it("rows the rescuers over to her only once she has gone over", () => {
    const rescue = { t: 117, x: 250, z: 0 };
    const out: BoatPose = { x: 0, z: 0, yaw: 0, rowing: false };
    HARBOUR_BOATS.forEach((b, k) => {
      const before = { ...boatPoseAt(k, 100, rescue, out) };
      if (b.kind === "sail") {
        // Sailing on along her heading, rescue or not.
        const later = boatPoseAt(k, 110, null, out);
        expect(
          Math.hypot(later.x - before.x, later.z - before.z)
        ).toBeGreaterThan(5);
        return;
      }
      expect([before.x, before.z]).toEqual([b.x, b.z]);
      const after = { ...boatPoseAt(k, 400, rescue, out) };
      const d0 = Math.hypot(b.x - rescue.x, b.z - rescue.z);
      const d1 = Math.hypot(after.x - rescue.x, after.z - rescue.z);
      if (b.rescues) {
        expect(d1).toBeLessThan(d0);
        expect(d1).toBeGreaterThanOrEqual(17.9);
        // An easy stroke: never faster than ROW_MS.
        const mid = { ...boatPoseAt(k, rescue.t + 30, rescue, out) };
        expect(Math.hypot(mid.x - b.x, mid.z - b.z)).toBeLessThanOrEqual(
          30 * ROW_MS + 1e-6
        );
      } else expect(d1).toBeCloseTo(d0);
      // No rescue (a What if she rides out): every boat stays put.
      const still = boatPoseAt(k, 400, null, out);
      expect([still.x, still.z]).toEqual([b.x, b.z]);
    });
  });
});

describe("the Vasa's moments", () => {
  const [g1] = VASA_GUSTS;

  it("shapes each gust as the sim does: rise, hold, fall", () => {
    expect(gustShare(g1, g1.t)).toBe(0);
    expect(gustShare(g1, g1.t + g1.riseS / 2)).toBeCloseTo(0.5);
    expect(gustShare(g1, g1.t + g1.riseS + 1)).toBe(1);
    expect(gustShare(g1, g1.t + g1.riseS + g1.holdS + g1.fallS + 1)).toBe(0);
  });

  it("sweeps the front down the wind: upwind water feels it first", () => {
    const t = g1.t + 1;
    expect(gustShareAt(g1, t, 60)).toBeGreaterThan(gustShareAt(g1, t, 0));
    expect(gustShareAt(g1, t, -60)).toBe(0);
  });

  it("darkens the stronger gust more, the first still plain", () => {
    const [d1, d2] = gustDarkness(VASA_WIND);
    expect(d1).toBeGreaterThanOrEqual(0.55);
    expect(d2).toBeGreaterThan(d1);
    expect(d2).toBeCloseTo(1);
  });

  it("brings the wind from her starboard beam (+z)", () => {
    const [x, z] = upwindDir(VASA_WIND);
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
  });

  it("finds when the sea comes in and when she goes over, and where", () => {
    const body = (x: number): BodyPose =>
      ({ part: "whole", x, y: 2, z: -30 }) as BodyPose;
    const frames = [
      { t: 0, listDeg: -3, waterAboardT: 0, bodies: [body(0)] },
      { t: 104, listDeg: -14, waterAboardT: 3, bodies: [body(104)] },
      { t: 118, listDeg: -60, waterAboardT: 80, bodies: [body(118)] },
      { t: 260, listDeg: -2, waterAboardT: 900, bodies: [body(253)] },
    ] as unknown as SimFrame[];
    expect(firstWaterT(frames)).toBe(104);
    expect(heelPastT(frames)).toBe(118);
    expect(rescueOf({ frames })).toEqual({ t: 118, x: 253, z: -2 });
    expect(rescueOf({ frames: frames.slice(0, 2) })).toBeNull();
  });
});

describe("the Vasa's shots", () => {
  const frames = [
    { t: 0, listDeg: -3, waterAboardT: 0 },
    { t: 104, listDeg: -14, waterAboardT: 3 },
    { t: 118, listDeg: -60, waterAboardT: 80 },
  ] as unknown as SimFrame[];
  const track = { sankAtT: 242.6, frames } as Pick<
    SimTrack,
    "sankAtT" | "frames"
  >;

  it("runs sail, gust, ports, over and gone at her own moments", () => {
    const at = (t: number) => vasaShot(track, t);
    expect(at(0)).toBe("vasa-sail");
    expect(at(VASA_TIMES.gust1 + VASA_SHOT_TIMES.gust)).toBe("vasa-gust");
    expect(at(95)).toBe("vasa-gust");
    expect(at(104 + VASA_SHOT_TIMES.ports)).toBe("vasa-ports");
    expect(at(118)).toBe("vasa-over");
    expect(at(242.6 + VASA_SHOT_TIMES.gone)).toBe("vasa-gone");
  });

  it("goes back under sail once the last gust has passed if she rides it out", () => {
    const calm = {
      sankAtT: null,
      frames: [{ t: 0, listDeg: -3, waterAboardT: 0 }],
    } as unknown as Pick<SimTrack, "sankAtT" | "frames">;
    expect(vasaShot(calm, VASA_TIMES.gust2 + 1)).toBe("vasa-gust");
    expect(vasaShot(calm, VASA_TIMES.gust2 + VASA_SHOT_TIMES.sails)).toBe(
      "vasa-sail"
    );
  });

  it("stands her bridge and stern views on her own decks, looking forward", () => {
    const b = {
      part: "whole",
      x: 0,
      y: 0,
      z: 0,
      roll: 0,
      pitch: 0,
      yaw: 0,
    } as BodyPose;
    const ctx = { bodies: [b], wall: 0 } as unknown as ShotContext;
    for (const v of [vasaBridgeView(ctx), vasaSternView(ctx)]) {
      // Over her quarterdeck or poop (14.2 m and up), inside her beam.
      expect(v.pos[1]).toBeGreaterThan(15);
      expect(Math.abs(v.pos[2])).toBeLessThan(4);
      expect(v.target[0]).toBeGreaterThan(v.pos[0]);
    }
  });
});
