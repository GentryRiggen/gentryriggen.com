import {
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  defaultWreckOf,
  specFor,
} from "../../ships";
import { storyIdOf, type ShipId, type ShipSpec } from "../../ships/types";
import { simulate, whatIfOpenings } from "../../sim/run";
import { floorAt } from "../../sim/seabed";
import type { SimTrack } from "../../sim/track";
import { earthToShip, shipToEarth } from "../../walk/slope";
import { findsFor } from "../finds";
import {
  ARRIVAL_OFF_SHARE,
  arrival,
  arrivalClearM,
  arrivalOffM,
  canDive,
  findPosition,
  findSpot,
  partArrivals,
  STERN_SHARE,
  wreckLie,
  type WreckLie,
} from "../lie";
import { siteFor } from "../sites";
import type { DiveFind, V3 } from "../types";

const DIVE_IDS = SHIP_IDS;

/** The Wonder on her side in the Normandie's river: her name and a pod
 *  under the water; the Ultimate Abyss and the diving towers stand out of
 *  it (hidden: out of the water). */
const PLACED_WONDER_NORMANDIE = ["name", "pod"];
/** The Icon upright in the Carpathia's deep water: all four. */
const PLACED_ICON_CARPATHIA = ["name", "aquadome", "slides", "pod"];

// Real runs take a few seconds each under jsdom: this file is in the sims
// lane (jest.sims.js). The fast checks on hand-made tracks are lie.test.ts.
jest.setTimeout(120_000);

const runs = new Map<ShipId, SimTrack>();
function realRun(id: ShipId): SimTrack {
  let t = runs.get(id);
  if (!t) {
    const spec = SHIPS[id];
    t = simulate(spec, spec.realNight);
    runs.set(id, t);
  }
  return t;
}
const lieOf = (id: ShipId): WreckLie => wreckLie(realRun(id), SHIPS[id]);
/** The site's visibility at her wreck (m): how far off the sub arrives. */
const visOf = (spec: ShipSpec, lie: WreckLie): number =>
  siteFor(storyIdOf(spec), lie.depthM).water.visibilityM;

const deg = (r: number) => (r * 180) / Math.PI;
const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Every hull point at her stations (both sides) of every part. */
function hullPoints(lie: WreckLie, spec: ShipSpec): V3[] {
  const pts: V3[] = [];
  for (const part of lie.parts)
    for (const st of spec.stations) {
      if (st.x < part.fromX || st.x > part.toX) continue;
      for (const [z, hb] of st.offsets)
        for (const y of hb > 0 ? [hb, -hb] : [0])
          pts.push(shipToEarth(part.pose, [st.x, y, z]));
    }
  return pts;
}

/**
 * Her hull points and her houses' corners (each superstructure box's ends
 * and middle, at its base and top, both sides and centreline) of every
 * part: all of her the sub can see.
 */
function herPoints(lie: WreckLie, spec: ShipSpec): V3[] {
  const pts = hullPoints(lie, spec);
  for (const part of lie.parts)
    for (const box of spec.superstructure) {
      const lo = Math.max(part.fromX, box.fromX);
      const hi = Math.min(part.toX, box.toX);
      if (lo > hi) continue;
      const hb = box.halfBreadthM ?? spec.beam / 2;
      for (const x of [lo, (lo + hi) / 2, hi])
        for (const z of [box.baseZ ?? spec.sheerZ(x), box.topZ])
          for (const y of [hb, 0, -hb])
            pts.push(shipToEarth(part.pose, [x, y, z]));
    }
  return pts;
}

/**
 * Whether an earth point is inside any part of her: her plan's widest
 * half-breadth from keel to deck edge, or a superstructure box.
 */
