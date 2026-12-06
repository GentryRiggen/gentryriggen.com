import { fitzgerald } from "../../ships/fitzgerald";
import { titanic } from "../../ships/titanic";
import type { ShipSpec } from "../../ships/types";
import { floorAt } from "../../sim/seabed";
import type { BodyPose, SimTrack } from "../../sim/track";
import { earthToShip, shipToEarth } from "../../walk/slope";
import { wreckLie, type WreckLie } from "../lie";
import {
  RUSTICLES_MAX,
  TEAR_HEAP_PIECES,
  debrisKinds,
  debrisSpots,
  halfBreadthAt,
  rusticleCount,
  rusticleSpots,
  seededRandom,
  tearHeap,
} from "../scatter";
import { DIVE_SITES } from "../sites";
import type { DiveSite } from "../types";

/**
 * The aged wreck's scatter (spec R18, R19) on hand-made last frames with
 * real hulls: the Titanic broken in two on her floor, and whole.
 */

function onFloor(
  spec: ShipSpec,
  bodies: Partial<BodyPose>[],
  breakX: number | null
): SimTrack {
  const floor = -spec.seaDepthM;
  return {
    frames: [
      {
        t: 9000,
        realT: 9000,
        bodies: bodies.map((b) => ({
          part: "whole",
          x: 0,
          y: 0,
          z: floor,
          pitch: 0,
          roll: 0,
          yaw: 0,
          ...b,
        })) as BodyPose[],
        water: [],
        waterAboardT: 0,
        trimDeg: 0,
        listDeg: 0,
        power: 0,
        groundedParts: [],
      },
    ],
    events: [],
    outcome: "sank",
    sankAtT: 0,
    brokeAtT: 0,
    breakX,
    endT: 9000,
  };
}

/** The Titanic's two halves 600 m apart, the stern turned round (as hers). */
const broken = (): WreckLie =>
  wreckLie(
    onFloor(
      titanic,
      [
        { part: "stern", x: -300, y: 40, yaw: Math.PI * 0.9, pitch: 0.02 },
        { part: "bow", x: 400, y: 0, pitch: 0.08 },
      ],
      -27
    ),
    titanic
  );
const whole = (): WreckLie => wreckLie(onFloor(titanic, [{}], null), titanic);

const site = (s: DiveSite | undefined): DiveSite => {
  if (!s) throw new Error("missing site");
  return s;
};

/** Whether an earth point is under any part's plan (her beam, her span). */
function underPart(p: readonly number[], lie: WreckLie, spec: ShipSpec) {
  const st = spec.stations;
  return lie.parts.some((part) => {
    const s = earthToShip(part.pose, p);
    const lo = Math.max(st[0].x, part.fromX);
    const hi = Math.min(st[st.length - 1].x, part.toX);
    return (
      s[0] >= lo && s[0] <= hi && Math.abs(s[1]) < spec.beam / 2 && s[2] < 30
    );
  });
}

