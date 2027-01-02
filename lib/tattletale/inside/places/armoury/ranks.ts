import type { KindId, Pose } from "../../types";
import { ARMOURY } from "./room";

/**
 * The rows that everything stands in: where each begins, how far from one to
 * the next, and where Sir Clank walks to check it. All of it is read off the
 * room, so a row that moves there moves here.
 */
export interface Rank {
  id: string;
  kind: KindId;
  on: string;
  y: number;
  /** Which way all of them face. */
  turn: number;
  /** Along the row and out of it, as x and z. */
  along: readonly [number, number];
  out: readonly [number, number];
  /** How far along the first one is, from one to the next, and how many
   * there is room for. */
  from: number;
  pitch: number;
  slots: number;
  /** How far out of the wall they all stand. */
  line: number;
}

type At = { x: number; z: number };
const dot = ([x, z]: readonly [number, number], at: At) => x * at.x + z * at.z;
export const alongOf = (r: Rank, at: At): number => dot(r.along, at);
export const outOf = (r: Rank, at: At): number => dot(r.out, at);
/** So far along, and so far off the line. */
export const spotOf = (r: Rank, along: number, off = 0): At => ({
  x: r.along[0] * along + r.out[0] * (r.line + off),
  z: r.along[1] * along + r.out[1] * (r.line + off),
});

const middle = (all: readonly number[]): number =>
  [...all].sort((a, b) => a - b)[all.length >> 1];

function rankOf(all: readonly { kind: KindId; pose: Pose }[], n: number): Rank {
  const [{ kind, pose }] = all;
  const { turn, on, y } = pose;
  const along = [Math.cos(turn), -Math.sin(turn)] as const;
  const out = [Math.sin(turn), Math.cos(turn)] as const;
  const at = all.map((t) => dot(along, t.pose)).sort((a, b) => a - b);
  const pitch = Math.min(...at.slice(1).map((v, i) => v - at[i]));
  const last = at[at.length - 1];
  return {
    id: `${kind}-${n}`,
    kind,
    on,
    y,
    turn,
    along,
    out,
    from: at[0],
    pitch: (last - at[0]) / Math.round((last - at[0]) / pitch),
    slots: Math.round((last - at[0]) / pitch) + 1,
    line: middle(all.map((t) => dot(out, t.pose))),
  };
}

function ranksOf(): Rank[] {
  const rows = new Map<string, { kind: KindId; pose: Pose }[]>();
  for (const t of ARMOURY.things) {
    const { turn, x, z, on } = t.pose;
    const off = Math.sin(turn) * x + Math.cos(turn) * z;
    const name = `${t.kind} ${on} ${off.toFixed(1)}`;
    rows.set(name, [...(rows.get(name) ?? []), t]);
  }
  const count: Record<string, number> = {};
  return [...rows.values()].map((all) => {
    const { kind } = all[0];
    count[kind] = (count[kind] ?? 0) + 1;
    return rankOf(all, count[kind]);
  });
}
export const RANKS: readonly Rank[] = ranksOf();

/** As far from the line, or past the end, as it is still that row. */
const NEAR = 0.3;
/** The row it stands in, whatever it is. */
export function rowAt(pose: Pose): Rank | null {
  let best: Rank | null = null;
  let least = NEAR;
  for (const r of RANKS) {
    if (Math.abs(r.y - pose.y) > 0.02) continue;
    const a = alongOf(r, pose) - r.from;
    const wide = (r.slots - 1) * r.pitch;
    if (a < -r.pitch * 1.4 || a > wide + r.pitch * 1.4) continue;
    const off = Math.abs(outOf(r, pose) - r.line);
    if (off < least) {
      least = off;
      best = r;
    }
  }
  return best;
}