function insideHull(p: V3, lie: WreckLie, spec: ShipSpec): boolean {
  const st = spec.stations;
  const wide = (k: number) => Math.max(...st[k].offsets.map((o) => o[1]));
  for (const part of lie.parts) {
    const [x, y, z] = earthToShip(part.pose, p);
    const lo = Math.max(st[0].x, part.fromX);
    const hi = Math.min(st[st.length - 1].x, part.toX);
    if (x < lo || x > hi) continue;
    let i = 0;
    while (i < st.length - 2 && st[i + 1].x <= x) i += 1;
    const u = (x - st[i].x) / (st[i + 1].x - st[i].x);
    const hb = wide(i) + (wide(i + 1) - wide(i)) * u;
    const top = spec.sheerZ(x);
    if (z >= 0 && z <= top && Math.abs(y) < hb) return true;
    for (const b of spec.superstructure)
      if (
        x >= b.fromX &&
        x <= b.toX &&
        z >= (b.baseZ ?? top) &&
        z <= b.topZ &&
        Math.abs(y) < (b.halfBreadthM ?? hb)
      )
        return true;
  }
  return false;
}

describe("canDive", () => {
  it("is false until the run is done", () => {
    expect(canDive(realRun("titanic"), false)).toBe(false);
    expect(canDive(null, true)).toBe(false);
  });

  it("is true for a sunk run and one aground", () => {
    expect(canDive(realRun("titanic"), true)).toBe(true);
    expect(canDive(realRun("concordia"), true)).toBe(true);
    expect(realRun("concordia").outcome).toBe("aground");
  });

  it("is false for a What if that floats", () => {
    const titanic = SHIPS.titanic;
    const floats = simulate(titanic, whatIfOpenings(titanic, ["hold1"]));
    expect(floats.outcome).toBe("floated");
    expect(canDive(floats, true)).toBe(false);
  });
});

describe("wreckLie", () => {
  it("reads the Titanic's two halves and her break", () => {
    const lie = lieOf("titanic");
    expect(lie.parts).toHaveLength(2);
    expect(lie.broken).toBe(true);
    expect(lie.breakX).toBeCloseTo(-27.1, 1);
    expect(lie.depthM).toBeCloseTo(3800, 0);
    const stern = lie.parts.find((p) => p.pose.part === "stern");
    const bow = lie.parts.find((p) => p.pose.part === "bow");
    expect(stern?.toX).toBeCloseTo(-27.1, 1);
    expect(bow?.fromX).toBeCloseTo(-27.1, 1);
    for (const v of lie.centre) expect(Number.isFinite(v)).toBe(true);
  });

  it("reads the Lusitania whole, on her side", () => {
    const lie = lieOf("lusitania");
    expect(lie.parts).toHaveLength(1);
    expect(lie.broken).toBe(false);
    expect(lie.breakX).toBeNull();
    expect(Math.abs(deg(lie.parts[0].pose.roll))).toBeCloseTo(75, 0);
    expect(lie.depthM).toBeCloseTo(93, 0);
  });
});

