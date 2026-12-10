import { SHIPS } from "../../ships";
import { boxShip } from "../../sim/__tests__/testShips";
import { floorAt } from "../../sim/seabed";
import type { BodyPose, SimTrack } from "../../sim/track";
import { earthToShip } from "../../walk/slope";
import {
  ARRIVAL_CLEAR_M,
  ARRIVAL_OFF_M,
  ARRIVAL_OFF_MIN_M,
  FIND_BURIED_M,
  arrival,
  arrivalClearM,
  arrivalOffM,
  canDive,
  findPosition,
  partArrivals,
  wreckLie,
} from "../lie";
import { findsFor } from "../finds";
import type { DiveFind, FindWhere } from "../types";

/**
 * Fast checks of the lie's rules on hand-made tracks (a 100 m box ship on
 * a flat 500 m floor). The checks on real runs are in lieSims.test.ts (the
 * sims lane: jest.sims.js).
 */

const SEA = 500;
const spec = boxShip({
  length: 100,
  beam: 20,
  depth: 12,
  draught: 5,
  kg: 7,
  seaDepthM: SEA,
  compartments: [],
});

const pose = (part: BodyPose["part"], more: Partial<BodyPose> = {}) => ({
  part,
  x: 0,
  y: 0,
  z: -SEA,
  pitch: 0,
  roll: 0,
  yaw: 0,
  ...more,
});

function track(
  outcome: SimTrack["outcome"],
  bodies: BodyPose[],
  breakX: number | null = null
): SimTrack {
  return {
    frames: [
      {
        t: 0,
        realT: 0,
        bodies,
        water: [],
        waterAboardT: 0,
        trimDeg: 0,
        listDeg: 0,
        power: 0,
        groundedParts: [],
      },
    ],
    events: [],
    outcome,
    sankAtT: 0,
    brokeAtT: breakX === null ? null : 0,
    breakX,
    endT: 0,
  };
}

const whole = track("sank", [pose("whole")]);
const broken = track(
  "sank",
  [pose("stern", { x: -40 }), pose("bow", { x: 120, yaw: 0.6 })],
  0
);

const find = (where: FindWhere): DiveFind => ({
  id: "x",
  name: "x",
  line: "x",
  fact: "x",
  where,
  look: "plate",
  source: "https://example.org",
});

const finite = (p: readonly number[]) =>
  p.forEach((v) => expect(Number.isFinite(v)).toBe(true));

describe("canDive", () => {
  it("is false with no run, while it computes, or with no frames or bodies", () => {
    expect(canDive(null, true)).toBe(false);
    expect(canDive(whole, false)).toBe(false);
    expect(canDive({ ...whole, frames: [] }, true)).toBe(false);
    expect(canDive(track("sank", []), true)).toBe(false);
  });

  it("is true only for a run that sank or went aground", () => {
    expect(canDive(whole, true)).toBe(true);
    expect(canDive(track("aground", [pose("whole")]), true)).toBe(true);
    expect(canDive(track("floated", [pose("whole")]), true)).toBe(false);
    expect(canDive(track("capsized", [pose("whole")]), true)).toBe(false);
  });

  it("dives a ram run's struck ship sunk onto the floor, and only a ram run's", () => {
    // Broken on the 20 m floor: the sim ends her `floated` at the shelter.
    const floor = track(
      "floated",
      [pose("stern", { x: -40 }), pose("bow", { x: 60 })],
      0
    );
    expect(canDive(floor, true, true)).toBe(true);
    expect(canDive(floor, true)).toBe(false);
    expect(canDive(floor, false, true)).toBe(false);
    // Still afloat (whole, nothing landed): no wreck, ram run or not.
    expect(canDive(track("floated", [pose("whole")]), true, true)).toBe(false);
  });
});

