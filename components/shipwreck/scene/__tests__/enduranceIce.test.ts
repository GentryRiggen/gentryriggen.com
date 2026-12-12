import {
  ENDURANCE_LEAD_PATH,
  ENDURANCE_LEAD_TIMES as L,
  ENDURANCE_TIMES as T,
  endurance,
} from "@/lib/shipwreck/ships/endurance";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import {
  CAMP,
  CRACK,
  ENDURANCE_SCENE_CUES,
  FALL_S,
  FREE_LEAD,
  PENGUINS,
  RIG_FALLS,
  footprintOf,
  freeLeadOpenAt,
  iceBlocks,
  iceBoatPlace,
  iceClosedAt,
  leadOpenAt,
  leadSizeOf,
  penguinPoseInto,
  rigTurnInto,
  squeezeAt,
  type PenguinPose,
  type RigTurn,
} from "../enduranceIce";

const SANK = 4921.4;

describe("the Endurance's pack ice", () => {
  it("knows her footprint (44 m, 7.6 m beam)", () => {
    const fp = footprintOf(endurance);
    expect(fp.bow - fp.stern).toBeGreaterThan(40);
    expect(fp.bow - fp.stern).toBeLessThan(48);
    expect(fp.half).toBeCloseTo(endurance.beam / 2);
    expect(fp.hb((fp.bow + fp.stern) / 2)).toBeGreaterThan(fp.half * 0.8);
    expect(fp.hb(fp.bow + 1)).toBe(0);
  });

  it("opens a lead round her at the release and closes it after her", () => {
    expect(leadOpenAt(T.release - 30, SANK)).toBe(0);
    expect(leadOpenAt(T.release + 10, SANK)).toBe(1);
    expect(leadOpenAt(SANK, SANK)).toBe(1);
    expect(leadOpenAt(iceClosedAt(SANK), SANK)).toBe(0);
    expect(leadOpenAt(iceClosedAt(SANK) + 100, SANK)).toBe(0);
    // Wide enough for her to go down through it.
    const [a, b] = leadSizeOf(footprintOf(endurance));
    expect(a).toBeGreaterThan(30);
    expect(b).toBeGreaterThan(endurance.beam / 2 + 5);
  });

  it("heaps ice against her from the heel, gone as the lead opens", () => {
    const blocks = iceBlocks(endurance, SANK);
    const heaps = blocks.filter((b) => Number.isFinite(b.from));
    const there = (t: number) =>
      heaps.filter((b) => t >= b.from && t < b.to).length;
    expect(there(T.heel - 1)).toBe(0);
    expect(there(T.heel + 30)).toBeGreaterThan(20);
    // More from 24 October, more again over her bows by November.
    expect(there(T.squeeze + 30)).toBeGreaterThan(there(T.heel + 30));
    expect(there(T.oceanCamp + 30)).toBeGreaterThan(there(T.planks + 30));
    // At the heel the ice is heaped on her starboard side (three +z).
    const atHeel = heaps.filter((b) => b.from < T.heel + 30);
    const starboard = atHeel.filter((b) => b.z > 0).length;
    expect(starboard).toBeGreaterThan(atHeel.length * 0.7);
    // Her bows buried in November: blocks over her forecastle.
    const fp = footprintOf(endurance);
    const overBows = heaps.filter(
      (b) =>
        b.from < T.oceanCamp + 30 &&
        b.to > T.oceanCamp + 30 &&
        b.x > fp.bow - 8 &&
        Math.abs(b.z) < fp.half
    );
    expect(overBows.length).toBeGreaterThan(10);
    // None in the open lead; a jumble where she was after.
    expect(there(T.release + 10)).toBe(0);
    expect(there(iceClosedAt(SANK) + 1)).toBe(40);
  });

  it("keeps the ridges off her pool, the camp and the penguins' crack", () => {
    const ridges = iceBlocks(endurance, SANK).filter(
      (b) => !Number.isFinite(b.from)
    );
    expect(ridges.length).toBeGreaterThan(500);
    for (const b of ridges) {
      expect(Math.abs(b.x) < 50 && Math.abs(b.z) < 45).toBe(false);
      expect(Math.hypot(b.x - CAMP.x, b.z - CAMP.z)).toBeGreaterThan(54);
      expect(Math.hypot(b.x - CRACK.x, b.z - CRACK.z)).toBeGreaterThan(21);
    }
  });

  it('opens a long lead ahead of her in her What if "The ice lets go"', () => {
    expect(freeLeadOpenAt(L.lead - 10)).toBe(0);
    expect(freeLeadOpenAt(L.sails)).toBe(1);
    // Her whole path up the lead, bow and all, lies in open water.
    const fp = footprintOf(endurance);
    const [a, b] = FREE_LEAD;
    for (const [, x] of ENDURANCE_LEAD_PATH) {
      const bow = x + fp.bow + 5;
      expect((bow / a) ** 2 + (fp.half / b) ** 2).toBeLessThan(0.8);
    }
    // No heaps (no squeeze); the ridges in its way break up as it opens.
    const blocks = iceBlocks(endurance, null, true);
    expect(blocks.every((k) => !Number.isFinite(k.from))).toBe(true);
    const inLead = blocks.filter((k) => (k.x / a) ** 2 + (k.z / b) ** 2 < 1);
    expect(inLead.length).toBeGreaterThan(0);
    for (const k of inLead) expect(k.to).toBeLessThan(L.lead);
  });

  it("lays the heaps along any ship in her story", () => {
    const fp = footprintOf(titanic);
    const blocks = iceBlocks(titanic, null);
    const late = blocks.filter(
      (b) => Number.isFinite(b.from) && b.to < Infinity && b.x > fp.bow - 30
    );
    expect(late.length).toBeGreaterThan(10);
  });
});