describe("findPosition", () => {
  const debrisFind: DiveFind = {
    id: "x",
    name: "x",
    line: "x",
    fact: "x",
    where: { on: "debris", along: 0.5, side: 0 },
    look: "plate",
    source: "https://example.org",
  };

  it("hides debris on a whole wreck", () => {
    expect(
      findPosition(debrisFind, lieOf("lusitania"), SHIPS.lusitania)
    ).toBeNull();
  });

  it("hides a hull find on a part that is not there", () => {
    const lie = lieOf("titanic");
    const noBow: WreckLie = {
      ...lie,
      parts: lie.parts.filter((p) => p.pose.part !== "bow"),
    };
    const f = findsFor("titanic").find((k) => k.id === "telemotor");
    expect(f).toBeDefined();
    expect(findPosition(f as DiveFind, noBow, SHIPS.titanic)).toBeNull();
  });

  it("carries the Titanic's telemotor on her bow part", () => {
    const lie = lieOf("titanic");
    const f = findsFor("titanic").find((k) => k.id === "telemotor");
    expect(f?.where.on).toBe("hull");
    if (!f || f.where.on !== "hull") return;
    const w = f.where;
    expect(w.x).toBeGreaterThan(lie.breakX as number);
    const p = findPosition(f, lie, SHIPS.titanic);
    expect(p).not.toBeNull();
    const bow = lie.parts.find((k) => k.pose.part === "bow");
    const stern = lie.parts.find((k) => k.pose.part === "stern");
    if (!p || !bow || !stern) return;
    for (const v of p) expect(Number.isFinite(v)).toBe(true);
    const bowO = [bow.pose.x, bow.pose.y, bow.pose.z];
    const sternO = [stern.pose.x, stern.pose.y, stern.pose.z];
    // Within 30 m of where the bow part carries that ship point (its
    // distance from her ship-frame origin) and far from the stern half.
    expect(dist(p, bowO)).toBeLessThan(Math.hypot(w.x, w.y, w.z) + 30);
    expect(dist(p, sternO)).toBeGreaterThan(300);
  });

  it("puts every find of every real run somewhere finite, never under the floor", () => {
    for (const id of DIVE_IDS) {
      const spec = SHIPS[id];
      // A run that floats (the Olympic's own) has no wreck to place on.
      if (!canDive(realRun(id), true)) continue;
      const lie = lieOf(id);
      let placed = 0;
      for (const f of findsFor(id)) {
        const p = findPosition(f, lie, spec);
        if (!p) continue;
        placed += 1;
        for (const v of p) expect(Number.isFinite(v)).toBe(true);
        expect(p[2]).toBeGreaterThanOrEqual(floorAt(spec, p[0], p[1]) - 2);
        expect(p[2]).toBeLessThanOrEqual(0);
      }
      // Each real wreck shows most of her finds.
      expect(placed).toBeGreaterThanOrEqual(3);
    }
  });

  it("places a crossover's finds on her or hides them, never NaN", () => {
    // The Titanic in the Carpathia's wreck (a sunk crossover).
    const spec = specFor("titanic", "carpathia");
    const tr = simulate(spec, spec.realNight);
    expect(canDive(tr, true)).toBe(true);
    const lie = wreckLie(tr, spec);
    for (const f of findsFor("titanic")) {
      const p = findPosition(f, lie, spec);
      if (f.where.on === "debris" && !lie.broken) expect(p).toBeNull();
      if (!p) continue;
      for (const v of p) expect(Number.isFinite(v)).toBe(true);
      expect(p).not.toEqual([0, 0, 0]);
      expect(p[2]).toBeGreaterThanOrEqual(floorAt(spec, p[0], p[1]) - 2);
    }
    const a = arrival(lie, spec, visOf(spec, lie));
    for (const v of [...a.to, ...a.from]) expect(Number.isFinite(v)).toBe(true);
    expect(a.to[2]).toBeGreaterThan(floorAt(spec, a.to[0], a.to[1]));
  });

  it("places a giant's finds upside down or on her side, or hides them: exactly these", () => {
    // Seas spec RB6, plan Review Focus 4. No real run breaks a giant; the
    // Legend's own story (the Poseidon's) turns her upside down on her
    // upper decks (her AquaDome and slides in the floor: hidden), the
    // Normandie's lays the Wonder on her side in the river (her towers out
    // of the water: hidden), and the Carpathia's sets the Icon down upright.
    const runs: [ShipId, ShipSpec, string[]][] = [
      // Upside down: her slides and AquaDome buried (BURIED below).
      ["legend", specFor("legend"), ["name", "pod"]],
      ["wonder", specFor("wonder", "normandie"), PLACED_WONDER_NORMANDIE],
      ["icon", specFor("icon", "carpathia"), PLACED_ICON_CARPATHIA],
    ];
    for (const [id, spec, want] of runs) {
      const tr = simulate(spec, spec.realNight);
      expect([id, canDive(tr, true)]).toEqual([id, true]);
      const lie = wreckLie(tr, spec);
      const placed: string[] = [];
      for (const f of findsFor(id)) {
        const p = findPosition(f, lie, spec);
        if (!p) continue;
        placed.push(f.id);
        for (const v of p) expect(Number.isFinite(v)).toBe(true);
        expect(p[2]).toBeGreaterThanOrEqual(floorAt(spec, p[0], p[1]) - 2);
        expect(p[2]).toBeLessThanOrEqual(0);
      }
      expect([id, placed]).toEqual([id, want]);
    }
  });

  it("never puts a find on the floor inside her", () => {
    for (const id of SHIP_IDS) {
      const spec = SHIPS[id];
      const lie = lieOf(id);
      for (const f of findsFor(id)) {
        if (f.where.on === "hull") continue;
        const p = findPosition(f, lie, spec);
        if (p)
          expect([id, f.id, insideHull(p, lie, spec)]).toEqual([
            id,
            f.id,
            false,
          ]);
      }
    }
  });

  it("places debris finds only on a broken wreck, clear of her parts", () => {
    for (const id of ["titanic", "fitzgerald"] as const) {
      const spec = SHIPS[id];
      const lie = lieOf(id);
      const pts = hullPoints(lie, spec);
      for (const f of findsFor(id)) {
        if (f.where.on !== "debris") continue;
        const p = findPosition(f, lie, spec);
        expect(p).not.toBeNull();
        if (!p) continue;
        expect(p[2]).toBeCloseTo(floorAt(spec, p[0], p[1]), 6);
        const near = Math.min(...pts.map((q) => dist(p, q)));
        expect(near).toBeGreaterThan(2);
      }
    }
  });

  it("lays the Britannic's funnel and crow's nest on the floor beside her", () => {
    const spec = SHIPS.britannic;
    const lie = lieOf("britannic");
    for (const id of ["funnel", "crows-nest"]) {
      const f = findsFor("britannic").find((k) => k.id === id);
      expect(f?.where.on).toBe("fallen");
      const p = f && findPosition(f, lie, spec);
      expect(p).toBeTruthy();
      if (!p) continue;
      expect(p[2]).toBeCloseTo(floorAt(spec, p[0], p[1]), 6);
    }
    // In a lie where nothing fell, the funnel stands on her (no standing
    // spot: hidden) and the crow's nest is up her mast.
    const upright: WreckLie = {
      ...lie,
      parts: lie.parts.map((p) => ({ ...p, pose: { ...p.pose, roll: 0 } })),
      fallen: {},
    };
    const funnel = findsFor("britannic").find((k) => k.id === "funnel");
    const nest = findsFor("britannic").find((k) => k.id === "crows-nest");
    expect(funnel && findPosition(funnel, upright, spec)).toBeNull();
    const n = nest && findPosition(nest, upright, spec);
    expect(n).toBeTruthy();
    if (n) expect(n[2]).toBeGreaterThan(floorAt(spec, n[0], n[1]) + 20);
  });
});