describe("wreckLie", () => {
  it("reads a whole wreck: one part holding all of her", () => {
    const lie = wreckLie(whole, spec);
    expect(lie.broken).toBe(false);
    expect(lie.breakX).toBeNull();
    expect(lie.parts).toHaveLength(1);
    expect(lie.parts[0].fromX).toBe(-Infinity);
    expect(lie.parts[0].toX).toBe(Infinity);
    expect(lie.depthM).toBe(SEA);
    finite(lie.centre);
  });

  it("splits a broken wreck's parts at the break", () => {
    const lie = wreckLie(broken, spec);
    expect(lie.broken).toBe(true);
    expect(lie.breakX).toBe(0);
    const stern = lie.parts.find((p) => p.pose.part === "stern");
    const bow = lie.parts.find((p) => p.pose.part === "bow");
    expect(stern?.toX).toBe(0);
    expect(bow?.fromX).toBe(0);
    finite(lie.centre);
    // Between the two parts.
    expect(lie.centre[0]).toBeGreaterThan(-40);
    expect(lie.centre[0]).toBeLessThan(150);
  });
});

describe("findPosition", () => {
  it("hides debris on a whole wreck and places it on the floor between broken parts", () => {
    const d = find({ on: "debris", along: 0.5, side: 10 });
    expect(findPosition(d, wreckLie(whole, spec), spec)).toBeNull();
    const p = findPosition(d, wreckLie(broken, spec), spec);
    expect(p).not.toBeNull();
    if (!p) return;
    finite(p);
    expect(p[2]).toBe(-SEA);
  });

  it("hides a hull find beyond a broken part's x, or on a part that is not there", () => {
    const lie = wreckLie(broken, spec);
    const sternOnly = {
      ...lie,
      parts: lie.parts.filter((p) => p.pose.part === "stern"),
    };
    const onBow = find({ on: "hull", x: 30, y: 0, z: 12 });
    expect(findPosition(onBow, sternOnly, spec)).toBeNull();
    expect(
      findPosition(find({ on: "floor", x: 30, y: 15 }), sternOnly, spec)
    ).toBeNull();
    // The stern part's own finds still show.
    const onStern = find({ on: "hull", x: -30, y: 0, z: 12 });
    const p = findPosition(onStern, sternOnly, spec);
    expect(p).not.toBeNull();
    if (p) finite(p);
  });

  it("carries a hull find on the part holding its x", () => {
    const lie = wreckLie(broken, spec);
    const p = findPosition(find({ on: "hull", x: 30, y: 2, z: 12 }), lie, spec);
    expect(p).not.toBeNull();
    if (!p) return;
    const bow = lie.parts.find((k) => k.pose.part === "bow");
    if (!bow) throw new Error("no bow");
    const s = earthToShip(bow.pose, p);
    expect(s[0]).toBeCloseTo(30, 6);
    expect(s[1]).toBeCloseTo(2, 6);
    expect(s[2]).toBeCloseTo(12, 6);
  });

  it("drops a floor find onto the floor", () => {
    const p = findPosition(
      find({ on: "floor", x: 10, y: 20 }),
      wreckLie(whole, spec),
      spec
    );
    expect(p).toEqual([10, 20, -SEA]);
  });

  it("hides a find out of the water", () => {
    const shallow = track("aground", [pose("whole", { z: -6 })]);
    const f = find({ on: "hull", x: 0, y: 0, z: 12 });
    expect(findPosition(f, wreckLie(shallow, spec), spec)).toBeNull();
  });

  it("hides a giant's find buried in the floor, never one just touching it, nor an older ship's", () => {
    // Upside down, her keel 20 m over the floor: her deck (12 m) is 8 m
    // over it; a thing 10 m over her deck lies 2 m into the floor, one
    // 13 m over it 5 m in (the sub could never reach it).
    const keelUp = wreckLie(
      track("sank", [pose("whole", { z: -SEA + 20, roll: Math.PI })]),
      spec
    );
    const at = (z: number) =>
      findPosition(
        { ...find({ on: "hull", x: 0, y: 0, z }), hidesBuried: true },
        keelUp,
        spec
      );
    const deck = at(12);
    expect(deck).not.toBeNull();
    if (deck) expect(deck[2]).toBeCloseTo(-SEA + 8, 6);
    const touching = at(22);
    expect(touching).not.toBeNull();
    if (touching) expect(touching[2]).toBeCloseTo(-SEA - FIND_BURIED_M, 6);
    expect(at(25)).toBeNull();
    // Without the flag (every older ship's find) it shows where it lies.
    const old = findPosition(
      find({ on: "hull", x: 0, y: 0, z: 25 }),
      keelUp,
      spec
    );
    expect(old?.[2]).toBeCloseTo(-SEA - 5, 6);
  });

  it("lays a fallen thing on the floor exactly when the scene has laid it, else stands it or hides it", () => {
    const f = find({
      on: "fallen",
      piece: "foremast",
      x: 0,
      z: 30,
      standing: { x: 0, y: 0, z: 30 },
    });
    // Whole, sunk, on her side and landed long ago: the mast is down.
    const onSide = track("sank", [
      pose("whole", { roll: (70 * Math.PI) / 180 }),
    ]);
    onSide.frames[0].t = 1000;
    onSide.events = [{ kind: "bow-lands", t: 100, realT: 100 }];
    const down = findPosition(f, wreckLie(onSide, spec), spec);
    expect(down?.[2]).toBe(-SEA);
    // On her side but never landed (no event): the scene leaves it up.
    const noLand = track("sank", [
      pose("whole", { roll: (70 * Math.PI) / 180 }),
    ]);
    // Up her mast, turned with her: well over the floor.
    expect(findPosition(f, wreckLie(noLand, spec), spec)?.[2]).toBeGreaterThan(
      -SEA + 5
    );
    // Still coming down at her end: hidden.
    const laying = track("sank", [
      pose("whole", { roll: (70 * Math.PI) / 180 }),
    ]);
    laying.frames[0].t = 110;
    laying.events = [{ kind: "bow-lands", t: 100, realT: 100 }];
    expect(findPosition(f, wreckLie(laying, spec), spec)).toBeNull();
    const up = findPosition(f, wreckLie(whole, spec), spec);
    expect(up?.[2]).toBeCloseTo(-SEA + 30, 6);
    const noStand = find({ on: "fallen", piece: "foremast", x: 0, z: 30 });
    expect(findPosition(noStand, wreckLie(whole, spec), spec)).toBeNull();
  });

  it("lays a funnel on the floor once it has fallen and sunk (the Britannic's), upright or not", () => {
    const brit = { ...spec, id: "britannic" as const };
    const f = find({ on: "fallen", piece: "funnel-0", x: 0, z: 30 });
    const fell = (endT: number) => {
      const tr = track("sank", [pose("whole")]);
      tr.frames[0].t = endT;
      tr.events = [{ kind: "funnel-falls", t: 100, realT: 100, index: 0 }];
      return tr;
    };
    expect(findPosition(f, wreckLie(fell(1000), brit), brit)?.[2]).toBe(-SEA);
    expect(findPosition(f, wreckLie(fell(120), brit), brit)).toBeNull();
    // Another funnel fell, not this one: it stands (no standing spot).
    const other = find({ on: "fallen", piece: "funnel-1", x: 0, z: 30 });
    expect(findPosition(other, wreckLie(fell(1000), brit), brit)).toBeNull();
    // Another ship's toppled funnels stay on her deck in the scene.
    expect(findPosition(f, wreckLie(fell(1000), spec), spec)).toBeNull();
  });
});

