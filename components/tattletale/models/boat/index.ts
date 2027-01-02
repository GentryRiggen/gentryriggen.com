import { Group, type Mesh } from "three";
import { block, Craft, paint } from "../../craft/mesh";
import { buildGlows, buildSmoke, type Glow } from "../../craft/sky";
import type { House } from "@/lib/tattletale/types";
import type { Dress } from "../dress";
import { buildHome, buildVeil, buildHatch } from "./fittings";
import { BULBS, buildHull, type Bench } from "./hull";
import { buildLamp, LAMPS, LANTERNS } from "./lamps";
import type { Live } from "./live";
import { drawBoatPrints } from "./prints";
import { buildPanes } from "./panes";
import { buildRooms } from "./rooms";
import { buildSea } from "./sea";
import { BOAT_SKIES } from "./skies";
import { buildCompanions } from "./stairs";
import { floorY, TALL } from "../../engine/layout";

/**
 * Gran's holiday boat, the Nosy Parker: a small old passenger boat, cut open
 * down the side. Her lines are in `lines.ts`; what is round her in `sea.ts`.
 */

const SMOKE: readonly (readonly [number, number, number])[] = [
  [11.35, 10.0, -0.2],
];

const GLOWS: readonly Glow[] = [
  ...BULBS.map((at, i): Glow => ({ at, size: 0.62, power: i % 3 ? 0.34 : 0.42 })),
  { at: [5.85, 9.3, 1.1], size: 1, power: 0.35 },
  { at: [7.25, 9.3, 1.1], size: 1, power: 0.35 },
  { at: [1.95, 10.1, -0.2], size: 1.5, power: 0.5 },
];

function build(house: House): Bench {
  const b: Bench = { solid: new Craft(), soft: new Craft() };
  buildHull(b, house);
  b.solid.take(buildCompanions(house));
  buildRooms(b);
  return b;
}

const ROOM_OF = {
  bunks: 0,
  washroom: 0,
  galley: 0,
  stores: 0,
  captain: 1,
  foyer: 1,
  saloon: 1,
  sundeck: 1,
  wheelhouse: 2,
  chartroom: 2,
} as const;

export const BOAT_DRESS: Dress = {
  build,
  // All that is out of doors moves: it is in `live`.
  outside: () =>
    new Craft().add(block(1, 0.1, 1, 0.01), "#14284c", paint, {
      at: [9, -12, -3],
    }),
  glows: [],
  pots: [],
  view: { x0: -1.2, x1: 19.4, y0: -0.8, y1: 10.3 },
  cut: [-0.16, 18.36, -0.26, 8.3],
  pools: [
    [5.85, 9.15, 1.15, 0.3],
    [7.25, 9.15, 1.15, 0.3],
    [-0.9, 5.4, 1.2, 0.5],
    [18.9, 6.1, 1, 0.5],
    [11.35, 9.9, 1.1, 0.4],
    [2, 8.2, 0.9, 0.4],
  ],
  skies: BOAT_SKIES,
  prints: drawBoatPrints,
  pendants: LAMPS,
  lanterns: LANTERNS,
  bounce: {
    bunks: "#5f7cae",
    washroom: "#93c4b6",
    galley: "#dcae58",
    stores: "#8c7048",
    captain: "#a8503f",
    foyer: "#cfae78",
    saloon: "#3f8480",
    sundeck: "#d99a78",
    wheelhouse: "#c8813f",
    chartroom: "#5a639c",
  },
  door: buildHatch,
  opens: {},
  cover: buildVeil,
  home: buildHome,
  halo: [0.02, 1.62, -0.85],
  kettle: { f: 0, x: 12.34, y: 0.965 },
  live(kit): Live {
    const sea = buildSea(kit);
    const group = new Group();
    const smoke = buildSmoke(SMOKE, kit.air, kit.scale);
    const panes = buildPanes(kit, sea.own);
    group.add(panes.mesh, sea.group, smoke, buildGlows(GLOWS, kit.air, kit.scale));
    // Lamps on chains: each hangs straight down, more or less.
    const lamps = new Map<string, { mesh: Mesh; drop: number; seed: number }>();
    Object.keys(LAMPS).forEach((id, i) => {
      const { x, drop } = LAMPS[id];
      const mesh = kit.piece(buildLamp(id));
      mesh.castShadow = false;
      mesh.position.set(x, floorY(ROOM_OF[id as keyof typeof ROOM_OF]) + TALL, 0.1);
      group.add(mesh);
      lamps.set(id, { mesh, drop, seed: i * 1.7 });
    });
    return {
      group,
      goPlain: sea.goPlain,
      swung: (id) => {
        const o = lamps.get(id);
        return o ? Math.sin(o.mesh.rotation.z) * (o.drop + 0.25) : 0;
      },
      step(now) {
        sea.step(now);
        panes.lean.value = now.lean;
        for (const { mesh, drop, seed } of lamps.values()) {
          // Straight down is where the sea says it is, and it comes late.
          const late = Math.sin(now.time * (2.6 - drop) + seed) * 0.25;
          const to = now.lean * (1.5 + late) * (now.isCalm ? 0.6 : 2);
          const k = 1 - Math.exp(-now.dt * 3.2);
          mesh.rotation.z += (to - mesh.rotation.z) * k;
        }
      },
    };
  },
};