describe("seededRandom", () => {
  it("gives the same run for a seed, another for another seed", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    const c = seededRandom(8);
    const ra = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(ra);
    expect([c(), c(), c()]).not.toEqual(ra);
    for (const v of ra) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("debrisSpots (R19)", () => {
  it("is the same for a seed and different for another", () => {
    const lie = broken();
    expect(debrisSpots(lie, titanic, 200, 3)).toEqual(
      debrisSpots(lie, titanic, 200, 3)
    );
    expect(debrisSpots(lie, titanic, 200, 4)).not.toEqual(
      debrisSpots(lie, titanic, 200, 3)
    );
  });

  it("lies between her parts, on the floor and never under her", () => {
    const lie = broken();
    const spots = debrisSpots(lie, titanic, 300, 11);
    expect(spots.length).toBeGreaterThan(250);
    expect(spots.length).toBeLessThanOrEqual(300);
    const s = lie.parts.find((p) => p.pose.part === "stern")!.pose;
    const b = lie.parts.find((p) => p.pose.part === "bow")!.pose;
    const gap = Math.hypot(b.x - s.x, b.y - s.y);
    const ux = (b.x - s.x) / gap;
    const uy = (b.y - s.y) / gap;
    for (const d of spots) {
      const along = ((d.pos[0] - s.x) * ux + (d.pos[1] - s.y) * uy) / gap;
      expect(along).toBeGreaterThanOrEqual(-0.1);
      expect(along).toBeLessThanOrEqual(1.1);
      expect(d.pos[2]).toBeCloseTo(floorAt(titanic, d.pos[0], d.pos[1]), 6);
      expect(underPart(d.pos, lie, titanic)).toBe(false);
      for (const v of [...d.pos, ...d.size, d.yaw, d.pitch, d.roll])
        expect(Number.isFinite(v)).toBe(true);
    }
    // A clump at the middle, where the Go stop looks.
    const mid = [(s.x + b.x) / 2, (s.y + b.y) / 2];
    expect(
      spots.some((d) => Math.hypot(d.pos[0] - mid[0], d.pos[1] - mid[1]) < 15)
    ).toBe(true);
  });

  it("holds her kinds: the Titanic's coal and china, the Fitzgerald's taconite", () => {
    expect(debrisKinds(titanic)).toEqual(["plate", "coal", "china"]);
    expect(debrisKinds(fitzgerald)).toEqual(["plate", "cargo"]);
    const kinds = new Set(
      debrisSpots(broken(), titanic, 300, 2).map((d) => d.kind)
    );
    expect([...kinds].sort()).toEqual(["china", "coal", "plate"]);
  });

  it("is empty for a whole wreck", () => {
    expect(debrisSpots(whole(), titanic, 300, 1)).toEqual([]);
    expect(tearHeap(whole(), titanic, 1)).toEqual([]);
  });
});

describe("tearHeap (R19)", () => {
  it("piles torn plating on the floor off each torn end, never under her", () => {
    const lie = broken();
    const heap = tearHeap(lie, titanic, 5);
    expect(heap).toEqual(tearHeap(lie, titanic, 5));
    expect(heap).toHaveLength(2 * TEAR_HEAP_PIECES);
    const ends = lie.parts.map((p) => shipToEarth(p.pose, [-27, 0, 0]));
    for (const d of heap) {
      expect(d.kind).toBe("plate");
      expect(d.pos[2]).toBeCloseTo(floorAt(titanic, d.pos[0], d.pos[1]), 6);
      expect(underPart(d.pos, lie, titanic)).toBe(false);
      const near = Math.min(
        ...ends.map((e) => Math.hypot(d.pos[0] - e[0], d.pos[1] - e[1]))
      );
      expect(near).toBeLessThan(40);
    }
  });
});

describe("rusticleSpots (R18)", () => {
  it("counts none where her site has no rusticles", () => {
    expect(rusticleCount(site(DIVE_SITES.britannic))).toBe(0);
    expect(rusticleCount(site(DIVE_SITES.concordia))).toBe(0);
    expect(rusticleCount(site(DIVE_SITES.titanic))).toBeGreaterThan(200);
    expect(rusticleCount(site(DIVE_SITES.titanic))).toBeLessThanOrEqual(
      RUSTICLES_MAX
    );
    expect(rusticleSpots(titanic, whole().parts[0], 0, 1)).toEqual([]);
  });

  it("hangs them from her downward-facing plating, clear of the floor", () => {
    const lie = broken();
    for (const part of lie.parts) {
      const spots = rusticleSpots(titanic, part, 150, 9);
      expect(spots).toEqual(rusticleSpots(titanic, part, 150, 9));
      expect(spots.length).toBeGreaterThan(100);
      for (const r of spots) {
        expect(r.normal[2]).toBeLessThan(0);
        expect(Math.hypot(...r.normal)).toBeCloseTo(1, 6);
        expect(r.pos[2]).toBeGreaterThan(
          floorAt(titanic, r.pos[0], r.pos[1]) + 0.5
        );
        expect(r.pos[2]).toBeLessThan(0);
        // On her plating: as far out as her half-breadth there.
        const s = earthToShip(part.pose, r.pos);
        expect(s[0]).toBeGreaterThanOrEqual(Math.max(-200, part.fromX) - 1e-6);
        expect(s[0]).toBeLessThanOrEqual(Math.min(200, part.toX) + 1e-6);
        expect(Math.abs(s[1])).toBeCloseTo(
          halfBreadthAt(titanic, s[0], s[2]),
          6
        );
        expect(r.length).toBeGreaterThan(0);
        expect(r.radius).toBeGreaterThan(0);
        // Its tip never reaches into the seabed.
        expect(r.pos[2] - r.length).toBeGreaterThan(
          floorAt(titanic, r.pos[0], r.pos[1])
        );
      }
    }
  });

  it("never hangs a rusticle into the seabed, even on a hull resting on it", () => {
    // Her bilge a hand over the floor: the lowest spots have little room.
    const low = wreckLie(onFloor(titanic, [{ roll: 0.6 }], null), titanic);
    const spots = rusticleSpots(titanic, low.parts[0], 400, 2);
    expect(spots.length).toBeGreaterThan(50);
    let tight = 0;
    for (const r of spots) {
      const room = r.pos[2] - floorAt(titanic, r.pos[0], r.pos[1]);
      if (room < 2) tight += 1;
      expect(r.length).toBeLessThanOrEqual(room - 0.1 + 1e-9);
    }
    // The case the clamp is for actually comes up.
    expect(tight).toBeGreaterThan(0);
  });

  it("follows how she lies: heeled hard over, her lower side faces down", () => {
    // Held clear of the floor, so every face that looks down can hang one.
    const heeled = wreckLie(
      onFloor(titanic, [{ roll: 1.2, z: 30 - titanic.seaDepthM }], null),
      titanic
    );
    const spots = rusticleSpots(titanic, heeled.parts[0], 200, 4);
    expect(spots.length).toBeGreaterThan(150);
    // + roll lists to starboard: her starboard side (ship y < 0) turns to
    // face down and hangs nearly all of them.
    const starboard = spots.filter(
      (r) => earthToShip(heeled.parts[0].pose, r.pos)[1] < 0
    ).length;
    expect(starboard / spots.length).toBeGreaterThan(0.9);
  });
});
