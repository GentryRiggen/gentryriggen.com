import { Matrix4, Object3D, Vector3 } from "three";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { sampleTrack, type SimTrack } from "@/lib/shipwreck/sim/track";
import { CUES, LONGEST_S, SCORE } from "../score";
import { FILM_S, filmAt, SHOTS, shotStart } from "../film";
import {
  createLeapState,
  edgeAt,
  leaperAt,
  planLeap,
  RESCUE,
  rescueBoatAt,
  type LeapPlan,
} from "../leapers";
import { netsOf } from "../carpathia";

/** The film (1.82): its cut, its jumping crowd and its music. */

let track: SimTrack;
let plan: LeapPlan;
const matrixAt = (t: number): Matrix4 => {
  const f = sampleTrack(track, t);
  const o = new Object3D();
  applyBodyPose(o, f.bodies.find((b) => b.part === "stern") ?? f.bodies[0]);
  o.updateMatrix();
  return o.matrix.clone();
};

beforeAll(() => {
  const store = createPlaybackStore();
  store.getState().start(titanic, titanic.realNight, {});
  while (!store.getState().done) store.getState().pump(500);
  track = store.getState().track!;
  plan = planLeap(
    (t, p) => p.applyMatrix4(matrixAt(t)),
    track.brokeAtT!,
    track.breakX!,
    20
  );
}, 60_000);

describe("the cut", () => {
  it("shows every shot in turn, the rescue last", () => {
    SHOTS.forEach((s, i) => {
      expect(s.t1).toBeGreaterThan(s.t0);
      expect(filmAt(shotStart(i) + 0.01).index).toBe(i);
    });
    const last = SHOTS[SHOTS.length - 1];
    expect(last.t0).toBeGreaterThanOrEqual(RESCUE.from);
    expect(last.t1).toBeGreaterThanOrEqual(RESCUE.to);
  });
});

describe("the crowd", () => {
  it("is a great many people, all jumping while the film shows it", () => {
    expect(plan.people.length).toBeGreaterThan(700);
    for (const o of plan.people) {
      expect(SHOTS.some((s) => o.jumpT >= s.t0 - 11 && o.jumpT <= s.t1)).toBe(
        true
      );
      expect(o.hitT).toBeLessThan(RESCUE.from);
    }
  });

  it("jumps from a height the sea will take, clear of her side", () => {
    for (const o of plan.people) {
      expect(o.p0.y).toBeGreaterThan(2);
      expect(o.p0.y).toBeLessThan(35);
      const at = matrixAt(o.hitT);
      const s = leaperAt(plan, o, o.hitT - 0.01, 0, at, createLeapState());
      const inHer = s.p.clone().applyMatrix4(at.clone().invert());
      const isInside =
        Math.abs(inHer.z) < edgeAt(inHer.x) - 0.5 &&
        inHer.y > 0 &&
        inHer.y < 22 &&
        Math.abs(inHer.x) < 132;
      expect(isInside).toBe(false);
    }
  });

  it("takes only those on the stern once she has broken", () => {
    for (const o of plan.people)
      if (o.jumpT > track.brokeAtT!) {
        expect(o.edge.x).toBeLessThan(track.breakX!);
        expect(o.from.x).toBeLessThan(track.breakX!);
      }
  });

  it("is all afloat when she has gone, and all in a boat by the end", () => {
    const sea = new Matrix4();
    const s = createLeapState();
    for (const o of plan.people) {
      leaperAt(plan, o, RESCUE.from - 0.01, 3, sea, s);
      expect(["float", "swim", "dunk"]).toContain(s.where);
      expect(o.reach).toBeLessThan(1);
      leaperAt(plan, o, RESCUE.to, 3, sea, s);
      expect(s.where).toBe("aboard");
    }
    const aboard = plan.boats.reduce(
      (n, _, i) => n + rescueBoatAt(plan, i, RESCUE.to)!.aboard - 6,
      0
    );
    expect(aboard).toBe(plan.people.length);
  });

  it("never leaps from place to place", () => {
    const s = createLeapState();
    const was = new Vector3();
    for (const o of plan.people.filter((_, i) => i % 40 === 0)) {
      let before = "";
      for (let t = o.jumpT; t < RESCUE.to; t += 0.05) {
        leaperAt(plan, o, t, t, new Matrix4(), s);
        if (s.where === "aboard") break;
        if (before) expect(s.p.distanceTo(was)).toBeLessThan(3);
        before = s.where;
        was.copy(s.p);
      }
    }
  });
});

describe("the Carpathia (1.85)", () => {
  const nets = netsOf();
  let big: LeapPlan;
  beforeAll(() => {
    big = planLeap(
      (t, p) => p.applyMatrix4(matrixAt(t)),
      track.brokeAtT!,
      track.breakX!,
      20,
      1,
      nets
    );
  });

  it("has nets all along her side", () => {
    expect(nets.length).toBeGreaterThan(55);
    for (const n of nets) {
      expect(n.y).toBeGreaterThan(5);
      expect(n.y).toBeLessThan(20);
    }
  });

  it("takes every one of them aboard, one step at a time", () => {
    const s = createLeapState();
    const was = new Vector3();
    let waving = 0;
    big.people.forEach((o, i) => {
      leaperAt(big, o, RESCUE.to, 3, new Matrix4(), s);
      expect(["aboard", "deck"]).toContain(s.where);
      if (s.where === "deck") waving += 1;
      if (i % 40) return;
      let before = false;
      for (let t = RESCUE.from; t < RESCUE.to; t += 0.05) {
        leaperAt(big, o, t, t, new Matrix4(), s);
        if (s.where === "aboard") break;
        // Never into her side.
        if (s.where !== "deck")
          expect(s.p.z).toBeGreaterThan(
            big.berth.z + nets[o.climb!.net].z + 0.3
          );
        if (before) expect(s.p.distanceTo(was)).toBeLessThan(3);
        before = true;
        was.copy(s.p);
      }
    });
    expect(waving).toBeGreaterThan(100);
  });
});

describe("the music", () => {
  it("is in order, in range and inside the film", () => {
    expect(SCORE.length).toBeGreaterThan(800);
    let last = 0;
    for (const n of SCORE) {
      expect(n.at).toBeGreaterThanOrEqual(last);
      expect(n.at).toBeLessThan(FILM_S);
      expect(n.midi).toBeGreaterThanOrEqual(28);
      expect(n.midi).toBeLessThanOrEqual(91);
      expect(n.vel).toBeGreaterThan(0);
      expect(n.vel).toBeLessThanOrEqual(1.05);
      expect(n.len).toBeLessThanOrEqual(LONGEST_S);
      last = n.at;
    }
  });

  it("asks a tablet for only so many voices at once", () => {
    for (let t = 0; t < FILM_S; t += 0.5) {
      const on = SCORE.filter((n) => n.at <= t && n.at + n.len + 0.6 > t);
      expect(on.length).toBeLessThan(32);
    }
  });

  it("strikes as she breaks and falls still when she has gone", () => {
    expect(
      SCORE.some(
        (n) => n.voice === "timpani" && Math.abs(n.at - CUES.snap) < 0.01
      )
    ).toBe(true);
    expect(
      SCORE.some((n) => n.at > CUES.gone - 0.1 && n.at < CUES.calm - 0.1)
    ).toBe(false);
  });
});
