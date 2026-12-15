import {
  ENDURANCE_LEAD_TIMES as L,
  ENDURANCE_TIMES as T,
  endurance,
} from "@/lib/shipwreck/ships/endurance";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { cinematicHit, cinematicShot, type ShotContext } from "../cameraMath";
import { CAMP, CRACK } from "../enduranceIce";
import {
  ENDURANCE_SHOTS,
  enduranceShot,
  enduranceView,
} from "../enduranceShots";

const SANK = 4921.4;
const track = {
  events: [{ kind: "bow-lands", t: 4997.5 }],
  sankAtT: SANK,
  brokeAtT: null,
} as unknown as Parameters<typeof cinematicShot>[0];

const pose: BodyPose = {
  part: "whole",
  x: 0,
  y: 0,
  z: -endurance.draught,
  roll: 0,
  pitch: 0,
  yaw: 0,
};
const ctx = (t: number): ShotContext => ({
  t,
  wall: 0,
  bodies: [pose],
  breakX: null,
  seaDepthM: endurance.seaDepthM,
  ship: "endurance",
});

describe("the Endurance's shots", () => {
  it("follows her month in the ice", () => {
    const at = (t: number) => enduranceShot(track, t);
    expect(at(T.heel)).toBe("ice-heel");
    expect(at(T.squeeze)).toBe("ice-squeeze");
    expect(at(T.planks)).toBe("ice-cracks");
    expect(at(T.penguins + 20)).toBe("ice-penguins");
    expect(at(T.boatsDown + 30)).toBe("ice-boats");
    expect(at(T.climax)).toBe("ice-cracks");
    expect(at(T.climax + 40)).toBe("ice-squeeze");
    expect(at(T.abandon)).toBe("ice-camp");
    expect(at(T.camp + 60)).toBe("ice-stern-light");
    expect(at(T.mastsFall + 5)).toBe("ice-masts");
    expect(at(T.oceanCamp + 10)).toBe("ice-buried");
    expect(at(T.release)).toBe("ice-dive");
    expect(at(SANK + 10)).toBe("ice-dive");
    expect(at(SANK + 25)).toBe("follow-bow");
    expect(at(4997.5)).toBe("wreck");
  });

  it("plays from the start of her run (the ice heels her before any hole)", () => {
    expect(cinematicHit(0, "crushed", false)).toBe(true);
    expect(cinematicHit(0, "crushed", true)).toBe(false);
    expect(cinematicShot(track, T.heel, "endurance", true)).toBe("ice-heel");
    expect(cinematicShot(track, T.heel, "endurance", false)).toBe("ice-calm");
  });

  it("stands over the ice in every shot of hers", () => {
    for (const shot of ENDURANCE_SHOTS) {
      const v = enduranceView(shot, ctx(100));
      expect(v.pos[1]).toBeGreaterThan(1.5);
    }
  });

  it("sees her from her port side at the heel", () => {
    // Port is three -z.
    expect(enduranceView("ice-heel", ctx(T.heel)).pos[2]).toBeLessThan(-30);
  });

  it("puts the penguins between the camera and her", () => {
    const v = enduranceView("ice-penguins", ctx(T.penguins + 20));
    const d = (x: number, z: number) => Math.hypot(v.pos[0] - x, v.pos[2] - z);
    expect(d(CRACK.x, CRACK.z)).toBeLessThan(d(0, 0));
    expect(d(CRACK.x, CRACK.z)).toBeLessThan(25);
  });

  it("stands beyond the camp, and dives with her from its side", () => {
    for (const shot of ["ice-camp", "ice-dive"] as const) {
      const v = enduranceView(shot, ctx(T.abandon));
      // On the camp's side of her: the same way off as the camp.
      expect(v.pos[0] * CAMP.x + v.pos[2] * CAMP.z).toBeGreaterThan(0);
    }
    const camp = enduranceView("ice-camp", ctx(T.abandon));
    expect(Math.hypot(camp.pos[0], camp.pos[2])).toBeGreaterThan(
      Math.hypot(CAMP.x, CAMP.z)
    );
  });

  it('follows her up the lead in her What if "The ice lets go"', () => {
    const free = {
      events: [],
      sankAtT: null,
      brokeAtT: null,
    } as unknown as Parameters<typeof cinematicShot>[0];
    expect(cinematicShot(free, 100, "endurance", true, true)).toBe("ice-days");
    expect(cinematicShot(free, L.lead, "endurance", true, true)).toBe(
      "ice-lead"
    );
    expect(cinematicShot(free, L.shelter, "endurance", true, true)).toBe(
      "ice-lead"
    );
    // Behind her, looking ahead (three +x is her heading).
    const v = enduranceView("ice-lead", ctx(L.sails));
    expect(v.pos[0]).toBeLessThan(0);
    expect(v.target[0]).toBeGreaterThan(30);
  });
});
