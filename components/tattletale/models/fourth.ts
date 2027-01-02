import type { House, Room } from "@/lib/tattletale/types";
import { block, type Craft, sheet, type Stuff } from "../craft/mesh";
import { BACK, END, floorY, FRONT, STOREY, TALL } from "../engine/layout";

/**
 * What a cut-open house hasn't got, and a room has: ways through the walls
 * between, and the front part of it. From the front nothing of it shows. When
 * you go into a room, the front part slides out like a drawer (Look.seenFrom):
 * more of its floor, its ceiling and its paper, and a wall at the end, so that
 * there is a whole room round the camera, and nowhere a hole.
 */

/** Paper, tiles or boards: what the walls of a room are covered with. */
export interface Paper {
  print: number;
  /** As wide and as high as one sheet of it is. */
  size: readonly [number, number];
  stuff: Stuff;
}

/** A band across it: from, to, and how far it stands out. */
export interface Band {
  y0: number;
  y1: number;
  out: number;
  color: string;
  stuff: Stuff;
}

const PI = Math.PI;
/** Where people walk through, and how high. */
const JAMB = -0.02;
const LINTEL = 2.02;

/** A sheet whose paper goes on from the one beside it. */
function piece(
  w: number,
  h: number,
  { size }: Paper,
  u: number,
  v: number
): ReturnType<typeof sheet> {
  const g = sheet(w, h, size[0], size[1]);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1)
    uv.setXY(i, uv.getX(i) + u / size[0], uv.getY(i) + v / size[1]);
  return g;
}

const hasDoor = (house: House, room: Room, at: number): boolean =>
  house.doors.some((d) => d.f === room.f && Math.abs(d.x - at) < 0.01);

/** In the moonlight from before the house paint looks grey: a warm one, then. */
const POST = "#9c7a52";

/** What runs along a wall, as far as the door if there is one. */
function trims(
  c: Craft,
  room: Room,
  s: -1 | 1,
  bands: readonly Band[],
  z0: number,
  z1: number
): void {
  const x = (s < 0 ? room.x0 : room.x1) - s * 0.066;
  for (const { y0, y1, out, color, stuff } of bands)
    c.add(block(out, y1 - y0, z1 - z0, 0.006), color, stuff, {
      at: [x - (s * out) / 2, floorY(room.f) + y0, (z0 + z1) / 2],
    });
}

/** The wall on that side of a room, with the doorway left out of it. */
export function sideWall(
  c: Craft,
  house: House,
  room: Room,
  s: -1 | 1,
  paper: Paper,
  bands: readonly Band[],
  trim: { color: string; stuff: Stuff },
  /** A slide comes through the top of it, at the back. */
  isSlide = false
): void {
  const at = s < 0 ? room.x0 : room.x1;
  const inset = 0.07;
  const door = hasDoor(house, room, at);
  const all: (readonly [number, number, number, number])[] = !door
    ? [[BACK, FRONT, 0, TALL]]
    : [
        ...(isSlide
          ? ([
              [BACK, -0.5, 0, 1.7],
              [-0.5, JAMB, 0, TALL],
            ] as const)
          : ([[BACK, JAMB, 0, TALL]] as const)),
        [JAMB, FRONT, LINTEL, TALL],
      ];
  for (const [z0, z1, y0, y1] of all)
    c.add(
      piece(z1 - z0, y1 - y0, paper, s < 0 ? FRONT - z1 : z0 - BACK, y0),
      "#f0e6e0",
      paper.stuff,
      {
        at: [at - s * inset, floorY(room.f) + y0, (z0 + z1) / 2],
        turn: [0, (-s * PI) / 2, 0],
        print: paper.print,
      }
    );
  // Over the door, so that no light comes between it and its frame.
  if (door)
    c.add(block(0.18, 0.07, FRONT - JAMB, 0.006), trim.color, trim.stuff, {
      at: [at, floorY(room.f) + LINTEL - 0.06, (JAMB + FRONT) / 2],
    });
  const low = bands.filter((b) => b.y1 < (isSlide ? 1.7 : TALL + 1));
  trims(c, room, s, low, BACK, door ? JAMB - 0.03 : FRONT);
}

/** What the front part of a room is made of. */
export interface Fore {
  paper: Paper | null;
  bands: readonly Band[];
  /** What is on its floor, and how much of it one sheet is. */
  floor: { print: number; per: number; tint: string; stuff: Stuff };
  over: { color: string; stuff: Stuff } | null;
  /** Round its doors. */
  trim: { color: string; stuff: Stuff };
}

/** It begins under the edge of the room itself: no light comes between. */
const FROM = FRONT - 0.1;
const SHY = 0.005;

/** The part of a room that is taken off, to look in. */
export function foreRoom(
  c: Craft,
  house: House,
  room: Room,
  { paper, bands, floor, over, trim }: Fore
): void {
  const y = floorY(room.f);
  const w = room.x1 - room.x0;
  const mid = (room.x0 + room.x1) / 2;
  const deep = END - FROM;
  const turn = [0, PI, 0] as const;
  const { per } = floor;
  const g = sheet(w, deep, per, per);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1)
    uv.setXY(i, uv.getX(i) + room.x0 / per, uv.getY(i) - END / per);
  c.add(g, floor.tint, floor.stuff, {
    at: [mid, y + 0.002 - SHY, END],
    turn: [-PI / 2, 0, 0],
    print: floor.print,
  });
  if (over)
    c.add(sheet(w, deep), over.color, over.stuff, {
      at: [mid, y + TALL + SHY, FROM],
      turn: [PI / 2, 0, 0],
    });
  if (!paper) return;
  c.add(piece(w, STOREY, paper, 0.37, 0), "#f0e6e0", paper.stuff, {
    at: [mid, y, END],
    turn,
    print: paper.print,
  });
  for (const s of [-1, 1] as const) {
    const x = (s < 0 ? room.x0 : room.x1) - s * (0.07 - SHY);
    const side = [0, (-s * PI) / 2, 0] as const;
    const z = FROM + deep / 2;
    const u = s < 0 ? FRONT - END : FROM - BACK;
    c.add(piece(deep, TALL + 0.02, paper, u, 0), "#f0e6e0", paper.stuff, {
      at: [x, y, z],
      turn: side,
      print: paper.print,
    });
    trims(c, room, s, bands, FROM, END);
    // The near post of the doorway.
    if (hasDoor(house, room, s < 0 ? room.x0 : room.x1))
      c.add(block(0.2, LINTEL + 0.02, 0.2, 0.012), POST, trim.stuff, {
        at: [s < 0 ? room.x0 : room.x1, y, FROM],
      });
  }
  for (const { y0, y1, out, color, stuff } of bands)
    c.add(block(w, y1 - y0, out, 0.006), color, stuff, {
      at: [mid, y + y0, END - out / 2],
    });
}
