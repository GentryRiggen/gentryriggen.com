import { mary } from "@/lib/shipwreck/ships/mary";
import { simulate } from "@/lib/shipwreck/sim/run";
import { sampleTrack, type BodyPose } from "@/lib/shipwreck/sim/track";
import {
  cinematicHit,
  cinematicShot,
  shotView,
  threeToShip,
  type ShotContext,
} from "../cameraMath";
import {
  GALE_SHOTS,
  GALE_SHOT_TIMES,
  galeShot,
  galeStrikeT,
  maryBridgeView,
  marySternView,
} from "../galeShots";

/**
 * The Queen Mary's gale on camera (README "The Queen Mary's gale"): the
 * shots follow the run's own wave (the blow's time), the wave shots stand
 * on its side, and the heel is seen from ahead.
 */

const real = simulate(mary, []);
const ahead = simulate(mary, [], { wave: "ahead" });
const strike = galeStrikeT(real)!;

const ctxOf = (t: number, bodies?: BodyPose[]): ShotContext => ({
  t,
  wall: 12,
  bodies: bodies ?? sampleTrack(real, Math.max(0, t)).bodies,
  breakX: null,
  seaDepthM: mary.seaDepthM,
  ship: "mary",
});

describe("the Queen Mary's shots", () => {
  it("follow the run's wave: the gale, the wave, the hit, the heel, the roll, on", () => {
    expect(strike).toBeGreaterThan(0);
    expect(galeShot(real, -50)).toBe("gale");
    expect(galeShot(real, strike + GALE_SHOT_TIMES.wave + 0.1)).toBe(
      "gale-wave"
    );
    expect(galeShot(real, strike - 1)).toBe("gale-hit");
    expect(galeShot(real, strike + 4)).toBe("gale-heel");
    expect(galeShot(real, strike + 30)).toBe("gale-roll");
    expect(galeShot(real, 200)).toBe("gale-on");
    // From ahead: no blow, so no wave shots.
    expect(galeStrikeT(ahead)).toBeNull();
    expect(galeShot(ahead, strike)).toBe("gale");
    expect(galeShot(ahead, 200)).toBe("gale-on");
  });

  it("frames her peak heel from ahead, when she lies furthest over", () => {
    let peak = real.frames[0];
    for (const f of real.frames)
      if (Math.abs(f.listDeg) > Math.abs(peak.listDeg)) peak = f;
    expect(galeShot(real, peak.t)).toBe("gale-heel");
    const v = shotView("gale-heel", ctxOf(peak.t, peak.bodies));
    const cam = threeToShip(peak.bodies[0], v.pos);
    // Well forward of her stem, near her centre line.
    expect(cam[0]).toBeGreaterThan(mary.loa / 2 + 100);
    expect(Math.abs(cam[1])).toBeLessThan(120);
  });

  it("stand on the wave's side (starboard) for the wave and its hit", () => {
    for (const shot of ["gale-wave", "gale-hit"] as const) {
      const ctx = ctxOf(strike - 5);
      const v = shotView(shot, ctx);
      const cam = threeToShip(ctx.bodies[0], v.pos);
      expect(cam[1]).toBeLessThan(-mary.beam);
      // High over the crest (28 m from trough to crest).
      expect(v.pos[1]).toBeGreaterThan(40);
    }
  });

  it("are her own in her story, and the gale only on the title's stage", () => {
    for (const s of GALE_SHOTS)
      expect(shotView(s, ctxOf(10)).pos).toHaveLength(3);
    expect(cinematicShot(real, strike + 4, "mary", true)).toBe("gale-heel");
    expect(cinematicShot(real, strike + 4, "mary", false)).toBe("gale");
    // Nothing opens her: her run is a run because of the blow.
    expect(cinematicHit(0, mary.cause, false, true)).toBe(true);
    expect(cinematicHit(0, mary.cause, true, true)).toBe(false);
    // (Without a blow, a wave ship with no openings is as before.)
    expect(cinematicHit(0, "wave", false)).toBe(false);
  });

  it("put her bridge and stern cameras on her starboard (high) side, inside her beam", () => {
    const ctx = ctxOf(0);
    for (const v of [maryBridgeView(ctx), marySternView(ctx)]) {
      const p = threeToShip(ctx.bodies[0], v.pos);
      expect(p[1]).toBeLessThan(0);
      expect(Math.abs(p[1])).toBeLessThan(mary.beam / 2);
      expect(p[2]).toBeGreaterThan(mary.depth);
    }
  });
});
