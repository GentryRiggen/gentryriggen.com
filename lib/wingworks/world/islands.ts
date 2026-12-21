// The three islands round home, each a short hop across open water, each
// with its own airport and one thing to find: Palm Key (low and sandy, a
// shipwreck on its reef), Orchard Isle (gentle hills, a windmill) and Ridge
// Island (a ridge stands between home and its runway, with a waterfall).
import { v3 } from "../math";
import type { Bump, IslandDef } from "./island";
import { seeded } from "./island";
import type { Landmark, Runway } from "./world";
import { runwayFrame } from "./world";

type Height = (x: number, z: number) => number;

/** A point `u` along a runway and `v` across it, in world x, z. */
function onFrame(r: Runway, u: number, v: number): { x: number; z: number } {
  const c = Math.cos(r.heading);
  const s = Math.sin(r.heading);
  return { x: r.centre.x + u * c - v * s, z: r.centre.z + u * s + v * c };
}

interface Grove {
  x: number;
  z: number;
  r: number;
  n: number;
}

interface Dressing {
  /** Seed for this island's scatter. */
  seed: number;
  groves: Grove[];
  /** Highest a tree grows here, m. */
  treeLine: number;
  rocks: number;
  /** The airport's windsock and tower: which side of the runway (+1/-1). */
  side: 1 | -1;
}

/**
 * Everything an island's airport and land carry, past its one landmark: a
 * windsock and tower beside the runway (like home's), groves of trees and
 * rocks along the shore, none on the runway or its approaches. Ids are
 * prefixed with the island's, so they are unique across the world.
 */
function dress(
  def: Omit<IslandDef, "landmarks">,
  heightAt: Height,
  d: Dressing
): Landmark[] {
  const rnd = seeded(d.seed);
  const out: Landmark[] = [];
  const put = (
    id: string,
    kind: Landmark["kind"],
    x: number,
    z: number,
    scale: number,
    rot: number
  ): void => {
    out.push({
      id: `${def.id}-${id}`,
      kind,
      pos: v3(x, heightAt(x, z), z),
      scale,
      rot,
    });
  };
  const r = def.runway;
  const keepOut = (x: number, z: number, margin: number): boolean => {
    const { u, v } = runwayFrame(r, x, z);
    return (
      Math.abs(u) <= r.length / 2 + 300 + margin && Math.abs(v) <= 30 + margin
    );
  };
  const shoreAt = (x: number, z: number) =>
    def.shoreR(Math.atan2(z - def.centre.z, x - def.centre.x)) -
    Math.hypot(x - def.centre.x, z - def.centre.z);

  const sock = onFrame(r, -0.18 * r.length, d.side * (r.width / 2 + 19));
  put("windsock", "windsock", sock.x, sock.z, 1, 0);
  const tower = onFrame(r, -0.23 * r.length, d.side * 80);
  put(
    "tower",
    "tower",
    tower.x,
    tower.z,
    1,
    r.heading - (d.side * Math.PI) / 2
  );

  let ti = 0;
  for (const g of d.groves) {
    let placed = 0;
    for (let tries = 0; placed < g.n && tries < g.n * 12; tries++) {
      const ang = rnd() * Math.PI * 2;
      const rad = g.r * Math.sqrt(rnd()) * (0.4 + 0.6 * rnd());
      const x = g.x + rad * Math.cos(ang);
      const z = g.z + rad * Math.sin(ang);
      const h = heightAt(x, z);
      const sc = 0.8 + rnd() * 0.7;
      const rot = rnd() * Math.PI * 2;
      if (h < 3 || h > d.treeLine || shoreAt(x, z) < 30 || keepOut(x, z, 10))
        continue;
      put(`tree${ti++}`, "tree", x, z, sc, rot);
      placed++;
    }
  }

  let ri = 0;
  for (let tries = 0; ri < d.rocks && tries < d.rocks * 20; tries++) {
    const ang = rnd() * Math.PI * 2;
    const rad = def.shoreR(ang) - 4 - rnd() * 45;
    const x = def.centre.x + rad * Math.cos(ang);
    const z = def.centre.z + rad * Math.sin(ang);
    const sc = 0.7 + rnd() * 1.6;
    const rot = rnd() * Math.PI * 2;
    if (heightAt(x, z) < 0.8 || keepOut(x, z, 10)) continue;
    put(`rock${ri++}`, "rock", x, z, sc, rot);
  }
  return out;
}

