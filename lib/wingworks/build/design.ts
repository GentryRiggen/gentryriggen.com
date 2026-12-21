import { add, dot, qRotate, scale, sub, v3, type Vec3 } from "../math";
import { PARTS } from "../parts/catalog";
import type { CockpitId, PartId } from "../parts/types";
import {
  ALONG_X,
  freeSockets,
  layout,
  partBox,
  type PlacedPart,
  type ResolvedPart,
} from "./layout";

export interface PlaneDesign {
  id: string;
  name: string;
  parts: PlacedPart[];
  updatedAt: number;
}

export type PlaceResult =
  | { ok: true; design: PlaneDesign; placed: string[] }
  | {
      ok: false;
      /** faces-wrong: a wing or a tail surface on a nose, tail or back. */
      reason: "occupied" | "overlap" | "no-socket" | "faces-wrong";
    };

export const ROOT_UID = "root";

/** Boxes may touch: shrink each half-extent by this much (2 cm). */
const TOUCH = 0.02;

export function newDesign(id: string, name: string, now: number): PlaneDesign {
  return {
    id,
    name,
    updatedAt: now,
    parts: [
      { uid: ROOT_UID, part: "cockpit", parent: null, socket: null, pose: 0 },
    ],
  };
}

type Box = ReturnType<typeof partBox>;

function axesOf(b: Box): Vec3[] {
  return [
    qRotate(b.rot, v3(1, 0, 0)),
    qRotate(b.rot, v3(0, 1, 0)),
    qRotate(b.rot, v3(0, 0, 1)),
  ];
}

function shrunk(b: Box): Box {
  const h = (n: number) => Math.max(n - TOUCH, 0.001);
  return { ...b, half: v3(h(b.half.x), h(b.half.y), h(b.half.z)) };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return v3(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x
  );
}

function radius(half: Vec3, axes: Vec3[], dir: Vec3): number {
  return (
    half.x * Math.abs(dot(axes[0], dir)) +
    half.y * Math.abs(dot(axes[1], dir)) +
    half.z * Math.abs(dot(axes[2], dir))
  );
}

/** Separating-axis test for two oriented boxes. */
function boxesOverlap(a: Box, b: Box): boolean {
  const ax = axesOf(a);
  const bx = axesOf(b);
  const d = sub(b.centre, a.centre);
  const candidates: Vec3[] = [...ax, ...bx];
  for (const p of ax) for (const q of bx) candidates.push(cross(p, q));
  for (const axis of candidates) {
    const l2 = dot(axis, axis);
    if (l2 < 1e-9) continue; // parallel edges: face axes already cover it
    const n = scale(axis, 1 / Math.sqrt(l2));
    if (
      Math.abs(dot(d, n)) >
      radius(a.half, ax, n) + radius(b.half, bx, n)
    ) {
      return false;
    }
  }
  return true;
}

/** Pairs of part uids whose boxes cross; a part and its parent never count. */
export function overlaps(resolved: ResolvedPart[]): [string, string][] {
  const boxes = resolved.map((r) => shrunk(partBox(r)));
  const out: [string, string][] = [];
  for (let i = 0; i < resolved.length; i++) {
    for (let j = i + 1; j < resolved.length; j++) {
      const a = resolved[i].placed;
      const b = resolved[j].placed;
      if (a.parent === b.uid || b.parent === a.uid) continue;
      if (boxesOverlap(boxes[i], boxes[j])) out.push([a.uid, b.uid]);
    }
  }
  return out;
}

function socketFree(
  d: PlaneDesign,
  owner: string,
  socket: string
): "free" | "occupied" | "no-socket" {
  const o = d.parts.find((p) => p.uid === owner);
  if (!o) return "no-socket";
  const def = PARTS[o.part];
  const s = def.sockets.find((x) => x.id === socket);
  if (!s) return "no-socket";
  // A fuselage's own mount shares an id with a socket and is never offered.
  if (o.parent !== null && def.mount?.id === socket) return "no-socket";
  if (d.parts.some((p) => p.parent === owner && p.socket === socket)) {
    return "occupied";
  }
  return "free";
}

/**
 * A wing or tail surface on a socket that faces along the plane would lie
 * lengthways. (A body piece with a lifting top, the wedge, is meant to go
 * there.) Saved planes that already have one still lay out as before.
 */
function facesAlongPlane(d: PlaneDesign, owner: string, socket: string): boolean {
  const free = freeSockets(layout(d.parts)).find(
    (f) => f.owner === owner && f.socket.id === socket
  );
  return free !== undefined && Math.abs(free.normal.x) >= ALONG_X;
}

