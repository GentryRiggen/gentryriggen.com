import { getShip } from "../ships";
import type { ShipId, ShipSpec } from "../ships/types";
import { buildHull, hullHalfBreadth } from "../sim/geometry";
import {
  floorZ,
  insideBlocker,
  pointInPolygon,
  WALK_RADIUS_M,
  type V2,
  type WalkMap,
} from "../walk";
import { DOOR_MIN_M, pieceBlocker, signedArea } from "./kit";
import { liftCars, withInterior } from "./merge";
import { MODERN_PIECE_MOUNT } from "./modernPieces";
import type { Furniture, InteriorMap, Room } from "./types";
import { roomFloorZ } from "./water";

/**
 * The shared check for every ship's interior: `validateInterior` returns
 * plain-English problems (each naming the room, seam, link or piece), and
 * an empty list when the rooms hold together. Pure TypeScript, no jest, so
 * the draft script can run it too. Where a rule differs between ships it is
 * driven by the interior's own flags (`deckRoom`, `lifts`, `noWalk`), never
 * by a ship id. Run over every ship by `__tests__/allInteriors.test.ts`.
 */

const TOL = 1e-3;
/** The floor over a room above it is this thick (m). */
const SLAB_M = 0.2;
/** Clear head height wanted over every walkable point (m). */
const HEADROOM_M = 2.1;
/** A chamfered right-angle corner turns this much at each end. */
const MAX_REFLEX_TURN = Math.PI / 4 + 1e-6;
/** A floor this far over her sheer line counts as level with it (m). */
const HULL_SHEER_TOL_M = 0.02;
/** The BFS grid step (m). */
const GRID_M = 0.1;
/** Pieces hung on a wall (their `at` is the wall's foot). */
const WALL_PIECES: ReadonlySet<string> = new Set([
  "sconce",
  "porthole",
  "pipes",
  "fire-buckets",
  "hose-reel",
  "clock-panel",
  "red-cross",
  "window",
]);

const near = (p: V2, q: V2) =>
  Math.abs(p[0] - q[0]) <= TOL && Math.abs(p[1] - q[1]) <= TOL;

function edges(poly: readonly V2[]): [V2, V2][] {
  return poly.map((a, i) => [a, poly[(i + 1) % poly.length]]);
}

function segDist(p: V2, a: V2, b: V2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const u =
    len2 > 0
      ? Math.max(
          0,
          Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)
        )
      : 0;
  return Math.hypot(p[0] - (a[0] + u * dx), p[1] - (a[1] + u * dy));
}

function segmentsCross(a: V2, b: V2, c: V2, d: V2): boolean {
  const o = (p: V2, q: V2, r: V2) =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(c, d, a);
  const d2 = o(c, d, b);
  const d3 = o(a, b, c);
  const d4 = o(a, b, d);
  if (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  )
    return true;
  // Touching or overlapping counts too (non-adjacent edges never meet).
  return (
    segDist(a, c, d) < 1e-9 ||
    segDist(b, c, d) < 1e-9 ||
    segDist(c, a, b) < 1e-9 ||
    segDist(d, a, b) < 1e-9
  );
}

function bounds(poly: readonly V2[]) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return {
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    y0: Math.min(...ys),
    y1: Math.max(...ys),
  };
}

const fmt = (p: V2) => `(${+p[0].toFixed(2)}, ${+p[1].toFixed(2)})`;

/** Ship-frame z of a room's ceiling at (x, y): a ramp's is over its higher end. */
function ceilingZ(room: Room, x: number, y: number, spec: ShipSpec): number {
  if (!room.ramp) return roomFloorZ(room, x, y, spec) + room.ceilingM;
  const [fx, fy] = room.ramp.from;
  return roomFloorZ(room, fx, fy, spec) + room.ceilingM;
}

/**
 * Every problem with a ship's interior, in plain English; `[]` when it is
 * good. `deckMap` is her open-deck map (`SHIP_WALKS[ship].deck`): the
 * interior is merged into it here, as the game does.
 */