// ---------------------------------------------------------------- Palm Key

const PALM_CENTRE = { x: 2300, z: -900 };
/** Along the runway, pointing back toward home. */
const PALM_HEADING = 2.77;

const PALM_RUNWAY: Runway = {
  id: "palm",
  centre: v3(PALM_CENTRE.x, 8, PALM_CENTRE.z),
  heading: PALM_HEADING,
  length: 320,
  width: 30,
};

const palmBase = {
  id: "palm" as const,
  centre: PALM_CENTRE,
  /** Long and thin along the runway, a ragged sandy coast. */
  shoreR(theta: number): number {
    return (
      300 +
      120 * Math.cos(2 * (theta - PALM_HEADING)) +
      25 * Math.sin(3 * theta + 1) +
      15 * Math.sin(5 * theta + 2)
    );
  },
  bumps: [
    { x: 2360, z: -1010, s: 90, h: 5 },
    { x: 2190, z: -830, s: 70, h: 3 },
  ] as Bump[],
  runway: PALM_RUNWAY,
};

/** The reef's side of Palm Key: away from home, past the runway's east end. */
const REEF_ANGLE = PALM_HEADING - Math.PI + 0.55;

export const PALM: IslandDef = {
  ...palmBase,
  landmarks(heightAt) {
    // The wreck lies in the shallows off the reef: out from the beach until
    // the water is a couple of metres deep.
    const c = Math.cos(REEF_ANGLE);
    const s = Math.sin(REEF_ANGLE);
    let r = palmBase.shoreR(REEF_ANGLE) - 40;
    while (heightAt(PALM_CENTRE.x + r * c, PALM_CENTRE.z + r * s) > -1.8)
      r += 4;
    const wreck: Landmark = {
      id: "wreck",
      kind: "wreck",
      pos: v3(
        PALM_CENTRE.x + r * c,
        heightAt(PALM_CENTRE.x + r * c, PALM_CENTRE.z + r * s),
        PALM_CENTRE.z + r * s
      ),
      scale: 1,
      // Beached along the shore, bow out to sea a little.
      rot: REEF_ANGLE + Math.PI / 2 + 0.4,
    };
    return [
      wreck,
      ...dress(palmBase, heightAt, {
        seed: 20261221,
        groves: [
          { x: 2250, z: -1000, r: 70, n: 14 },
          { x: 2400, z: -790, r: 60, n: 10 },
          { x: 2150, z: -800, r: 50, n: 8 },
        ],
        treeLine: 40,
        rocks: 10,
        side: -1,
      }),
    ];
  },
};

// ------------------------------------------------------------ Orchard Isle

const ORCHARD_CENTRE = { x: 300, z: 2500 };

const ORCHARD_RUNWAY: Runway = {
  id: "orchard",
  centre: v3(300, 8, 2580),
  heading: 0.12,
  length: 360,
  width: 30,
};

/** The windmill's hill, north of the runway, looking back at home. */
const WINDMILL_HILL: Bump = { x: 170, z: 2330, s: 140, h: 30 };

const orchardBase = {
  id: "orchard" as const,
  centre: ORCHARD_CENTRE,
  /** Round and gentle, a few soft bays. */
  shoreR(theta: number): number {
    return (
      500 +
      45 * Math.sin(2 * theta + 0.6) +
      30 * Math.sin(3 * theta + 1.9) +
      15 * Math.sin(5 * theta + 0.4)
    );
  },
  bumps: [
    WINDMILL_HILL,
    { x: 440, z: 2330, s: 120, h: 20 },
    { x: 330, z: 2810, s: 110, h: 16 },
    { x: 560, z: 2760, s: 90, h: 10 },
    { x: 60, z: 2770, s: 100, h: 12 },
  ] as Bump[],
  runway: ORCHARD_RUNWAY,
};

