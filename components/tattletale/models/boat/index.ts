import { BACK, floorY, FRONT, TALL } from "../../engine/layout";
import {
  ball,
  block,
  brass,
  cloth,
  Craft,
  drape,
  paint,
  rod,
  wood,
} from "../../craft/mesh";
import { linkPoint } from "../../engine/layout";
import type { House, RoomId } from "@/lib/tattletale/types";
import { buildCover } from "../covers";
import type { Dress } from "../dress";
import { buildCurtain, buildDoor } from "../house";

/** The boat in plain shapes: enough to play on until it is built. */

const WALL: Record<RoomId, string> = {
  bunks: "#7e98a8",
  washroom: "#b9d0cb",
  galley: "#d9b46a",
  stores: "#8a7a5c",
  captain: "#8f4a3c",
  foyer: "#c9b08a",
  saloon: "#5d7a66",
  sundeck: "#a9c4cf",
  wheelhouse: "#b98a58",
  chartroom: "#6c6f96",
};

function build(house: House) {
  const solid = new Craft();
  const soft = new Craft();
  const deep = FRONT - BACK;
  for (const r of house.rooms) {
    const y = floorY(r.f);
    const x = (r.x0 + r.x1) / 2;
    const w = r.x1 - r.x0;
    solid.add(block(w, 0.12, deep, 0.01), "#b58a5a", wood, {
      at: [x, y - 0.12, (FRONT + BACK) / 2],
    });
    solid.add(block(w, TALL, 0.06, 0.01), WALL[r.id], paint, {
      at: [x, y, BACK - 0.03],
    });
    for (const at of [r.x0, r.x1])
      if (!house.doors.some((d) => d.f === r.f && d.x === at))
        solid.add(block(0.1, TALL, deep, 0.01), "#e9dcc0", paint, {
          at: [at, y, (FRONT + BACK) / 2],
        });
  }
  const v = { x: 0, y: 0, z: 0 };
  for (const l of house.links) {
    if (l.kind === "secret") continue;
    for (let i = 0; i < 13; i += 1) {
      linkPoint(l, 0.1 + (i / 12) * 0.8, v);
      solid.add(block(0.2, 0.06, 0.8, 0.01), "#70402a", wood, {
        at: [v.x, v.y - 0.06, v.z],
      });
    }
  }
  for (const s of house.surfaces)
    solid.add(block(s.x1 - s.x0, 0.06, 0.55, 0.01), "#8a5230", wood, {
      at: [(s.x0 + s.x1) / 2, floorY(s.f) + s.y - 0.06, -1.1],
    });
  return { solid, soft };
}

export const BOAT_DRESS: Dress = {
  build,
  outside: () => {
    const c = new Craft();
    c.add(block(90, 3, 30, 0.02), "#2c4f78", paint, { at: [9, -3.9, -14] });
    return c;
  },
  glows: [],
  pots: [],
  pendants: {
    bunks: { x: 3, drop: 0.5, color: "#ffb876" },
    washroom: { x: 7, drop: 0.45, color: "#ffe2b4" },
    galley: { x: 11, drop: 0.5, color: "#ffc27a" },
    stores: { x: 15, drop: 0.5, color: "#ffa95c" },
    captain: { x: 1.9, drop: 0.5, color: "#ffb066" },
    foyer: { x: 6.2, drop: 0.45, color: "#ffb56a" },
    saloon: { x: 11.3, drop: 0.5, color: "#ffb066" },
    sundeck: { x: 16, drop: 0.5, color: "#ffc88a" },
    wheelhouse: { x: 6.3, drop: 0.5, color: "#ffb876" },
    chartroom: { x: 11.2, drop: 0.5, color: "#ffae78" },
  },
  lanterns: {},
  bounce: WALL,
  door: buildDoor,
  opens: {},
  cover: (spot) => {
    const had = buildCurtain(spot.kind) ?? buildCover(spot.kind);
    if (had) return had;
    const c = new Craft();
    if (spot.kind === "counter") {
      c.add(block(0.88, 0.9, 0.4, 0.02), "#7a4a2c", wood);
      return { craft: c, at: [0, 0, -0.75] };
    }
    if (spot.kind === "sail" || spot.kind === "flags") {
      c.add(
        drape(spot.half * 2, 1.95, 5, 0.04),
        spot.kind === "sail" ? "#e9dfc6" : "#c4473a",
        cloth
      );
      return { craft: c, at: [0, 0.05, -0.9] };
    }
    return null;
  },
  home: () => {
    const post = new Craft();
    post.add(block(0.5, 0.08, 0.36, 0.02), "#6a3520", wood);
    post.add(block(0.1, 1.95, 0.1, 0.02), "#6a3520", wood, {
      at: [-0.2, 0, 0],
    });
    post.add(block(0.5, 0.08, 0.1, 0.02), "#6a3520", wood, {
      at: [0, 1.95, 0],
    });
    // Hangs from its own top, so that it swings.
    const bell = new Craft();
    bell.add(rod(0.2, 0.09, 0.3, 20), "#d8a94e", brass, { at: [0, -0.4, 0] });
    bell.add(ball(0.05, 10), "#8a6a2a", brass, { at: [0, -0.43, 0] });
    return [
      { craft: post, at: [0, 0, -1.2], as: "body" },
      { craft: bell, at: [0.03, 1.94, -1.2], as: "bob" },
    ];
  },
  halo: [0.03, 1.6, -0.9],
  kettle: { f: 0, x: 12.34, y: 0.965 },
};
