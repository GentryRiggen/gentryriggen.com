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

export function attachTransform(
  parent: ResolvedPart,
  socketId: string,
  def: PartDef,
  pose: number
): { pos: Vec3; rot: Quat } {
  const socket = parent.def.sockets.find((s) => s.id === socketId);
  if (!socket || !def.mount) throw new Error(`no socket ${socketId}`);
  const at = localPoint(parent, socket.pos);
  const out = localDir(parent, socket.normal);
  const axis = scale(out, -1);
  const align = qFromTo(def.mount.normal, axis);
  const turn = qFromAxisAngle(axis, (pose * 2 * Math.PI) / def.poses);
  const rot = qMul(turn, align);
  return { pos: sub(at, qRotate(rot, def.mount.pos)), rot };
}

function reflect(r: ResolvedPart, placed: PlacedPart): ResolvedPart {
  return {
    placed,
    def: r.def,
    pos: flipZ(r.pos),
    rot: { x: -r.rot.x, y: -r.rot.y, z: r.rot.z, w: r.rot.w },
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
          resolved = { placed, def, pos: t.pos, rot: t.rot };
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

/** Oriented box for overlap and collision tests, plane-local. */
export function partBox(r: ResolvedPart): { centre: Vec3; rot: Quat; half: Vec3 } {
  return { centre: r.pos, rot: r.rot, half: scale(r.def.size, 0.5) };
}