export const ORCHARD: IslandDef = {
  ...orchardBase,
  landmarks(heightAt) {
    const { x, z } = WINDMILL_HILL;
    const windmill: Landmark = {
      id: "windmill",
      kind: "windmill",
      pos: v3(x, heightAt(x, z), z),
      scale: 1,
      // Sails into the evening breeze, off the sea to the west.
      rot: Math.PI,
    };
    return [
      windmill,
      ...dress(orchardBase, heightAt, {
        seed: 20261222,
        groves: [
          { x: 330, z: 2370, r: 90, n: 26 },
          { x: 470, z: 2790, r: 90, n: 22 },
          { x: 120, z: 2730, r: 80, n: 18 },
          { x: 600, z: 2470, r: 60, n: 12 },
          { x: 30, z: 2420, r: 60, n: 10 },
        ],
        treeLine: 60,
        rocks: 14,
        side: -1,
      }),
    ];
  },
};

// ----------------------------------------------------------- Ridge Island

const RIDGE_CENTRE = { x: -2200, z: -1800 };
/** From home out to the island: the runway lies along it. */
const OUT = (() => {
  const l = Math.hypot(RIDGE_CENTRE.x, RIDGE_CENTRE.z);
  return { x: RIDGE_CENTRE.x / l, z: RIDGE_CENTRE.z / l };
})();
const OUT_HEADING = Math.atan2(OUT.z, OUT.x);
/** Along the ridge, square to OUT. */
const ALONG = { x: -OUT.z, z: OUT.x };
/** The ridge's crest: this far from the centre, toward home. */
const CREST_IN = 220;
/** The runway's centre: this far from the centre, away from home. */
const RUNWAY_OUT = 250;

const at = (out: number, along: number): { x: number; z: number } => ({
  x: RIDGE_CENTRE.x + out * OUT.x + along * ALONG.x,
  z: RIDGE_CENTRE.z + out * OUT.z + along * ALONG.z,
});

const RIDGE_RUNWAY: Runway = {
  id: "ridge",
  centre: v3(at(RUNWAY_OUT, 0).x, 7, at(RUNWAY_OUT, 0).z),
  // Along OUT: a takeoff along its heading rolls away from home.
  heading: OUT_HEADING,
  length: 380,
  width: 30,
};

/** The ridge: a row of hills square to the way home, tallest in the middle. */
const RIDGE_BUMPS: Bump[] = [
  { along: -300, h: 45, s: 110 },
  { along: -170, h: 82, s: 130 },
  { along: -50, h: 92, s: 130 },
  { along: 70, h: 90, s: 130 },
  { along: 190, h: 70, s: 120 },
  { along: 300, h: 36, s: 100 },
].map((b) => ({ ...at(-CREST_IN, b.along), s: b.s, h: b.h }));

const ridgeBase = {
  id: "ridge" as const,
  centre: RIDGE_CENTRE,
  /** Longer out past the runway than in toward home, wide along the ridge. */
  shoreR(theta: number): number {
    return (
      470 +
      80 * Math.cos(theta - OUT_HEADING) +
      20 * Math.sin(3 * theta + 0.8) +
      15 * Math.sin(5 * theta + 2.4)
    );
  },
  bumps: RIDGE_BUMPS,
  runway: RIDGE_RUNWAY,
};

/** Along the crest where the waterfall leaves it. */
const FALL_ALONG = 40;

export const RIDGE: IslandDef = {
  ...ridgeBase,
  landmarks(heightAt) {
    // The waterfall's lip, on the home side of the crest: walk down from
    // the crest toward home to where it falls away, about 120 m up.
    let out = -CREST_IN;
    let p = at(out, FALL_ALONG);
    while (heightAt(p.x, p.z) > 120) {
      out -= 2;
      p = at(out, FALL_ALONG);
    }
    const waterfall: Landmark = {
      id: "waterfall",
      kind: "waterfall",
      pos: v3(p.x, heightAt(p.x, p.z), p.z),
      scale: 1,
      // It falls toward home (the way it faces).
      rot: OUT_HEADING + Math.PI,
    };
    const ridgeTop = at(-CREST_IN, 0);
    return [
      waterfall,
      ...dress(ridgeBase, heightAt, {
        seed: 20261223,
        groves: [
          { ...at(-CREST_IN, -200), r: 110, n: 26 },
          { ...at(-CREST_IN, 200), r: 110, n: 26 },
          { ...at(-CREST_IN - 120, 0), r: 90, n: 16 },
          { ...at(60, 260), r: 80, n: 14 },
          { ...at(60, -260), r: 80, n: 14 },
          { x: ridgeTop.x, z: ridgeTop.z, r: 60, n: 6 },
        ],
        treeLine: 140,
        rocks: 18,
        side: 1,
      }),
    ];
  },
};