describe("findPosition for the giants (seas spec RB6)", () => {
  // No real run breaks them (Review Focus 4 of the seas plan), so each is
  // broken by hand: at midships, her stern part upright on the floor, her
  // bow part 60 m on and turned; then her bow part lost.
  it.each(["icon", "legend", "wonder"] as const)(
    "places the %s's finds on the part holding them or hides them, never NaN",
    (id) => {
      const giant = SHIPS[id];
      const on = (x: number, y: number) => floorAt(giant, x, y) + 1;
      const lie = wreckLie(
        track(
          "sank",
          [
            pose("stern", { x: 0, z: on(0, 0) }),
            pose("bow", { x: 60, y: 40, yaw: 0.5, z: on(60, 40) }),
          ],
          0
        ),
        giant
      );
      const sternOnly = {
        ...lie,
        parts: lie.parts.filter((p) => p.pose.part === "stern"),
      };
      const finds = findsFor(id);
      expect(finds.length).toBeGreaterThanOrEqual(4);
      for (const f of finds) {
        const w = f.where;
        if (w.on !== "hull") throw new Error("hull finds only");
        const p = findPosition(f, lie, giant);
        expect([f.id, p !== null]).toEqual([f.id, true]);
        if (p) finite(p);
        const part = lie.parts.find(
          (k) => k.pose.part === (w.x < 0 ? "stern" : "bow")
        );
        if (!part || !p) throw new Error("no part");
        const s = earthToShip(part.pose, p);
        expect(s[0]).toBeCloseTo(w.x, 6);
        // On the stern part alone: its own finds still show, the bow's hide.
        const q = findPosition(f, sternOnly, giant);
        if (w.x < 0) expect(q).toEqual(p);
        else expect(q).toBeNull();
      }
    }
  );
});