export function placePart(
  d: PlaneDesign,
  part: PartId,
  owner: string,
  socket: string,
  opts: { mirror: boolean; uid: () => string; now: number }
): PlaceResult {
  if (!PARTS[part].mount) return { ok: false, reason: "no-socket" };
  const state = socketFree(d, owner, socket);
  if (state !== "free") return { ok: false, reason: state };
  const def = PARTS[part];
  const flat = def.surface && (def.group === "wings" || def.group === "tail");
  if (flat && facesAlongPlane(d, owner, socket)) {
    return { ok: false, reason: "faces-wrong" };
  }

  const ownerPart = d.parts.find((p) => p.uid === owner)!;
  let twinAt: { owner: string; socket: string } | null = null;
  if (opts.mirror) {
    const partner = PARTS[ownerPart.part].sockets.find(
      (s) => s.id === socket
    )?.mirror;
    if (partner) twinAt = { owner, socket: partner };
    else if (ownerPart.twin) twinAt = { owner: ownerPart.twin, socket };
  }
  if (twinAt) {
    const t = socketFree(d, twinAt.owner, twinAt.socket);
    if (t !== "free") return { ok: false, reason: "occupied" };
  }

  const first: PlacedPart = {
    uid: opts.uid(),
    part,
    parent: owner,
    socket,
    pose: 0,
  };
  const added = [first];
  if (twinAt) {
    const second: PlacedPart = {
      uid: opts.uid(),
      part,
      parent: twinAt.owner,
      socket: twinAt.socket,
      pose: 0,
      twin: first.uid,
    };
    first.twin = second.uid;
    added.push(second);
  }

  const parts = [...d.parts, ...added];
  const resolved = layout(parts);
  if (resolved.length !== parts.length) return { ok: false, reason: "no-socket" };
  const mine = new Set(added.map((p) => p.uid));
  if (overlaps(resolved).some(([a, b]) => mine.has(a) || mine.has(b))) {
    return { ok: false, reason: "overlap" };
  }
  return {
    ok: true,
    design: { ...d, parts, updatedAt: opts.now },
    placed: added.map((p) => p.uid),
  };
}

export function removePart(
  d: PlaneDesign,
  uid: string,
  now: number
): PlaneDesign {
  const target = d.parts.find((p) => p.uid === uid);
  if (!target || target.parent === null) return d;
  const gone = new Set<string>([uid]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of d.parts) {
      if (gone.has(p.uid)) continue;
      const linked =
        (p.parent !== null && gone.has(p.parent)) ||
        (p.twin !== undefined && gone.has(p.twin));
      if (linked) {
        gone.add(p.uid);
        grew = true;
      }
    }
    for (const p of d.parts) {
      if (gone.has(p.uid) && p.twin !== undefined && !gone.has(p.twin)) {
        gone.add(p.twin);
        grew = true;
      }
    }
  }
  gone.delete(ROOT_UID);
  return {
    ...d,
    parts: d.parts.filter((p) => !gone.has(p.uid)),
    updatedAt: now,
  };
}

/**
 * Turn a part one pose. Layout draws a twin as the reflection of its
 * original, so both carry the same pose number and stay in step.
 */
export function rotatePart(
  d: PlaneDesign,
  uid: string,
  now: number
): PlaneDesign {
  const p = d.parts.find((x) => x.uid === uid);
  if (!p) return d;
  const poses = PARTS[p.part].poses;
  if (poses <= 1) return d;
  const pose = (p.pose + 1) % poses;
  return {
    ...d,
    parts: d.parts.map((x) =>
      x.uid === uid || x.uid === p.twin ? { ...x, pose } : x
    ),
    updatedAt: now,
  };
}

/** Sockets where this part could go right now (one part, no mirror). */
export function snapTargets(
  d: PlaneDesign,
  part: PartId
): { owner: string; socket: string; pos: Vec3 }[] {
  if (!PARTS[part].mount) return [];
  const out: { owner: string; socket: string; pos: Vec3 }[] = [];
  for (const f of freeSockets(layout(d.parts))) {
    const r = placePart(d, part, f.owner, f.socket.id, {
      mirror: false,
      uid: () => "probe",
      now: d.updatedAt,
    });
    if (r.ok) out.push({ owner: f.owner, socket: f.socket.id, pos: add(f.pos, v3(0, 0, 0)) });
  }
  return out;
}

/** The design with its root cockpit changed, whether or not it fits. */
export function withCockpit(
  d: PlaneDesign,
  to: CockpitId,
  now: number
): PlaneDesign {
  return {
    ...d,
    parts: d.parts.map((p) => (p.uid === ROOT_UID ? { ...p, part: to } : p)),
    updatedAt: now,
  };
}

/**
 * Swaps the plane's cockpit for the other one. Every part stays on the
 * socket it was on (the cockpits share socket ids), so the plane grows or
 * shrinks around its parts; refused when that would push two parts through
 * each other (a pair that already crossed before is not the swap's fault).
 */
export function swapCockpit(
  d: PlaneDesign,
  to: CockpitId,
  now: number
): PlaceResult {
  const root = d.parts.find((p) => p.uid === ROOT_UID);
  if (!root) return { ok: false, reason: "no-socket" };
  if (root.part === to) return { ok: true, design: d, placed: [] };
  const next = withCockpit(d, to, now);
  const resolved = layout(next.parts);
  if (resolved.length !== next.parts.length) {
    return { ok: false, reason: "no-socket" };
  }
  const key = ([a, b]: [string, string]) => (a < b ? `${a}/${b}` : `${b}/${a}`);
  const before = new Set(overlaps(layout(d.parts)).map(key));
  if (overlaps(resolved).some((pair) => !before.has(key(pair)))) {
    return { ok: false, reason: "overlap" };
  }
  return { ok: true, design: next, placed: [] };
}
