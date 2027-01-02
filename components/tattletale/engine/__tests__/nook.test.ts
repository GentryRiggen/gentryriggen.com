import { HOUSES } from "@/lib/tattletale/house";
import type { Room } from "@/lib/tattletale/types";
import { END, floorY, FRONT, TALL, Z_WALK } from "../layout";
import { FAR, Nook, type Pose, YAW } from "../nook";

const ROOMS = Object.values(HOUSES).flatMap((h) => h.rooms);
/** iPads and phones, both ways up. */
const SHAPES = [1133 / 744, 744 / 1133, 844 / 390, 390 / 844];

const open = (room: Room, k: number, aspect: number, herX?: number): Nook => {
  const nook = new Nook(room);
  const at = (x: number) => ({ x, y: floorY(room.f), z: Z_WALK });
  const you = at(room.x0 + 0.4 + (room.x1 - room.x0 - 0.8) * k);
  nook.open(room, you, herX === undefined ? null : at(herX), aspect);
  return nook;
};

/** Where in the picture that is, each from -1 to 1. */
function seen(p: Pose, aspect: number, x: number, y: number, z: number) {
  const { from, to, fov } = p;
  const f = [to.x - from.x, to.y - from.y, to.z - from.z];
  const d = Math.hypot(...f);
  const [fx, fy, fz] = f.map((v) => v / d);
  const flat = Math.hypot(fx, fz);
  const v = [x - from.x, y - from.y, z - from.z];
  const deep = v[0] * fx + v[1] * fy + v[2] * fz;
  const right = (-v[0] * fz + v[2] * fx) / flat;
  const up = (v[1] - deep * fy) / flat;
  const half = Math.tan(fov / 2) * deep;
  return { x: right / half / aspect, y: up / half, deep };
}

describe("inside a room", () => {
  it("never looks from outside its walls, however it is turned", () => {
    for (const room of ROOMS)
      for (const aspect of SHAPES)
        for (const k of [0, 0.5, 1])
          for (const to of [-9, -0.3, 0.3, 9]) {
            const nook = open(room, k, aspect);
            nook.turn(to, to);
            nook.pinch(to > 0 ? 1.3 : 0.1);
            for (let i = 0; i < 90; i += 1)
              nook.step(nookYou(room, k), null, 1 / 30, false);
            const { from } = nook.pose(aspect);
            expect(from.x).toBeGreaterThan(room.x0);
            expect(from.x).toBeLessThan(room.x1);
            expect(from.z).toBeGreaterThanOrEqual(FRONT);
            expect(from.z).toBeLessThan(END);
            expect(from.y).toBeGreaterThan(floorY(room.f));
            expect(from.y).toBeLessThan(floorY(room.f) + TALL);
          }
  });

  it("has all of you in the picture when you come in", () => {
    for (const room of ROOMS)
      for (const aspect of SHAPES)
        for (const k of [0, 0.3, 0.7, 1]) {
          const p = open(room, k, aspect).pose(aspect);
          const you = nookYou(room, k);
          for (const up of [0.05, 1.1]) {
            const at = seen(p, aspect, you.x, you.y + up, you.z);
            expect(Math.abs(at.x)).toBeLessThan(0.8);
            expect(Math.abs(at.y)).toBeLessThan(0.95);
          }
        }
  });

  it("keeps a friendly way off from Gran, wherever she stands", () => {
    for (const room of ROOMS)
      for (const herK of [0.1, 0.5, 0.9]) {
        const her = room.x0 + (room.x1 - room.x0) * herK;
        const nook = open(room, 0.4, SHAPES[0], her);
        nook.turn(her > nookYou(room, 0.4).x ? -2 : 2, 0);
        nook.pinch(0.1);
        const g = { x: her, y: floorY(room.f), z: Z_WALK };
        for (let i = 0; i < 90; i += 1)
          nook.step(nookYou(room, 0.4), g, 1 / 30, true);
        const { from } = nook.pose(SHAPES[0]);
        expect(Math.hypot(from.x - g.x, from.z - g.z)).toBeGreaterThan(1.6);
      }
  });

  it("goes out when it is pinched right past the end, and not before", () => {
    const nook = open(ROOMS[0], 0.5, 1.5);
    expect(nook.pinch((FAR.most / FAR.first) * 1.05)).toBe(false);
    nook.settle();
    expect(nook.pinch(1.2)).toBe(true);
    expect(YAW).toBeLessThan(Math.PI / 2);
  });
});

function nookYou(room: Room, k: number) {
  const x = room.x0 + 0.4 + (room.x1 - room.x0 - 0.8) * k;
  return { x, y: floorY(room.f), z: Z_WALK };
}