describe("the penguins", () => {
  const pose = (i: number, t: number): PenguinPose =>
    penguinPoseInto(i, t, {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      shown: 0,
      walking: false,
    });

  it("come out of the crack about 100 m off at 19:05 on 26 October", () => {
    expect(pose(0, T.penguins - 1).shown).toBe(0);
    for (let i = 0; i < PENGUINS; i += 1) {
      const p = pose(i, T.penguins + 25);
      expect(p.shown).toBe(1);
      const d = Math.hypot(p.x, p.z);
      expect(d).toBeGreaterThan(70);
      expect(d).toBeLessThan(110);
    }
  });

  it("walk toward her, then stand calling, then go back", () => {
    const a = pose(3, T.penguins + 10);
    const b = pose(3, T.penguins + 60);
    expect(Math.hypot(b.x, b.z)).toBeLessThan(Math.hypot(a.x, a.z));
    expect(a.walking).toBe(true);
    expect(b.walking).toBe(false);
    expect(pose(3, T.boatsDown + 80).shown).toBe(0);
  });
});

describe("the camp and the boats on the ice", () => {
  it("puts the boats by her from 21:00 on 26 October, then at the camp", () => {
    expect(iceBoatPlace(0, T.boatsDown - 1)).toBeNull();
    const near = iceBoatPlace(0, T.boatsDown + 1);
    expect(near && Math.hypot(near.x, near.z)).toBeLessThan(40);
    const camp = iceBoatPlace(2, T.abandon + 1);
    expect(camp && Math.hypot(camp.x - CAMP.x, camp.z - CAMP.z)).toBeLessThan(
      30
    );
  });

  it("pitches the camp off her starboard bow, near enough to frame", () => {
    expect(CAMP.x).toBeGreaterThan(0);
    expect(CAMP.z).toBeGreaterThan(0);
    const d = Math.hypot(CAMP.x, CAMP.z);
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(200);
  });
});

describe("her rig coming down", () => {
  const turn = (part: string, t: number, still = false): RigTurn =>
    rigTurnInto(part, t, still, {
      x: 0,
      y: 0,
      z: 0,
      shown: true,
      wiresGone: false,
    });

  it("loses the rudder at the climax", () => {
    expect(turn("rudder", T.climax - 1).shown).toBe(true);
    expect(turn("rudder", T.climax).shown).toBe(false);
  });

  it("brings the fore-top, the fore-yard and the mainmast down on 28 Oct", () => {
    expect(turn("fore-top", T.mastsFall - 1).x).toBe(0);
    const half = turn("fore-top", T.mastsFall + FALL_S / 2).x;
    const down = turn("fore-top", T.mastsFall + FALL_S).x;
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(down);
    expect(down).toBeGreaterThan(Math.PI * 0.8);
    expect(Math.abs(turn("fore-yard", T.mastsFall + 30).x)).toBeGreaterThan(
      1.3
    );
    expect(turn("main-upper", RIG_FALLS.mainUpper - 0.1).x).toBe(0);
    expect(turn("main-upper", RIG_FALLS.mainUpper + FALL_S).x).toBeGreaterThan(
      1.5
    );
  });

  it("swings the bowsprit square to port, and stands the rest", () => {
    const b = turn("bowsprit", T.lightCut + FALL_S);
    expect(b.y).toBeGreaterThan(1.3);
    expect(turn("mizzen", T.release).x).toBe(0);
    expect(turn("fore-lower", T.release).x).toBe(0);
  });

  it("goes straight to the end with reduced motion", () => {
    expect(turn("fore-top", T.mastsFall + 0.1, true).x).toBe(
      turn("fore-top", T.mastsFall + 60).x
    );
  });
});

describe("the ice's sounds", () => {
  it("squeezes hardest at the heel, the squeeze, the planks and the climax", () => {
    for (const t of [T.heel, T.squeeze, T.planks, T.climax])
      expect(squeezeAt(t)).toBeGreaterThan(0.85);
    expect(squeezeAt(T.oceanCamp + 100)).toBeLessThan(0.4);
    expect(squeezeAt(T.release + 60)).toBe(0);
  });

  it("cracks on 24 and 26-27 October and crashes as the masts fall", () => {
    const at = (cue: string) =>
      ENDURANCE_SCENE_CUES.filter((c) => c.cue === cue).map((c) => c.t);
    expect(at("crack").some((t) => t >= T.squeeze && t < T.pumps)).toBe(true);
    expect(at("crack").some((t) => t >= T.planks && t < T.abandon)).toBe(true);
    expect(at("mastCrash").every((t) => t > T.mastsFall)).toBe(true);
    expect(at("penguin").every((t) => t > T.penguins)).toBe(true);
    const ts = ENDURANCE_SCENE_CUES.map((c) => c.t);
    expect([...ts].sort((a, b) => a - b)).toEqual(ts);
  });
});