export function validateInterior(
  ship: ShipId,
  interior: InteriorMap,
  deckMap: WalkMap
): string[] {
  const problems: string[] = [];
  const bad = (message: string) => problems.push(message);
  // A ship may walk her sister's decks and rooms by reference (the Olympic
  // walks the Titanic's, spec R19) when the two hulls are one copy (the
  // same stations); every check below still runs against her own spec.
  const borrowed =
    interior.ship !== ship &&
    interior.ship === deckMap.ship &&
    JSON.stringify(getShip(interior.ship).stations) ===
      JSON.stringify(getShip(ship).stations);
  if (interior.ship !== ship && !borrowed)
    bad(`The interior is for ${interior.ship}, not ${ship}.`);
  const spec = getShip(ship);

  let map: WalkMap;
  try {
    map = withInterior(deckMap, interior);
  } catch (e) {
    bad(
      `The rooms cannot be merged into the deck map: ${(e as Error).message}.`
    );
    return problems;
  }

  let lifted: ReturnType<typeof liftCars>;
  try {
    lifted = liftCars(interior);
  } catch (e) {
    bad(`A lift shaft is wrong: ${(e as Error).message}.`);
    return problems;
  }
  const rooms: readonly Room[] = [...interior.rooms, ...lifted.rooms];
  const seams = [...interior.seams, ...lifted.seams];
  const byId = new Map<string, Room>();
  for (const r of rooms) {
    if (byId.has(r.id)) bad(`Room ${r.id} is listed twice.`);
    byId.set(r.id, r);
  }
  const walkable = rooms.filter((r) => !r.noWalk);
  if (
    rooms.length > 0 &&
    interior.seams.length === 0 &&
    lifted.seams.length === 0
  )
    bad("The interior has rooms but no doorways (seams) between them.");
  if (rooms.length > 0 && (interior.entries ?? []).length === 0)
    bad("The interior has rooms but no entries (the camera picker's buttons).");
  /** Rooms inside her, not an open-deck room (the Concordia's pool hall). */
  const inside = rooms.filter((r) => !r.deckRoom);

  const seamsOf = (id: string) =>
    seams.filter((s) => s.a === id || s.b === id).map((s) => s.at);
  const isSeamEdge = (id: string, a: V2, b: V2) =>
    seamsOf(id).some(
      ([p, q]) => (near(a, p) && near(b, q)) || (near(a, q) && near(b, p))
    );
  const seamEdgeIndex = (room: Room, at: readonly [V2, V2]) =>
    edges(room.outline).findIndex(
      ([a, b]) =>
        (near(a, at[0]) && near(b, at[1])) || (near(a, at[1]) && near(b, at[0]))
    );
  const wallsOf = (room: Room) =>
    edges(room.outline).filter(([a, b]) => !isSeamEdge(room.id, a, b));

  // --- Rooms: deck, outline, zone, look --------------------------------
  const decks = spec.decks.map((d) => d.name);
  for (const r of rooms) {
    if (!decks.includes(r.deck))
      bad(`Room ${r.id} is on deck "${r.deck}", which ${ship} does not have.`);
    if (r.outline.length < 3) {
      bad(`Room ${r.id} has fewer than three corners.`);
      continue;
    }
    if (!(signedArea(r.outline) > 0))
      bad(`Room ${r.id}'s outline is not counter-clockwise.`);
    const es = edges(r.outline);
    for (const [a, b] of es)
      if (!(Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.05))
        bad(`Room ${r.id} has a tiny or zero-length wall at ${fmt(a)}.`);
    let crosses = false;
    for (let i = 0; i < es.length && !crosses; i += 1)
      for (let j = i + 2; j < es.length && !crosses; j += 1) {
        if (i === 0 && j === es.length - 1) continue; // adjacent
        if (segmentsCross(...es[i], ...es[j])) {
          crosses = true;
          bad(
            `Room ${r.id}'s outline crosses or touches itself (walls ${i} and ${j}).`
          );
        }
      }
    if (!(r.ceilingM > 0)) bad(`Room ${r.id} has no ceiling height.`);
    if (!r.zone || r.zone.length === 0) bad(`Room ${r.id} has no zone.`);
    if (!r.look || !r.look.finish || !r.look.floor || !r.look.lamp)
      bad(`Room ${r.id} has no look (finish, floor and lamp).`);
  }

  // --- Inside her hull and beam ----------------------------------------
  const hull = buildHull(spec);
  for (const r of rooms) {
    if (r.deckRoom) continue;
    let beamBad = false;
    let hullBad = false;
    for (const [x, y] of r.outline) {
      // A balcony hangs out to her edge; every other room is inside it.
      const margin = r.kind === "balcony" ? 0 : 0.3;
      if (!beamBad && !(Math.abs(y) <= spec.beam / 2 - margin)) {
        beamBad = true;
        bad(`Room ${r.id} sticks out past her beam at ${fmt([x, y])}.`);
      }
      // Rooms at or below her sheer line are inside the hull: just under
      // the floor, or the hull's top edge for a floor level with it. A
      // floor rounded to 0.01 can sit a hair over the sheer (the Titanic's
      // C deck), so the line has a 2 cm tolerance.
      const floor = roomFloorZ(r, x, y, spec);
      if (hullBad || floor > spec.sheerZ(x) + HULL_SHEER_TOL_M) continue;
      const z = Math.min(floor, spec.sheerZ(x)) - 0.3;
      if (!(Math.abs(y) < hullHalfBreadth(hull, x, z) - 0.3)) {
        hullBad = true;
        bad(`Room ${r.id} is outside her hull at ${fmt([x, y])}.`);
      }
    }
    if (r.water === "compartment") {
      const b = bounds(r.outline);
      const inOne = spec.compartments.some(
        (c) => c.fromX <= b.x0 && b.x1 <= c.toX
      );
      if (!inOne)
        bad(`Room ${r.id} floods by compartment but spans more than one.`);
    }
  }

  // --- Seams ------------------------------------------------------------
  for (const s of seams) {
    const name = `Seam ${s.a} to ${s.b}`;
    const a = byId.get(s.a);
    const b = byId.get(s.b);
    if (!a || !b) {
      bad(`${name}: ${!a ? s.a : s.b} is not a room.`);
      continue;
    }
    if (a.noWalk || b.noWalk)
      bad(`${name}: a drawn-only (noWalk) room cannot have a doorway.`);
    const onA = seamEdgeIndex(a, s.at) >= 0;
    const onB = seamEdgeIndex(b, s.at) >= 0;
    if (!onA) bad(`${name} is not an edge of ${s.a}.`);
    if (!onB) bad(`${name} is not an edge of ${s.b}.`);
    const [p, q] = s.at;
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < DOOR_MIN_M - 1e-9)
      bad(`${name} is narrower than a doorway (${DOOR_MIN_M} m).`);
    let stepM = 0;
    for (let k = 0; k <= 10; k += 1) {
      const x = p[0] + ((q[0] - p[0]) * k) / 10;
      const y = p[1] + ((q[1] - p[1]) * k) / 10;
      stepM = Math.max(
        stepM,
        Math.abs(floorZ(map, s.a, x, spec, y) - floorZ(map, s.b, x, spec, y))
      );
    }
    if (stepM > 0.02)
      bad(`${name} is not level: the floors differ by ${stepM.toFixed(2)} m.`);
    if (
      !(map.seams ?? []).some(
        (m) =>
          ((m.a === s.a && m.b === s.b) || (m.a === s.b && m.b === s.a)) &&
          ((near(m.at[0], p) && near(m.at[1], q)) ||
            (near(m.at[0], q) && near(m.at[1], p)))
      )
    )
      bad(`${name} is missing from the merged walk map's seams.`);
    // The merged map must hold it as an edge of both areas (a seam that
    // matches no edge is silently ignored by the walker).
    for (const self of [s.a, s.b]) {
      const area = map.areas.find((x) => x.id === self);
      const hit =
        !!area &&
        edges(area.outline).some(
          ([c, d]) => (near(c, p) && near(d, q)) || (near(c, q) && near(d, p))
        );
      if (!hit) bad(`${name} is not found by the walker on the ${self} side.`);
    }
  }

  // --- Reflex corners ---------------------------------------------------
  for (const r of walkable) {
    const n = r.outline.length;
    const ends = seamsOf(r.id).flat();
    for (let i = 0; i < n; i += 1) {
      const p = r.outline[(i + n - 1) % n];
      const c = r.outline[i];
      const q = r.outline[(i + 1) % n];
      const ax = c[0] - p[0];
      const ay = c[1] - p[1];
      const bx = q[0] - c[0];
      const by = q[1] - c[1];
      const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
      if (turn >= -MAX_REFLEX_TURN) continue;
      if (!ends.some((e) => near(e, c)))
        bad(
          `Room ${r.id} has a sharp inward corner at ${fmt(c)} (chamfer it, or end a doorway there).`
        );
    }
  }

  // --- Reachability -----------------------------------------------------
  const doors = interior.links.filter((l) => l.kind === "door");
  if (doors.length === 0 && walkable.length > 0)
    bad("There is no deck door, so nothing inside can be reached.");
  const seen = new Set<string>();
  for (const d of doors) seen.add(d.to.area);
  const insideIds = new Set(inside.map((r) => r.id));
  let grew = true;
  while (grew) {
    grew = false;
    const join = (a: string, b: string) => {
      if (!insideIds.has(a) || !insideIds.has(b)) return;
      if (seen.has(a) !== seen.has(b)) {
        seen.add(a);
        seen.add(b);
        grew = true;
      }
    };
    for (const s of seams) join(s.a, s.b);
    for (const l of interior.links) join(l.from.area, l.to.area);
    // A shaft's cars: the ride joins every stop to every other.
    for (const l of interior.lifts ?? [])
      for (let i = 0; i + 1 < l.stops.length; i += 1)
        join(`${l.id}@${l.stops[i].deck}`, `${l.id}@${l.stops[i + 1].deck}`);
  }
  for (const r of inside)
    if (!r.noWalk && !seen.has(r.id))
      bad(
        `Room ${r.id} cannot be reached from a deck door (by doorways, links or lifts).`
      );
  for (const r of inside)
    if (r.noWalk && seen.has(r.id))
      bad(
        `Room ${r.id} is drawn only (noWalk) but a doorway or link leads in.`
      );

  // --- Links ------------------------------------------------------------
  for (const l of interior.links)
    for (const end of [l.from, l.to]) {
      const area = map.areas.find((a) => a.id === end.area);
      if (!area) {
        bad(`Link ${l.id}: ${end.area} is not an area.`);
        continue;
      }
      if (!pointInPolygon(end.at, area.outline))
        bad(`Link ${l.id}: its end ${fmt(end.at)} is outside ${end.area}.`);
      if (insideBlocker(map, end.area, end.at, WALK_RADIUS_M))
        bad(`Link ${l.id}: its end in ${end.area} is blocked by furniture.`);
      const room = byId.get(end.area);
      if (!room) continue;
      for (const [a, b] of wallsOf(room))
        if (segDist(end.at, a, b) < WALK_RADIUS_M) {
          bad(`Link ${l.id}: its end in ${end.area} is too close to a wall.`);
          break;
        }
    }

  for (const d of doors) {
    const deck = deckMap.areas.find((a) => a.id === d.from.area);
    if (!deck) {
      bad(`Deck door ${d.id}: ${d.from.area} is not an open-deck area.`);
      continue;
    }
    if (!pointInPolygon(d.from.at, deck.outline))
      bad(`Deck door ${d.id}: its outside end is not on the open deck.`);
    // The face: a house (a box blocker) or the deck's own wall.
    let face = Infinity;
    for (const b of deckMap.blockers)
      if (b.kind === "box" && b.area === deck.id) {
        const cx = Math.max(b.min[0], Math.min(b.max[0], d.from.at[0]));
        const cy = Math.max(b.min[1], Math.min(b.max[1], d.from.at[1]));
        face = Math.min(face, Math.hypot(d.from.at[0] - cx, d.from.at[1] - cy));
      }
    deck.wallEdges?.forEach((i) => {
      const a = deck.outline[i];
      const b = deck.outline[(i + 1) % deck.outline.length];
      face = Math.min(face, segDist(d.from.at, a, b));
    });
    if (!(face <= 0.5))
      bad(
        `Deck door ${d.id}: its outside end is more than 0.5 m from a house face.`
      );
    if (face < WALK_RADIUS_M)
      bad(`Deck door ${d.id}: its outside end is too close to the house face.`);
    if (insideBlocker(deckMap, deck.id, d.from.at, WALK_RADIUS_M))
      bad(`Deck door ${d.id}: its outside end is blocked.`);
    const inner = byId.get(d.to.area);
    if (inner && inner.deck !== deck.deck && !inner.deckRoom)
      bad(
        `Deck door ${d.id}: it opens from deck ${deck.deck} onto a room on deck ${inner.deck}.`
      );
  }

  // --- Headroom ---------------------------------------------------------
  for (const r of walkable) {
    const b = bounds(r.outline);
    let worst = Infinity;
    let worstAt: V2 = [0, 0];
    for (let x = b.x0 + 0.125; x < b.x1; x += 0.25)
      for (let y = b.y0 + 0.125; y < b.y1; y += 0.25) {
        if (!pointInPolygon([x, y], r.outline)) continue;
        const f = roomFloorZ(r, x, y, spec);
        let clear = ceilingZ(r, x, y, spec) - f;
        for (const o of rooms) {
          if (o === r || !pointInPolygon([x, y], o.outline)) continue;
          const of = roomFloorZ(o, x, y, spec);
          if (of > f) clear = Math.min(clear, of - SLAB_M - f);
        }
        if (clear < worst) {
          worst = clear;
          worstAt = [x, y];
        }
      }
    if (worst < HEADROOM_M)
      bad(
        `Room ${r.id} has only ${worst.toFixed(2)} m of headroom at ${fmt(worstAt)} (needs ${HEADROOM_M} m).`
      );
  }

  // --- Shut doors -------------------------------------------------------
  for (const d of interior.shutDoors) {
    const r = byId.get(d.room);
    if (!r) {
      bad(`A shut door is in ${d.room}, which is not a room.`);
      continue;
    }
    const wall = wallsOf(r).find(([a, b]) => segDist(d.at, a, b) < 0.01);
    if (!wall) {
      bad(`A shut door in ${d.room} at ${fmt(d.at)} is not on a wall.`);
      continue;
    }
    const [a, b] = wall;
    // Inward normal of a counter-clockwise edge: its left.
    const inward = Math.atan2(b[0] - a[0], -(b[1] - a[1]));
    const diff = Math.atan2(
      Math.sin(d.facing - inward),
      Math.cos(d.facing - inward)
    );
    if (Math.abs(diff) >= 1e-6)
      bad(`A shut door in ${d.room} at ${fmt(d.at)} faces out of the room.`);
    for (const [p, q] of seamsOf(r.id))
      if (segDist(d.at, p, q) < 0.8)
        bad(`A shut door in ${d.room} at ${fmt(d.at)} is in a doorway.`);
  }

  // --- Furniture --------------------------------------------------------
  const isWallPiece = (f: Furniture) =>
    WALL_PIECES.has(f.piece) ||
    (MODERN_PIECE_MOUNT as Partial<Record<string, string>>)[f.piece] === "wall";
  for (const f of interior.furniture) {
    const name = `${f.piece} at ${fmt(f.at)} in ${f.room}`;
    const r = byId.get(f.room);
    if (!r) {
      bad(`The ${name} is in a room that does not exist.`);
      continue;
    }
    const nearWall =
      Math.min(...edges(r.outline).map(([a, b]) => segDist(f.at, a, b))) <=
      0.1 + 1e-9;
    if (!pointInPolygon(f.at, r.outline) && !(isWallPiece(f) && nearWall))
      bad(`The ${name} is outside its room.`);
    if (WALL_PIECES.has(f.piece)) {
      const d = Math.min(...wallsOf(r).map(([a, b]) => segDist(f.at, a, b)));
      if (!(d <= 0.1 + 1e-6))
        bad(`The ${name} is a wall piece but is not on a wall.`);
    }
    if (!f.blocks) continue;
    const quarter = f.yaw / (Math.PI / 2);
    if (!(Math.abs(quarter - Math.round(quarter)) < 1e-9))
      bad(`The blocking ${name} is not square to the ship.`);
    let bl: ReturnType<typeof pieceBlocker>;
    try {
      bl = pieceBlocker(f);
    } catch (e) {
      bad(`The blocking ${name} has no footprint: ${(e as Error).message}.`);
      continue;
    }
    if (!bl || bl.kind !== "box") continue;
    // Its corners, nudged 1 mm in so a box flush with a wall counts as inside.
    const [x0, y0] = [bl.min[0] + TOL, bl.min[1] + TOL];
    const [x1, y1] = [bl.max[0] - TOL, bl.max[1] - TOL];
    const corners: V2[] = [
      [x0, y0],
      [x1, y1],
      [x0, y1],
      [x1, y0],
    ];
    if (corners.some((c) => !pointInPolygon(c, r.outline)))
      bad(`The blocking ${name} does not fit inside its room.`);
  }
  for (const s of seams) {
    const mid: V2 = [
      (s.at[0][0] + s.at[1][0]) / 2,
      (s.at[0][1] + s.at[1][1]) / 2,
    ];
    for (const id of [s.a, s.b])
      if (insideBlocker(map, id, mid, 0.6))
        bad(
          `Furniture blocks the doorway between ${s.a} and ${s.b} (in ${id}).`
        );
  }

  // --- Passability (a BFS with the body's radius) -----------------------
  for (const room of walkable) {
    if (room.deckRoom) continue;
    passability(room);
  }

  function passability(room: Room): void {
    const R = WALK_RADIUS_M;
    const STEP = GRID_M;
    const walls = wallsOf(room);
    const b = bounds(room.outline);
    const nx = Math.ceil((b.x1 - b.x0) / STEP) + 1;
    const ny = Math.ceil((b.y1 - b.y0) / STEP) + 1;
    const at = (i: number, j: number): V2 => [b.x0 + i * STEP, b.y0 + j * STEP];
    // Blockers in this room only: the walker's own test filters the same.
    const free = new Uint8Array(nx * ny);
    for (let i = 0; i < nx; i += 1)
      for (let j = 0; j < ny; j += 1) {
        const p = at(i, j);
        if (!pointInPolygon(p, room.outline)) continue;
        if (walls.some(([a, c]) => segDist(p, a, c) < R)) continue;
        if (insideBlocker(map, room.id, p, R)) continue;
        free[i * ny + j] = 1;
      }
    /** The free cell nearest p (within 0.2 m), or -1. */
    const cellNear = (p: V2): number => {
      let best = -1;
      let bestD = 0.2;
      const ci = Math.round((p[0] - b.x0) / STEP);
      const cj = Math.round((p[1] - b.y0) / STEP);
      for (let i = ci - 2; i <= ci + 2; i += 1)
        for (let j = cj - 2; j <= cj + 2; j += 1) {
          if (i < 0 || j < 0 || i >= nx || j >= ny || !free[i * ny + j])
            continue;
          const q = at(i, j);
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (d <= bestD) {
            bestD = d;
            best = i * ny + j;
          }
        }
      return best;
    };
    // Where the walker must get to: 0.4 m in from each doorway's middle,
    // each link end, each end of a corridor's axis.
    const targets: [string, V2][] = [];
    for (const s of seams) {
      if (s.a !== room.id && s.b !== room.id) continue;
      const k = seamEdgeIndex(room, s.at);
      if (k < 0) continue; // reported with the seams
      const a = room.outline[k];
      const c = room.outline[(k + 1) % room.outline.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      targets.push([
        `the doorway to ${s.a === room.id ? s.b : s.a}`,
        [
          (a[0] + c[0]) / 2 - ((c[1] - a[1]) / len) * 0.4,
          (a[1] + c[1]) / 2 + ((c[0] - a[0]) / len) * 0.4,
        ],
      ]);
    }
    for (const l of interior.links)
      for (const end of [l.from, l.to])
        if (end.area === room.id) targets.push([`link ${l.id}`, end.at]);
    if (room.axis && !room.ramp) {
      const [p, q] = room.axis;
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ux = (q[0] - p[0]) / len;
      const uy = (q[1] - p[1]) / len;
      targets.push(["its axis start", [p[0] + ux * 0.4, p[1] + uy * 0.4]]);
      targets.push(["its axis end", [q[0] - ux * 0.4, q[1] - uy * 0.4]]);
    }
    if (targets.length === 0) {
      bad(`Room ${room.id} has no doorway, link or axis to walk to.`);
      return;
    }
    const cells = targets.map(([name, p]) => [name, cellNear(p)] as const);
    let shut = false;
    for (const [name, c] of cells)
      if (c < 0) {
        shut = true;
        bad(
          `In room ${room.id}, ${name} has no clear space for the walker (furniture or walls in the way).`
        );
      }
    if (shut) return;
    const reached = new Uint8Array(nx * ny);
    const queue = [cells[0][1]];
    reached[cells[0][1]] = 1;
    while (queue.length) {
      const c = queue.pop()!;
      const i = Math.floor(c / ny);
      const j = c % ny;
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const a = i + di;
        const d = j + dj;
        if (a < 0 || d < 0 || a >= nx || d >= ny) continue;
        const k = a * ny + d;
        if (!free[k] || reached[k]) continue;
        reached[k] = 1;
        queue.push(k);
      }
    }
    for (const [name, c] of cells)
      if (reached[c] !== 1)
        bad(
          `In room ${room.id}, the walker cannot get from ${cells[0][0]} to ${name}: furniture blocks the way.`
        );
    // Every blocking piece can be walked up to (a reached spot within
    // 0.25 m of where the body touches it).
    for (const f of interior.furniture) {
      if (f.room !== room.id || !f.blocks) continue;
      const box = map.blockers.find(
        (k) =>
          k.kind === "box" &&
          k.area === room.id &&
          f.at[0] > k.min[0] &&
          f.at[0] < k.max[0] &&
          f.at[1] > k.min[1] &&
          f.at[1] < k.max[1]
      );
      if (!box || box.kind !== "box") {
        bad(
          `The blocking ${f.piece} at ${fmt(f.at)} in ${room.id} made no blocker.`
        );
        continue;
      }
      let touches = false;
      for (let k = 0; k < reached.length && !touches; k += 1) {
        if (!reached[k]) continue;
        const p = at(Math.floor(k / ny), k % ny);
        const dx = Math.max(box.min[0] - p[0], 0, p[0] - box.max[0]);
        const dy = Math.max(box.min[1] - p[1], 0, p[1] - box.max[1]);
        if (Math.hypot(dx, dy) < R + 0.25) touches = true;
      }
      if (!touches)
        bad(
          `The walker cannot walk up to the ${f.piece} at ${fmt(f.at)} in ${room.id}.`
        );
    }
  }

  // --- Entries ----------------------------------------------------------
  for (const e of interior.entries ?? []) {
    const r = byId.get(e.room);
    if (!r || r.noWalk) {
      bad(`Entry ${e.id} points at ${e.room}, which is not a walkable room.`);
      continue;
    }
    if (!pointInPolygon(e.at, r.outline))
      bad(`Entry ${e.id}: its spot ${fmt(e.at)} is outside ${e.room}.`);
    else {
      if (
        edges(r.outline).some(([a, b]) => segDist(e.at, a, b) <= WALK_RADIUS_M)
      )
        bad(`Entry ${e.id}: its spot is too close to a wall of ${e.room}.`);
      if (insideBlocker(map, e.room, e.at, WALK_RADIUS_M))
        bad(`Entry ${e.id}: its spot is blocked by furniture.`);
    }
  }

  return problems;
}
