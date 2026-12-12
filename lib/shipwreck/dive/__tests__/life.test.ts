import { britannic } from "../../ships/britannic";
import { fitzgerald } from "../../ships/fitzgerald";
import { lusitania } from "../../ships/lusitania";
import { olympic } from "../../ships/olympic";
import { poseidon } from "../../ships/poseidon";
import { titanic } from "../../ships/titanic";
import type { ShipSpec } from "../../ships/types";
import { simulate } from "../../sim";
import { floorAt } from "../../sim/seabed";
import type { BodyPose, SimTrack } from "../../sim/track";
import { shipToEarth, type V3 } from "../../walk/slope";
import { findsFor } from "../finds";
import {
  arrival,
  canDive,
  findPosition,
  findUp,
  wreckLie,
  type WreckLie,
} from "../lie";
import {
  FISH_MAX_MS,
  GROWTH_MAX,
  LIFE_SHAPE,
  fishAt,
  fishSpeed,
  growthCount,
  growthSpots,
  lifeSpots,
  netMesh,
  type LifeSpot,
} from "../life";
import { DIVE_SITES } from "../sites";
import { SUB_RADIUS_M, subOverlapM, subWorld } from "../sub";
import type { DiveSite, LifeKind } from "../types";

/**
 * Life on the wreck (spec R16, R17, R34) on hand-made last frames with
 * real hulls resting on their floors: the Lusitania on her starboard side
 * (75°), the Titanic broken in two, the Fitzgerald's bow upright and her
 * stern keel up, the Britannic on her side, the Poseidon keel up, and
 * the Olympic sunk in the Lusitania's story (a crossover).
 */

const site = (s: DiveSite | undefined): DiveSite => {
  if (!s) throw new Error("missing site");
  return s;
};