/**
 * Every find the buried rule (`FIND_BURIED_M`) hides, with why: the
 * finds `findSpot` places but `findPosition` drops. Only the giants'
 * finds carry `hidesBuried`, so only they appear; an older ship's dive is
 * as it was before the rule. Keyed "ship>wreck" ("ship" for her own).
 */
const BURIED: Record<string, { ids: string[]; why: string }> = {
  legend: {
    ids: ["slides", "aquadome"],
    why: "upside down on her upper decks in the Poseidon's story: her slides 35 m and AquaDome 38 m in the floor",
  },
  "icon>poseidon": {
    ids: ["aquadome", "slides"],
    why: "upside down as her sister: her AquaDome 38 m and slides 35 m in the floor",
  },
};

describe("the buried rule", () => {
  /** The finds the buried rule hides in a run (empty when none, or no dive). */
  function buried(id: ShipId, spec: ShipSpec, tr: SimTrack): string[] {
    if (!canDive(tr, true)) return [];
    const lie = wreckLie(tr, spec);
    return findsFor(id)
      .filter((f) => findSpot(f, lie, spec) && !findPosition(f, lie, spec))
      .map((f) => f.id);
  }

  it("flags only the giants' finds", () => {
    const giants: ShipId[] = ["icon", "legend", "wonder"];
    for (const id of SHIP_IDS)
      for (const f of findsFor(id))
        expect([id, f.id, f.hidesBuried === true]).toEqual([
          id,
          f.id,
          giants.includes(id),
        ]);
  });

  it("hides only the listed finds in every ship's own story", () => {
    for (const id of SHIP_IDS) {
      // A no-wreck ship's own story is her default wreck's (specFor).
      const spec = specFor(id);
      const tr =
        spec === SHIPS[id] ? realRun(id) : simulate(spec, spec.realNight);
      const want = BURIED[id]?.ids ?? [];
      expect([id, buried(id, spec, tr)]).toEqual([id, want]);
    }
  });

  // A giant (no wreck of her own) in any other wreck (Like the …,
  // Surprise!): her finds are the only ones the rule can hide, so these
  // runs are every other case.
  const GIANT_PAIRS = (["icon", "legend", "wonder"] as const).flatMap((id) =>
    WRECK_IDS.filter((w) => w !== defaultWreckOf(id)).map(
      (w) => [id, w] as const
    )
  );
  it.each(GIANT_PAIRS)(
    "hides only the listed finds of the %s in the %s's wreck",
    (id, wreck) => {
      const spec = specFor(id, wreck);
      const tr = simulate(spec, spec.realNight);
      const want = BURIED[`${id}>${wreck}`]?.ids ?? [];
      expect(buried(id, spec, tr)).toEqual(want);
    }
  );
});

