// The world the game flies: home and the three islands round it, one
// height field over the open sea. Home is exactly as it was (no other
// island reaches it), so the 0.1 to 0.3 flights fly the same here.
import type { IslandDef } from "./island";
import { islandHeight, OPEN_SEA } from "./island";
import { HOME_AIRPORT, HOME_ISLAND, HOME_SPAWN } from "./home";
import { ORCHARD, PALM, RIDGE } from "./islands";
import type { Airport, World } from "./world";

export const ISLANDS: readonly IslandDef[] = [
  HOME_ISLAND,
  PALM,
  ORCHARD,
  RIDGE,
];

/** Metres of sea a terrain patch reaches past an island's furthest shore. */
const PAST_SHORE = 250;

/**
 * The square an island's terrain mesh covers (and its height counts in):
 * its furthest shore and the beach below it, with sea to spare, rounded up
 * to 50 m. Home's is 1150 round the origin, as 0.3.0 drew it.
 */
export function islandReach(def: IslandDef): {
  cx: number;
  cz: number;
  half: number;
} {
  let far = 0;
  for (let i = 0; i < 720; i++)
    far = Math.max(far, def.shoreR((i / 720) * Math.PI * 2));
  return {
    cx: def.centre.x,
    cz: def.centre.z,
    half: Math.ceil((far + PAST_SHORE) / 50) * 50,
  };
}

const REACHES = ISLANDS.map(islandReach);

function heightAt(x: number, z: number): number {
  let h = OPEN_SEA;
  for (let i = 0; i < ISLANDS.length; i++) {
    const r = REACHES[i];
    if (Math.abs(x - r.cx) > r.half || Math.abs(z - r.cz) > r.half) continue;
    h = Math.max(h, islandHeight(ISLANDS[i], x, z));
  }
  return h;
}

/** Each island's airport, and the way a delivery from it starts rolling. */
const AIRPORTS: Airport[] = [
  HOME_AIRPORT,
  // Away from home, out over the reef.
  { id: "palm", runway: "palm", island: "palm", takeoffDir: -1 },
  // East, the open side.
  { id: "orchard", runway: "orchard", island: "orchard", takeoffDir: 1 },
  // Away from the ridge (and home): over it there is no climbing out.
  { id: "ridge", runway: "ridge", island: "ridge", takeoffDir: 1 },
];

export const WORLD: World = {
  id: "archipelago",
  seaLevel: 0,
  heightAt,
  runways: ISLANDS.map((d) => d.runway),
  airports: AIRPORTS,
  landmarks: ISLANDS.flatMap((d) => d.landmarks(heightAt)),
  bounds: { cx: 0, cz: 0, radius: 5200 },
  spawn: HOME_SPAWN,
};
