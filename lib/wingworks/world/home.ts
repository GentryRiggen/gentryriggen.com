// The home island: a hill, a sandy shore, groves, rocks, a lighthouse on a
// point, and a runway near the east edge so takeoffs head out over the water.
import { v3 } from "../math";
import type { Bump, IslandDef } from "./island";
import { islandHeight, seeded } from "./island";
import type { Airport, Landmark, Runway, World } from "./world";
import { onRunway, runwayFrame } from "./world";

/** Shoreline radius by angle: a varied coast with one long point to the NW. */
function shoreR(theta: number): number {
  const point = Math.exp(-(((theta - 2.4) / 0.28) ** 2));
  return (
    690 +
    70 * Math.sin(2 * theta + 1) +
    45 * Math.sin(3 * theta + 2.2) +
    25 * Math.sin(5 * theta) +
    230 * point
  );
}

// The hill (two shoulders, tallest first) and some low rolling lumps.
const BUMPS: Bump[] = [
  { x: -200, z: -350, s: 170, h: 135 },
  { x: -380, z: -250, s: 110, h: 60 },
  { x: -40, z: 220, s: 150, h: 16 },
  { x: -300, z: 260, s: 120, h: 22 },
  { x: 120, z: -260, s: 110, h: 12 },
];

const RUNWAY_Y = 5;

export const HOME_RUNWAY: Runway = {
  id: "home",
  centre: v3(330, RUNWAY_Y, 0),
  heading: 0,
  length: 450,
  width: 30,
};

/**
 * The way the hangar's open doors face, in the runways' heading convention
 * (0 along +x, PI/2 along +z). The hangar stands at z = +52 beside the
 * runway (z = 0), so its doors face -z, onto the runway. Inside, the hangar
 * keeps the world's axes: a plane on its turntable faces +x, along the
 * runway, and the scene draws the island offset by -HANGAR_POS.
 */
export const HANGAR_HEADING = -Math.PI / 2;
export const HANGAR_POS = v3(135, RUNWAY_Y, 52);

/** The hangar's yard, levelled like the runway. */
const HANGAR_PAD: Runway = {
  id: "hangar",
  centre: HANGAR_POS,
  heading: 0,
  length: 50,
  width: 40,
};

const CORRIDOR_HALF = 30;
const CORRIDOR_EXTRA = 300;
function inKeepOut(x: number, z: number, margin = 0): boolean {
  const { u, v } = runwayFrame(HOME_RUNWAY, x, z);
  if (
    Math.abs(u) <= HOME_RUNWAY.length / 2 + CORRIDOR_EXTRA + margin &&
    Math.abs(v) <= CORRIDOR_HALF + margin
  )
    return true;
  const hv = runwayFrame(HANGAR_PAD, x, z);
  return (
    Math.abs(hv.u) <= 25 + 15 + margin && Math.abs(hv.v) <= 20 + 15 + margin
  );
}

function buildLandmarks(
  heightAt: (x: number, z: number) => number
): Landmark[] {
  // Fixed seeded LCG: the island is the same every time.
  const rnd = seeded(20261220);
  const out: Landmark[] = [];
  const put = (
    id: string,
    kind: Landmark["kind"],
    x: number,
    z: number,
    scale: number,
    rot: number
  ): void => {
    out.push({ id, kind, pos: v3(x, heightAt(x, z), z), scale, rot });
  };

  // Lighthouse: on the tip of the point (furthest shore towards the NW).
  let bestA = 2.4;
  for (let a = 1.9; a <= 2.9; a += 0.01)
    if (shoreR(a) > shoreR(bestA)) bestA = a;
  let lr = shoreR(bestA) - 25;
  while (heightAt(lr * Math.cos(bestA), lr * Math.sin(bestA)) < 1.5) lr -= 5;
  put(
    "lighthouse",
    "lighthouse",
    lr * Math.cos(bestA),
    lr * Math.sin(bestA),
    1,
    0
  );

  put("windsock", "windsock", 250, -34, 1, 0);
  put("tower", "tower", 225, 80, 1, -Math.PI / 2);

  // Groves: clusters of trees, thick at the middle, none above the tree line.
  const groves = [
    { x: -30, z: 330, r: 110, n: 34 },
    { x: -420, z: 40, r: 120, n: 38 },
    { x: 150, z: -330, r: 90, n: 26 },
    { x: -130, z: -80, r: 80, n: 22 },
    { x: 330, z: 190, r: 70, n: 16 },
    { x: -330, z: -400, r: 70, n: 14 },
  ];
  let ti = 0;
  for (const g of groves) {
    let placed = 0;
    for (let tries = 0; placed < g.n && tries < g.n * 12; tries++) {
      const ang = rnd() * Math.PI * 2;
      const rad = g.r * Math.sqrt(rnd()) * (0.4 + 0.6 * rnd());
      const x = g.x + rad * Math.cos(ang);
      const z = g.z + rad * Math.sin(ang);
      const h = heightAt(x, z);
      const dist = Math.hypot(x, z);
      const shore = shoreR(Math.atan2(z, x));
      const sc = 0.8 + rnd() * 0.7;
      const rot = rnd() * Math.PI * 2;
      if (h < 3 || h > 85 || dist > shore - 30 || inKeepOut(x, z, 10)) continue;
      put(`tree${ti++}`, "tree", x, z, sc, rot);
      placed++;
    }
  }

  // Rocks near the shore.
  let ri = 0;
  for (let tries = 0; ri < 28 && tries < 600; tries++) {
    const ang = rnd() * Math.PI * 2;
    const rad = shoreR(ang) - 4 - rnd() * 45;
    const x = rad * Math.cos(ang);
    const z = rad * Math.sin(ang);
    const sc = 0.7 + rnd() * 1.6;
    const rot = rnd() * Math.PI * 2;
    if (heightAt(x, z) < 0.8 || inKeepOut(x, z, 10)) continue;
    put(`rock${ri++}`, "rock", x, z, sc, rot);
  }
  return out;
}

/** The home island, as one of the archipelago's. */
export const HOME_ISLAND: IslandDef = {
  id: "home",
  centre: { x: 0, z: 0 },
  shoreR,
  bumps: BUMPS,
  runway: HOME_RUNWAY,
  pads: [HANGAR_PAD],
  landmarks: buildLandmarks,
};

const SPAWN_X = HOME_RUNWAY.centre.x - HOME_RUNWAY.length / 2 + 15;

export const HOME_AIRPORT: Airport = {
  id: "home",
  runway: "home",
  island: "home",
  takeoffDir: 1,
};

/** Where every flight starts: the hangar end of the home runway. */
export const HOME_SPAWN: World["spawn"] = {
  runway: "home",
  pos: v3(SPAWN_X, RUNWAY_Y, 0),
  heading: 0,
};

const homeHeight = (x: number, z: number): number =>
  islandHeight(HOME_ISLAND, x, z);

/**
 * The home island alone, as 0.1 to 0.3 flew it (the tests that predate the
 * archipelago fly here). The game flies `WORLD` (archipelago.ts).
 */
export const HOME: World = {
  id: "home",
  seaLevel: 0,
  heightAt: homeHeight,
  runways: [HOME_RUNWAY],
  airports: [HOME_AIRPORT],
  landmarks: buildLandmarks(homeHeight),
  bounds: { cx: 0, cz: 0, radius: 3000 },
  spawn: HOME_SPAWN,
};

export { onRunway };