describe("arrival", () => {
  it("ends clear of her hull and over the floor, under the sea, for every real wreck", () => {
    for (const id of DIVE_IDS) {
      const spec = SHIPS[id];
      const lie = lieOf(id);
      const vis = visOf(spec, lie);
      const a = arrival(lie, spec, vis);
      const pts = hullPoints(lie, spec);
      for (const v of [...a.to, ...a.from, a.yaw, a.pitch])
        expect(Number.isFinite(v)).toBe(true);
      const near = Math.min(...pts.map((q) => dist(a.to, q)));
      expect(near).toBeGreaterThanOrEqual(arrivalClearM(arrivalOffM(vis)));
      // She is in view on arrival, not lost in the fog (the R10 ruling):
      // her stem well inside the site's visibility. Not the Concordia,
      // whose bow lies on the rocks out of the water (she arrives off her
      // side instead: "what the sub sees" below), and not the Normandie,
      // whose stem stands out of the shallow river as she lies on her side
      // (she arrives off her bilge near the bow), and not the American
      // Heritage, whose stem does the same in 7.6 m of river, nor the
      // Queen Elizabeth, at 75° on her side in 15 m of harbour (half out
      // of the water, as she lay): her whole stem post is above the
      // arrival's depth, so she arrives off her side too (1.47's lie,
      // never added here).
      const bow = lie.parts.find((p) => p.pose.part !== "stern");
      const stemX = spec.stations[spec.stations.length - 1].x;
      const stemOut = [
        "concordia",
        "normandie",
        "heritage",
        "elizabeth",
      ].includes(id);
      if (bow && !stemOut) {
        let stem = Infinity;
        for (let k = 0; k <= 24; k += 1) {
          const z = (spec.sheerZ(stemX) * k) / 24;
          stem = Math.min(
            stem,
            dist(a.to, shipToEarth(bow.pose, [stemX, 0, z]))
          );
        }
        // At the ruling's stand-off, give or take the floor and the hull
        // it must clear (a quarter more at most).
        expect([id, stem <= 1.25 * arrivalOffM(vis)]).toEqual([id, true]);
      }
      expect(insideHull(a.to, lie, spec)).toBe(false);
      expect(a.to[2]).toBeGreaterThan(floorAt(spec, a.to[0], a.to[1]));
      expect(a.to[2]).toBeLessThanOrEqual(-4);
      expect(a.from[2]).toBeLessThanOrEqual(-3);
      expect(a.from[2]).toBeGreaterThanOrEqual(a.to[2]);
      expect(a.from[0]).toBeCloseTo(a.to[0], 6);
      expect(a.from[1]).toBeCloseTo(a.to[1], 6);
      expect(Math.abs(a.pitch)).toBeLessThanOrEqual((70 * Math.PI) / 180);
    }
  });

  it("starts 60 m above where it ends in deep water", () => {
    const lie = lieOf("titanic");
    const a = arrival(lie, SHIPS.titanic, visOf(SHIPS.titanic, lie));
    expect(a.from[2] - a.to[2]).toBeCloseTo(60, 6);
  });

  it("looks at her bow from 0.6 of the visibility off (12 m in 20 m water)", () => {
    const spec = SHIPS.titanic;
    const lie = lieOf("titanic");
    expect(visOf(spec, lie)).toBe(20);
    const a = arrival(lie, spec, visOf(spec, lie));
    const bow = lie.parts.find((p) => p.pose.part === "bow");
    if (!bow) throw new Error("no bow");
    const stemX = spec.stations[spec.stations.length - 1].x;
    const stem = shipToEarth(bow.pose, [stemX, 0, spec.sheerZ(stemX)]);
    const horiz = Math.hypot(stem[0] - a.to[0], stem[1] - a.to[1]);
    expect(horiz).toBeGreaterThan(11);
    expect(horiz).toBeLessThan(20);
    const look = [Math.cos(a.yaw), Math.sin(a.yaw)];
    const toStem = [(stem[0] - a.to[0]) / horiz, (stem[1] - a.to[1]) / horiz];
    expect(look[0] * toStem[0] + look[1] * toStem[1]).toBeGreaterThan(0.95);
  });
});