/** Each body lowered until her lowest hull point rests on her floor. */
function resting(
  spec: ShipSpec,
  bodies: Partial<BodyPose>[],
  breakX: number | null
): SimTrack {
  const poses = bodies.map((b) => {
    const p: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: 0,
      pitch: 0,
      roll: 0,
      yaw: 0,
      ...b,
    };
    let low = Infinity;
    for (const st of spec.stations)
      for (const [z, hb] of st.offsets)
        for (const y of [hb, -hb])
          low = Math.min(low, shipToEarth(p, [st.x, y, z])[2]);
    p.z = floorAt(spec, p.x, p.y) - low;
    return p;
  });
  return {
    frames: [
      {
        t: 9000,
        realT: 9000,
        bodies: poses,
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
    brokeAtT: breakX === null ? null : 0,
    breakX,
    endT: 9000,
  };
}

const deg = (d: number) => (d * Math.PI) / 180;
const lie = (
  spec: ShipSpec,
  bodies: Partial<BodyPose>[],
  breakX = null as number | null
) => wreckLie(resting(spec, bodies, breakX), spec);

const WRECKS: [string, DiveSite, ShipSpec, WreckLie][] = [
  [
    "the Lusitania",
    site(DIVE_SITES.lusitania),
    lusitania,
    lie(lusitania, [{ roll: deg(75) }]),
  ],
  [
    "the Titanic",
    site(DIVE_SITES.titanic),
    titanic,
    lie(
      titanic,
      [
        { part: "stern", x: -300, y: 40, yaw: Math.PI * 0.9, pitch: 0.02 },
        { part: "bow", x: 400, pitch: 0.08 },
      ],
      -27
    ),
  ],
  [
    "the Fitzgerald",
    site(DIVE_SITES.fitzgerald),
    fitzgerald,
    lie(
      fitzgerald,
      [
        { part: "bow", x: 40 },
        { part: "stern", x: -40, y: 20, roll: Math.PI, yaw: 0.9 },
      ],
      17.9
    ),
  ],
  [
    "the Britannic",
    site(DIVE_SITES.britannic),
    britannic,
    lie(britannic, [{ roll: deg(90) }]),
  ],
  [
    "the Poseidon",
    site(DIVE_SITES.poseidon),
    poseidon,
    lie(poseidon, [{ roll: Math.PI }]),
  ],
];

const olympicHere = { ...olympic, seaDepthM: 93 };
const crossover = lie(olympicHere, [{ roll: deg(20) }]);

function spotsOf(name: string): {
  spots: LifeSpot[];
  s: DiveSite;
  spec: ShipSpec;
  l: WreckLie;
} {
  const w = WRECKS.find((x) => x[0] === name);
  if (!w) throw new Error(name);
  return {
    spots: lifeSpots(w[1], w[3], w[2], 7),
    s: w[1],
    spec: w[2],
    l: w[3],
  };
}

describe("lifeSpots", () => {
  it("leaves the Fitzgerald nearly bare: five living things at most", () => {
    const { spots } = spotsOf("the Fitzgerald");
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.length).toBeLessThanOrEqual(5);
  });

  it("fills the Lusitania with at least 40", () => {
    const { spots } = spotsOf("the Lusitania");
    expect(spots.length).toBeGreaterThanOrEqual(40);
    expect(
      spots.filter((p) => p.where === "school").length
    ).toBeGreaterThanOrEqual(40);
  });

  it("puts no schools in the abyss (the Titanic, the Poseidon)", () => {
    for (const name of ["the Titanic", "the Poseidon"]) {
      const { spots, s } = spotsOf(name);
      expect(s.life.some((l) => l.where === "school")).toBe(false);
      expect(spots.some((p) => p.where === "school")).toBe(false);
      expect(spots.length).toBeGreaterThan(0);
    }
  });

  it.each(WRECKS)(
    "holds only what %s's site lists, never more of it (R34)",
    (_n, s, spec, l) => {
      const spots = lifeSpots(s, l, spec, 7);
      const listed = new Map<LifeKind, number>();
      for (const life of s.life)
        listed.set(life.kind, (listed.get(life.kind) ?? 0) + life.count);
      const seen = new Map<LifeKind, number>();
      for (const p of spots) seen.set(p.kind, (seen.get(p.kind) ?? 0) + 1);
      for (const [kind, n] of seen) {
        expect(listed.has(kind)).toBe(true);
        expect(n).toBeLessThanOrEqual(listed.get(kind) ?? 0);
      }
    }
  );

  it.each(WRECKS)(
    "%s: every fish drifts slowly and its loop keeps off her",
    (_n, s, spec, l) => {
      const pieces = subWorld(l, spec).pieces;
      const p: V3 = [0, 0, 0];
      for (const f of lifeSpots(s, l, spec, 7)) {
        if (!f.swim) continue;
        expect(fishSpeed(f)).toBeLessThanOrEqual(FISH_MAX_MS + 1e-9);
        for (let t = 0; t < 120; t += 7.3) {
          fishAt(f, t, p);
          for (const v of p) expect(Number.isFinite(v)).toBe(true);
          expect(p[2]).toBeLessThan(-1);
          expect(p[2]).toBeGreaterThan(floorAt(spec, p[0], p[1]));
          // Never inside her (the sub's sphere round it reaches in less
          // than its own radius).
          expect(subOverlapM(p, pieces)).toBeLessThan(SUB_RADIUS_M);
        }
      }
    }
  );

  it.each(WRECKS)(
    "%s: everything that rests is in the water, on or over the floor",
    (_n, s, spec, l) => {
      for (const r of lifeSpots(s, l, spec, 7)) {
        for (const v of r.pos) expect(Number.isFinite(v)).toBe(true);
        expect(r.pos[2]).toBeLessThan(-0.5);
        expect(r.pos[2]).toBeGreaterThanOrEqual(
          floorAt(spec, r.pos[0], r.pos[1]) - 1e-6
        );
        expect(Math.hypot(r.up[0], r.up[1], r.up[2])).toBeCloseTo(1, 6);
        expect(r.up[2]).toBeGreaterThan(0.3);
        expect(r.size).toBeGreaterThan(0);
      }
    }
  );

  it("swims the Lusitania's first school in front of where the sub arrives, inside her murk", () => {
    const { spots, s, spec, l } = spotsOf("the Lusitania");
    const a = arrival(l, spec, s.water.visibilityM);
    const first = spots.find((p) => p.swim);
    if (!first?.swim) throw new Error("no school");
    const dx = first.pos[0] - a.to[0];
    const dy = first.pos[1] - a.to[1];
    // Its loop stays clear of the sub (never round the camera)…
    expect(Math.hypot(dx, dy)).toBeGreaterThan(first.swim.radius);
    // …ahead of her look, and near enough for 5 m water to show it.
    expect(dx * Math.cos(a.yaw) + dy * Math.sin(a.yaw)).toBeGreaterThan(0);
    expect(
      Math.hypot(dx, dy, first.pos[2] - a.to[2]) - first.swim.radius
    ).toBeLessThan(s.water.visibilityM);
  });

  it("is the same every dive (seeded)", () => {
    const [, s, spec, l] = WRECKS[0];
    expect(lifeSpots(s, l, spec, 7)).toEqual(lifeSpots(s, l, spec, 7));
  });

  it("puts the Lusitania's octopus by her whistle", () => {
    const { spots, spec, l } = spotsOf("the Lusitania");
    const whistle = findsFor("lusitania").find((f) => f.id === "whistle");
    const at = whistle ? findPosition(whistle, l, spec) : null;
    const octopus = spots.find((p) => p.kind === "octopus");
    expect(octopus).toBeDefined();
    if (at && octopus)
      expect(
        Math.hypot(octopus.pos[0] - at[0], octopus.pos[1] - at[1])
      ).toBeLessThan(2.5);
  });

  it("gives every kind any site lists a shape (the Olympic's conger, pollack, crab, small fish)", () => {
    const kinds = new Set<LifeKind>();
    for (const s of Object.values(DIVE_SITES))
      for (const l of s?.life ?? []) kinds.add(l.kind);
    for (const k of ["conger", "pollack", "crab", "small-fish"] as LifeKind[])
      expect(kinds).toContain(k);
    for (const k of kinds)
      expect(["fish", "long-fish", "star", "lump"]).toContain(LIFE_SHAPE[k]);
  });

  it("dives the Olympic in another story with that story's life", () => {
    const s = site(DIVE_SITES.lusitania);
    const spots = lifeSpots(s, crossover, olympicHere, 7);
    expect(spots.length).toBeGreaterThanOrEqual(40);
    // No whistle find on the Olympic: her octopus is somewhere on the floor.
    expect(spots.some((p) => p.kind === "octopus")).toBe(true);
  });

  it("never dives the Olympic on her own floating story (nothing mounts there)", () => {
    const track = simulate(olympic, olympic.realNight);
    expect(canDive(track, true)).toBe(false);
  });
});