describe("arrival and partArrivals", () => {
  it("stand 0.6 of the visibility off her, 6..25 m (the R10 ruling)", () => {
    expect(arrivalOffM(20)).toBeCloseTo(12, 9);
    expect(arrivalOffM(5)).toBe(ARRIVAL_OFF_MIN_M);
    expect(arrivalOffM(100)).toBe(ARRIVAL_OFF_M);
    expect(arrivalOffM(Number.NaN)).toBe(ARRIVAL_OFF_MIN_M);
    expect(arrivalOffM(-3)).toBe(ARRIVAL_OFF_MIN_M);
    expect(arrivalClearM(25)).toBe(ARRIVAL_CLEAR_M);
    expect(arrivalClearM(12)).toBeCloseTo(9, 9);
    // Whatever the water, the clearance never pushes past the stand-off.
    for (const v of [1, 8, 12, 20, 40, 80])
      expect(arrivalClearM(arrivalOffM(v))).toBeLessThan(arrivalOffM(v));
  });

  it("arrive nearer in murky water, looking at her stem", () => {
    const lie = wreckLie(whole, spec);
    const stem = [50, 0, -SEA + spec.sheerZ(50)];
    const off = (v: number) => {
      const a = arrival(lie, spec, v);
      return Math.hypot(a.to[0] - stem[0], a.to[1] - stem[1]);
    };
    expect(off(10)).toBeCloseTo(6, 1);
    expect(off(20)).toBeCloseTo(12, 1);
    expect(off(80)).toBeCloseTo(25, 1);
    const go = partArrivals(lie, spec, 20)[0];
    expect(Math.hypot(go.to[0] - stem[0], go.to[1] - stem[1])).toBeCloseTo(
      12,
      1
    );
  });

  it("are finite, over the floor and under the sea", () => {
    for (const tr of [whole, broken]) {
      const lie = wreckLie(tr, spec);
      const a = arrival(lie, spec, 20);
      finite([...a.from, ...a.to, a.yaw, a.pitch]);
      expect(a.to[2]).toBeLessThanOrEqual(-4);
      expect(a.to[2]).toBeGreaterThan(-SEA + 1.5);
      expect(a.from[2]).toBeGreaterThanOrEqual(a.to[2]);
      for (const s of partArrivals(lie, spec, 20)) {
        finite([...s.to, s.yaw, s.pitch]);
        expect(s.to[2]).toBeLessThanOrEqual(-4);
        expect(s.to[2]).toBeGreaterThan(-SEA + 1.5);
      }
    }
    expect(
      partArrivals(wreckLie(whole, spec), spec, 20).map((s) => s.id)
    ).toEqual(["wreck"]);
    expect(
      partArrivals(wreckLie(broken, spec), spec, 20)
        .map((s) => s.id)
        .sort()
    ).toEqual(["bow", "debris", "stern"]);
  });
});
