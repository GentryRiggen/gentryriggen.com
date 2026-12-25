import { arizona } from "@/lib/shipwreck/ships/arizona";
import { simulate } from "@/lib/shipwreck/sim/run";
import { memorialRealT } from "@/lib/shipwreck/story";
import {
  harbourGeometry,
  memorialGeometry,
  vestalGeometry,
} from "../pearlMesh";
import { PEARL_SHOTS, pearlShot, pearlView } from "../pearlShots";

describe("the Arizona's morning on camera", () => {
  const track = simulate(arizona, arizona.realNight);
  const end = track.frames[track.frames.length - 1].t;

  it("shows the morning, the raid, the blast, the fire, her rest and today", () => {
    const seen: string[] = [];
    for (let t = 0; t <= end; t += 5) {
      const shot = pearlShot(track, t);
      if (!seen.includes(shot)) seen.push(shot);
    }
    expect([...seen].sort()).toEqual([...PEARL_SHOTS].sort());
    expect(seen[0]).toBe("pearl-morning");
    expect(seen[seen.length - 1]).toBe("pearl-today");
    expect(memorialRealT(track, arizona)).not.toBeNull();
  });

  it("always stands off to port, on the sunlit side, over the water", () => {
    for (const f of track.frames.filter((_, i) => i % 50 === 0))
      for (const shot of PEARL_SHOTS)
        for (const wall of [0, 30, 60, 90]) {
          const v = pearlView(shot, {
            t: f.t,
            wall,
            bodies: f.bodies,
            breakX: null,
            seaDepthM: 13,
            ship: "arizona",
          });
          expect(v.pos[1]).toBeGreaterThan(8);
          // Port is −z (she lies along x).
          expect(v.pos[2]).toBeLessThan(-60);
        }
  });

  it("builds the harbour with whole numbers and not too many triangles", () => {
    for (const [g, most] of [
      [harbourGeometry(arizona.beam), 16000],
      [vestalGeometry(arizona.beam), 4000],
      [memorialGeometry(), 3000],
    ] as const) {
      const p = g.getAttribute("position");
      expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
      expect(p.count / 3).toBeLessThan(most);
    }
  });
});