describe("growthSpots", () => {
  it("grows nothing on a bare wreck or one with rusticles", () => {
    for (const name of ["the Fitzgerald", "the Poseidon", "the Titanic"]) {
      const w = WRECKS.find((x) => x[0] === name)!;
      expect(growthCount(w[1])).toBe(0);
      expect(growthSpots(w[1], w[3], w[2], 3)).toEqual([]);
    }
  });

  it.each(["the Lusitania", "the Britannic"])(
    "encrusts %s's upward faces",
    (name) => {
      const w = WRECKS.find((x) => x[0] === name)!;
      const spots = growthSpots(w[1], w[3], w[2], 3);
      expect(spots.length).toBeGreaterThanOrEqual(100);
      expect(spots.length).toBeLessThanOrEqual(GROWTH_MAX);
      // Thick round her finds, never over one.
      const finds = findsFor(w[2].id)
        .map((f) => findPosition(f, w[3], w[2]))
        .filter((p): p is V3 => p !== null);
      expect(finds.length).toBeGreaterThan(0);
      for (const g of spots) {
        for (const f of finds)
          expect(
            Math.hypot(g.pos[0] - f[0], g.pos[1] - f[1], g.pos[2] - f[2])
          ).toBeGreaterThanOrEqual(1.5);
        expect(g.up[2]).toBeGreaterThan(0.35);
        expect(g.pos[2]).toBeLessThan(-0.5);
        expect(g.pos[2]).toBeGreaterThanOrEqual(
          floorAt(w[2], g.pos[0], g.pos[1]) - 1e-6
        );
      }
    }
  );
});

describe("netMesh", () => {
  const lus = WRECKS[0];

  it("drapes nets only where a site lists them (R17)", () => {
    for (const s of Object.values(DIVE_SITES)) {
      if (!s) continue;
      const mesh = netMesh(s, lus[3], lus[2]);
      expect(mesh.positions.length > 0).toBe(s.nets.length > 0);
    }
  });

  it("lays the Lusitania's nets on her, in the water and over the floor", () => {
    const mesh = netMesh(lus[1], lus[3], lus[2]);
    expect(mesh.indices.length % 3).toBe(0);
    const n = mesh.positions.length / 3;
    expect(n).toBeGreaterThan(0);
    for (const i of mesh.indices) expect(i).toBeLessThan(n);
    for (let i = 0; i < n; i += 1) {
      const x = mesh.positions[i * 3];
      const y = mesh.positions[i * 3 + 1];
      const z = mesh.positions[i * 3 + 2];
      for (const v of [x, y, z]) expect(Number.isFinite(v)).toBe(true);
      expect(z).toBeLessThan(0);
      expect(z).toBeGreaterThanOrEqual(floorAt(lus[2], x, y));
    }
  });
});

describe("findUp", () => {
  it("faces a porthole out of her side and a telemotor up off her deck", () => {
    const [, , spec, l] = WRECKS[0];
    const porthole = findsFor("lusitania").find((f) => f.id === "porthole")!;
    // Her port side faces up on her starboard side (75°).
    expect(findUp(porthole, l, spec)[2]).toBeGreaterThan(0.9);
    const tl = lie(titanic, [{}]);
    const telemotor = findsFor("titanic").find((f) => f.id === "telemotor")!;
    expect(findUp(telemotor, tl, titanic)[2]).toBeCloseTo(1, 6);
    const anchors = findsFor("titanic").find((f) => f.id === "anchors")!;
    expect(Math.abs(findUp(anchors, tl, titanic)[1])).toBeGreaterThan(0.9);
  });
});
