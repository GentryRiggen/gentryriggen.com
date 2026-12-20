import {
  Q_ID,
  add,
  qFromAxisAngle,
  qFromTo,
  qMul,
  qRotate,
  scale,
  sub,
  v3,
  type Quat,
  type Vec3,
} from "../math";
import { PARTS } from "../parts/catalog";
import type { PartDef, PartId, Socket } from "../parts/types";

export interface PlacedPart {
  uid: string;
  part: PartId;
  parent: string | null;
  socket: string | null;
  pose: number;
  /** uid of the part this one mirrors across z = 0 (the left-side twin). */
  twin?: string;
}

/**
 * Plane-local transform. A rotation cannot mirror, so a left-side twin is
 * the right one reflected across z = 0 and carries `mirrored`: its own
 * geometry (sockets, surface vectors) is reflected (z -> -z) before `rot`.
 */
export interface ResolvedPart {
  placed: PlacedPart;
  def: PartDef;
  pos: Vec3;
  rot: Quat;
  mirrored?: boolean;
}

const flipZ = (v: Vec3): Vec3 => v3(v.x, v.y, -v.z);
/** Local geometry into the part's (possibly mirrored) frame, then plane. */
function localDir(p: Pick<ResolvedPart, "rot" | "mirrored">, v: Vec3): Vec3 {
  return qRotate(p.rot, p.mirrored ? flipZ(v) : v);
}
function localPoint(p: ResolvedPart, v: Vec3): Vec3 {
  return add(p.pos, localDir(p, v));
}

const flipQ = (q: Quat): Quat => ({ x: -q.x, y: -q.y, z: q.z, w: q.w });

function attachPlain(
  parent: ResolvedPart,
  socket: Socket,
  def: PartDef,
  pose: number
): { pos: Vec3; rot: Quat } {
  const at = localPoint(parent, socket.pos);
  const axis = scale(localDir(parent, socket.normal), -1);
  const align = qFromTo(def.mount!.normal, axis);
  const turn = qFromAxisAngle(axis, (pose * 2 * Math.PI) / def.poses);
  const rot = qMul(turn, align);
  return { pos: sub(at, qRotate(rot, def.mount!.pos)), rot };
}

/**
 * Where a part sits on a parent socket. A bare rotation cannot take a part
 * from a right socket to a left one without turning it round (the half turn
 * leaves a wing's leading edge facing aft), so a part on a left (-z) socket
 * is the reflected image of the same part on its right-hand partner, and
 * comes back with `mirrored` set, exactly like a twin.
 */
export function attachTransform(
  parent: ResolvedPart,
  socketId: string,
  def: PartDef,
  pose: number
): { pos: Vec3; rot: Quat; mirrored?: boolean } {
  const socket = parent.def.sockets.find((s) => s.id === socketId);
  if (!socket || !def.mount) throw new Error(`no socket ${socketId}`);
  const partner = socket.mirror
    ? parent.def.sockets.find((s) => s.id === socket.mirror)
    : undefined;
  if (!partner || socket.pos.z >= 0) {
    return attachPlain(parent, socket, def, pose);
  }
  // The right-hand attach in the parent's own (unreflected) frame...
  const virtual: ResolvedPart = {
    placed: parent.placed,
    def: parent.def,
    pos: v3(0, 0, 0),
    rot: Q_ID,
  };
  const right = attachPlain(virtual, partner, def, pose);
  // ...reflected across the parent's z = 0, then carried to plane space.
  const f = parent.mirrored === true;
  return {
    pos: add(parent.pos, qRotate(parent.rot, f ? right.pos : flipZ(right.pos))),
    rot: qMul(parent.rot, f ? right.rot : flipQ(right.rot)),
    mirrored: !f,
  };
}

function reflect(r: ResolvedPart, placed: PlacedPart): ResolvedPart {
  return {
    placed,
    def: r.def,
    pos: flipZ(r.pos),
    rot: flipQ(r.rot),
    mirrored: !r.mirrored,
  };
}

/** Parents (and twin originals) come before the parts that need them. */
export function layout(parts: readonly PlacedPart[]): ResolvedPart[] {
  const out: ResolvedPart[] = [];
  const done = new Map<string, ResolvedPart>();
  let pending = parts.filter((p, i) => parts.findIndex((q) => q.uid === p.uid) === i);
  // Twins may link each other; only the later one is the reflected image.
  const order = new Map(pending.map((p, i) => [p.uid, i] as const));
  let progress = true;
  while (progress && pending.length > 0) {
    progress = false;
    const next: PlacedPart[] = [];
    for (const placed of pending) {
      const def = PARTS[placed.part];
      let resolved: ResolvedPart | null = null;
      if (placed.parent === null) {
        resolved = { placed, def, pos: v3(0, 0, 0), rot: Q_ID };
      } else {
        const parent = done.get(placed.parent);
        const ready =
          parent &&
          placed.socket !== null &&
          parent.def.sockets.some((s) => s.id === placed.socket) &&
          def.mount;
        if (!parent || !ready) {
          next.push(placed);
          continue;
        }
        const twinAt = placed.twin === undefined ? undefined : order.get(placed.twin);
        if (
          placed.twin !== undefined &&
          twinAt !== undefined &&
          twinAt < order.get(placed.uid)!
        ) {
          const orig = done.get(placed.twin!);
          if (!orig) {
            next.push(placed);
            continue;
          }
          resolved = reflect(orig, placed);
        } else {
          const t = attachTransform(parent, placed.socket!, def, placed.pose);
          resolved = { placed, def, pos: t.pos, rot: t.rot, mirrored: t.mirrored };
        }
      }
      done.set(placed.uid, resolved);
      out.push(resolved);
      progress = true;
    }
    pending = next;
  }
  return out;
}

export function freeSockets(
  resolved: ResolvedPart[]
): { owner: string; socket: Socket; pos: Vec3; normal: Vec3 }[] {
  const used = new Set<string>();
  for (const r of resolved) {
    if (r.placed.parent !== null && r.placed.socket !== null) {
      used.add(`${r.placed.parent}/${r.placed.socket}`);
    }
  }
  const free: { owner: string; socket: Socket; pos: Vec3; normal: Vec3 }[] = [];
  for (const r of resolved) {
    for (const socket of r.def.sockets) {
      if (used.has(`${r.placed.uid}/${socket.id}`)) continue;
      if (r.placed.parent !== null && r.def.mount?.id === socket.id) continue;
      free.push({
        owner: r.placed.uid,
        socket,
        pos: localPoint(r, socket.pos),
        normal: localDir(r, socket.normal),
      });
    }
  }
  return free;
}

/** The part's lift surface in plane-local space (mirror-aware). */
export function surfaceOf(r: ResolvedPart): { normal: Vec3; chord: Vec3 } | null {
  const s = r.def.surface;
  if (!s) return null;
  return { normal: localDir(r, s.normal), chord: localDir(r, s.chord) };
}

/** The engine's thrust direction in plane-local space (mirror-aware). */
export function engineDirOf(r: ResolvedPart): Vec3 | null {
  const e = r.def.engine;
  return e ? localDir(r, e.dir) : null;
}

/** Oriented box for overlap and collision tests, plane-local. */
export function partBox(r: ResolvedPart): { centre: Vec3; rot: Quat; half: Vec3 } {
  return { centre: r.pos, rot: r.rot, half: scale(r.def.size, 0.5) };
}