/** The angle (rad) between the sub's look (yaw, pitch) and the way to p. */
function offLook(from: V3, yaw: number, pitch: number, p: V3): number {
  const look = [
    Math.cos(pitch) * Math.cos(yaw),
    Math.cos(pitch) * Math.sin(yaw),
    Math.sin(pitch),
  ];
  const d = dist(from, p);
  const dot =
    (look[0] * (p[0] - from[0]) +
      look[1] * (p[1] - from[1]) +
      look[2] * (p[2] - from[2])) /
    d;
  return Math.acos(Math.max(-1, Math.min(1, dot)));
}

/** Within the window's middle (a portrait iPad's half width, about). */
const IN_VIEW = (25 * Math.PI) / 180;

describe("what the sub sees", () => {
  it("has her in front of the sub and within the visibility on every real arrival", () => {
    // (The Concordia's bow is out of the water on the rocks: she arrives
    // off her nearest plating under the sea instead, not in open water.
    // The American Heritage, on her side in 7.6 m of river, arrives off
    // her deck edge with her houses standing out toward the sub: what is
    // in front of it is deck 5's house, 5 m off, her hull 16 m.)
    for (const id of DIVE_IDS) {
      // (The Olympic's own story leaves her afloat: no dive.)
      if (!canDive(realRun(id), true)) continue;
      const spec = SHIPS[id];
      const lie = lieOf(id);
      const vis = visOf(spec, lie);
      const a = arrival(lie, spec, vis);
      // How far she can be seen: the visibility, or where the water is
      // thinned so the arrival shows her (water.ts: the Lusitania's 5 m).
      const sight = Math.max(vis, arrivalOffM(vis) / ARRIVAL_OFF_SHARE);
      const seen = herPoints(lie, spec).filter(
        (q) =>
          q[2] < 0 &&
          dist(a.to, q) <= sight &&
          offLook(a.to, a.yaw, a.pitch, q) <= IN_VIEW
      );
      expect([id, seen.length > 0]).toEqual([id, true]);
    }
  });

  it("shows a keel-up stern's propeller on its Go, within the visibility", () => {
    let checked = 0;
    for (const id of SHIP_IDS) {
      const spec = SHIPS[id];
      const lie = lieOf(id);
      const stern = lie.parts.find((p) => p.pose.part === "stern");
      if (!stern || Math.abs(Math.cos(stern.pose.roll)) < 0.5) continue;
      if (Math.cos(stern.pose.roll) > 0) continue;
      const vis = visOf(spec, lie);
      const stop = partArrivals(lie, spec, vis).find((s) => s.id === "stern");
      const prop = findsFor(id).find((f) => f.look === "propeller");
      if (!stop || !prop) continue;
      const p = findPosition(prop, lie, spec);
      if (!p) continue;
      checked += 1;
      expect([id, dist(stop.to, p) <= vis]).toEqual([id, true]);
      expect([
        id,
        offLook(stop.to, stop.yaw, stop.pitch, p) <= IN_VIEW,
      ]).toEqual([id, true]);
    }
    // The Fitzgerald's stern lies keel up.
    expect(checked).toBeGreaterThanOrEqual(1);
  });
});

