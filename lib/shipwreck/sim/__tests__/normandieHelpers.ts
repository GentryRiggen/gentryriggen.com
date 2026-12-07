import { normandie } from "../../ships";
import { upInShip } from "../hydrostatics";
import type { SimTrack } from "../track";

/** Shown seconds from 2:30 PM (her clock start) to h:m (h past noon; 24+ the next morning). */
export const at = (h: number, m = 0) => (h - 14.5) * 3600 + m * 60;

/** The first frame time her list is at least `deg` to port, or null. */
export function firstPortList(tr: SimTrack, deg: number): number | null {
  const f = tr.frames.find((fr) => fr.listDeg <= -deg);
  return f ? f.t : null;
}

/** Her list (deg, + to starboard) at shown t: the last frame at or before t. */
export function listAt(tr: SimTrack, t: number): number {
  let out = tr.frames[0].listDeg;
  for (const f of tr.frames) {
    if (f.t > t) break;
    out = f.listDeg;
  }
  return out;
}

/** Water poured aboard by the hoses up to shown t (t, Hudson water). */
export function hoseTonnes(tr: SimTrack, t: number): number {
  let m3 = 0;
  for (let i = 0; i + 1 < tr.frames.length; i += 1) {
    const a = tr.frames[i];
    if (a.t >= t) break;
    const dt = Math.min(tr.frames[i + 1].t, t) - a.t;
    for (const q of a.hoseM3s ?? []) m3 += q * dt;
  }
  return (m3 * (normandie.waterDensity ?? 1025)) / 1000;
}

/** The largest list either way over the run (deg). */
export const maxList = (tr: SimTrack) =>
  Math.max(...tr.frames.map((f) => Math.abs(f.listDeg)));

/** Earth z (m) of her starboard deck edge at midships in the last frame. */
export function starboardEdgeZ(tr: SimTrack): number {
  const b = tr.frames[tr.frames.length - 1].bodies[0];
  const [nx, ny, nz] = upInShip(b.pitch, b.roll);
  return b.z + nx * 0 + ny * (-normandie.beam / 2) + nz * normandie.depth;
}