describe("partArrivals", () => {
  it("gives a whole wreck one stop", () => {
    const spec = SHIPS.lusitania;
    const lie = lieOf("lusitania");
    const stops = partArrivals(lie, spec, visOf(spec, lie));
    expect(stops.map((s) => s.id)).toEqual(["wreck"]);
  });

  it("gives a broken wreck its bow, stern and debris field, each clear of her", () => {
    for (const id of ["titanic", "fitzgerald"] as const) {
      const spec = SHIPS[id];
      const lie = lieOf(id);
      const vis = visOf(spec, lie);
      const stops = partArrivals(lie, spec, vis);
      expect(stops.map((s) => s.id).sort()).toEqual(["bow", "debris", "stern"]);
      const pts = hullPoints(lie, spec);
      for (const s of stops) {
        for (const v of [...s.to, s.yaw, s.pitch])
          expect(Number.isFinite(v)).toBe(true);
        const near = Math.min(...pts.map((q) => dist(s.to, q)));
        // The stern stop stands nearer, so her propellers read.
        const off = arrivalOffM(vis) * (s.id === "stern" ? STERN_SHARE : 1);
        expect(near).toBeGreaterThanOrEqual(arrivalClearM(off));
        expect(s.to[2]).toBeGreaterThan(floorAt(spec, s.to[0], s.to[1]));
        expect(s.to[2]).toBeLessThanOrEqual(-4);
      }
    }
  });

  it("puts the Titanic's stops near their parts", () => {
    const spec = SHIPS.titanic;
    const lie = lieOf("titanic");
    const stops = partArrivals(lie, spec, visOf(spec, lie));
    const at = (id: string) => stops.find((s) => s.id === id)?.to as V3;
    const bow = lie.parts.find((p) => p.pose.part === "bow")?.pose;
    const stern = lie.parts.find((p) => p.pose.part === "stern")?.pose;
    if (!bow || !stern) throw new Error("not broken");
    const flat = (a: V3, p: { x: number; y: number }) =>
      Math.hypot(a[0] - p.x, a[1] - p.y);
    expect(flat(at("bow"), bow)).toBeLessThan(250);
    expect(flat(at("stern"), stern)).toBeLessThan(250);
    const mid = { x: (bow.x + stern.x) / 2, y: (bow.y + stern.y) / 2 };
    expect(flat(at("debris"), mid)).toBeLessThan(80);
  });
});
