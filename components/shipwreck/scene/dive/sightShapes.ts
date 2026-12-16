import type { BufferGeometry } from "three";
import type { PlacedSight, SightLook } from "@/lib/shipwreck/dive";
import {
  MeshLists,
  beam,
  box,
  frame,
  pushBuoy,
  shade,
  wheel,
  type Local,
  type P3,
  type RGB,
} from "../quarryMesh";

/**
 * The lake floor's other sights (`lib/shipwreck/dive/sights.ts`) as plain
 * shapes: a bus, a little car, a helicopter, and the buoy with its line.
 * No badges, names or logos on any of them; their colours are ours. One
 * merged geometry per dive, on the quarry's own surface
 * (`quarryMaterial.ts`), so a dive adds one draw and no program.
 */

// Colours (linear), gone chalky under water.
const BUS: RGB = [0.62, 0.36, 0.05];
const BUS_ROOF: RGB = [0.55, 0.5, 0.36];
const CAR: RGB = [0.42, 0.07, 0.05];
const COPTER: RGB = [0.6, 0.6, 0.56];
const COPTER_BAND: RGB = [0.3, 0.05, 0.03];
const GLASS: RGB = [0.015, 0.03, 0.03];
const METAL: RGB = [0.16, 0.18, 0.17];
const LAMP: RGB = [0.5, 0.48, 0.38];
const ROPE: RGB = [0.5, 0.5, 0.42];
/** The lake's green fuzz on whatever faces up. */
const ALGAE: RGB = [0.1, 0.16, 0.06];

/** A window: a dark pane just proud of a side (`s`: ±half the width). */
function pane(
  l: MeshLists,
  P: Local,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  s: number
): void {
  const out = Math.sign(s) * 0.02;
  box(l, P, a0, a1, y0, y1, Math.min(s, s + out), Math.max(s, s + out), GLASS);
}

function pushBus(l: MeshLists, P: Local): void {
  const W = 1.22;
  // Its floor, body and rounded roof; it has sunk to its axles.
  box(l, P, -4.7, 4.7, 0.18, 0.5, -W, W, METAL);
  box(l, P, -4.75, 4.75, 0.5, 2.5, -W, W, BUS);
  box(l, P, -4.75, 4.75, 2.5, 2.85, -W, W, BUS_ROOF, 0, 0.22);
  // A dark stripe under the windows.
  for (const s of [-1, 1]) {
    box(l, P, -4.6, 4.6, 1.16, 1.26, s * W - 0.015, s * W + 0.015, METAL);
    for (let i = 0; i < 7; i += 1) {
      const a = -4.45 + i * 1.12;
      pane(l, P, a, a + 0.94, 1.45, 2.25, s * W);
    }
    for (const a of [-3.1, 2.9])
      wheel(
        l,
        (x, y, z) => P(x, y - 0.16, z),
        a,
        s * W - s * 0.3,
        s * W + s * 0.05,
        0.5
      );
  }
  // The door, standing open, dark inside.
  box(l, P, 3.62, 4.5, 0.5, 2.25, -W - 0.02, -W, GLASS);
  // Front and back windows, lamps and bumpers.
  box(l, P, 4.75, 4.77, 1.35, 2.35, -1.05, 1.05, GLASS);
  box(l, P, -4.77, -4.75, 1.5, 2.3, -0.8, 0.8, GLASS);
  for (const s of [-0.85, 0.85])
    box(l, P, 4.75, 4.82, 0.78, 1.0, s - 0.13, s + 0.13, LAMP);
  box(l, P, 4.75, 4.95, 0.42, 0.62, -W, W, METAL);
  box(l, P, -4.95, -4.75, 0.42, 0.62, -W, W, METAL);
}

function pushCar(l: MeshLists, P: Local): void {
  const W = 0.82;
  // A boxy little saloon: bonnet, cabin, boot.
  box(l, P, -2.1, 2.1, 0.28, 0.82, -W, W, CAR);
  box(l, P, -2.06, 2.0, 0.82, 0.9, -W + 0.03, W - 0.03, CAR);
  box(l, P, -1.35, 0.85, 0.9, 1.4, -W + 0.06, W - 0.06, GLASS, 0, 0.26);
  box(l, P, -1.02, 0.48, 1.38, 1.44, -W + 0.2, W - 0.2, CAR);
  // The posts between its windows.
  for (const s of [-1, 1]) {
    for (const [a0, a1] of [
      [-1.32, -1.04],
      [-0.22, -0.16],
      [0.8, 0.5],
    ] as const)
      beam(
        l,
        P(a0, 0.9, s * (W - 0.07)),
        P(a1, 1.39, s * (W - 0.2)),
        0.04,
        CAR
      );
    for (const a of [-1.3, 1.3])
      wheel(
        l,
        (x, y, z) => P(x, y - 0.06, z),
        a,
        s * W - s * 0.2,
        s * W + s * 0.03,
        0.3
      );
    box(l, P, 2.1, 2.13, 0.56, 0.72, s * 0.6 - 0.14, s * 0.6 + 0.14, LAMP);
  }
  box(l, P, 2.1, 2.2, 0.3, 0.46, -W, W, METAL);
  box(l, P, -2.2, -2.1, 0.3, 0.46, -W, W, METAL);
}

/** A smooth egg: the helicopter's cabin. */
function egg(
  l: MeshLists,
  P: Local,
  mid: P3,
  size: P3,
  c: RGB,
  glassAhead: boolean
): void {
  const N = 14;
  const R = 9;
  const at = (i: number, j: number): P3 => {
    const lat = -Math.PI / 2 + (j / R) * Math.PI;
    const lon = (i / N) * Math.PI * 2;
    return P(
      mid[0] + Math.cos(lat) * Math.cos(lon) * size[0],
      mid[1] + Math.sin(lat) * size[1],
      mid[2] + Math.cos(lat) * Math.sin(lon) * size[2]
    );
  };
  const m = P(mid[0], mid[1], mid[2]);
  for (let j = 0; j < R; j += 1)
    for (let i = 0; i < N; i += 1) {
      const lon = ((i + 0.5) / N) * Math.PI * 2;
      const ahead = Math.cos(lon) > 0.25;
      const col = glassAhead && ahead && j >= 3 && j <= 7 ? GLASS : c;
      const dark = shade(col, 0.55);
      l.round(at(i, j), at(i + 1, j), at(i, j + 1), m, col, dark, 0);
      l.round(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), m, col, dark, 0);
    }
}

function pushCopter(l: MeshLists, at: Local): void {
  // It stands on its skids, clear of the lumpy floor.
  const P: Local = (a, y, s) => at(a, y + 0.72, s);
  // The cabin with its round glass nose, the thin tail and its fin.
  egg(l, P, [1.3, 1.25, 0], [1.75, 0.95, 0.85], COPTER, true);
  box(l, P, -0.5, 1.2, 1.9, 2.25, -0.38, 0.38, METAL, 0, 0.35);
  box(l, P, -5.2, -0.1, 1.32, 1.58, -0.14, 0.14, COPTER);
  box(l, P, -5.5, -4.9, 1.2, 2.35, -0.05, 0.05, COPTER_BAND, 0, 0.35);
  box(l, P, -4.8, -4.3, 1.42, 1.48, -0.7, 0.7, COPTER_BAND);
  // The little tail rotor.
  beam(l, P(-5.3, 0.95, 0.16), P(-5.3, 2.05, 0.16), 0.04, METAL);
  // The mast and two long blades, drooping now nobody spins them.
  beam(l, P(0.5, 2.1, 0), P(0.5, 2.55, 0), 0.07, METAL);
  for (const [a, y, s] of [
    [4.0, 2.2, 1.5],
    [-3.0, 2.2, -1.5],
  ] as const) {
    const mid: P3 = [0.5 + (a - 0.5) * 0.55, 2.5, s * 0.55];
    beam(l, P(0.5, 2.55, 0), P(...mid), 0.06, METAL);
    beam(l, P(...mid), P(a, y, s), 0.055, METAL);
  }
  // Its skids.
  for (const s of [-1, 1]) {
    beam(l, P(-0.6, -0.22, s * 0.95), P(2.7, -0.22, s * 0.95), 0.06, METAL);
    for (const a of [0.1, 1.9])
      beam(l, P(a, -0.2, s * 0.95), P(a, 0.6, s * 0.5), 0.05, METAL);
  }
}

const PUSH: Record<
  Exclude<SightLook, "buoy">,
  (l: MeshLists, P: Local) => void
> = { bus: pushBus, car: pushCar, helicopter: pushCopter };

/** Green fuzz over the tops, in patches (fixed by where they are). */
function grow(l: MeshLists, from: number): void {
  for (let v = from; v < l.pos.length; v += 3) {
    const up = Math.max(0, l.nor[v + 1]);
    const at =
      Math.sin(l.pos[v] * 2.7 + l.pos[v + 2] * 1.9) *
      Math.sin(l.pos[v + 2] * 3.1 - l.pos[v] * 1.3);
    const k = up * (0.45 + 0.3 * at) + 0.1;
    const c = [ALGAE[0], ALGAE[1], ALGAE[2]];
    for (let i = 0; i < 3; i += 1)
      l.col[v + i] += (c[i] - l.col[v + i]) * Math.min(0.8, Math.max(0, k));
  }
}

/**
 * This dive's sights in one geometry, about `origin` (three.js world: the
 * wreck's middle), or null when there are none.
 */
export function buildSights(
  placed: readonly PlacedSight[],
  origin: P3
): BufferGeometry | null {
  if (placed.length === 0) return null;
  const l = new MeshLists();
  for (const { sight, pos, yaw, tiedTo } of placed) {
    // Earth (x, y port, z up) to three.js (x, y up, z starboard).
    const x = pos[0] - origin[0];
    const y = pos[2] - origin[1];
    const z = -pos[1] - origin[2];
    if (sight.look === "buoy") {
      const r = sight.wide / 2;
      const first = l.pos.length;
      // Its number low down, for whoever looks up at it, and square to the
      // sub's stop.
      pushBuoy(l, { digit: 9, x, z, r }, -0.4, Math.PI / 2 - yaw);
      for (let v = first + 1; v < l.pos.length; v += 3) l.pos[v] += y;
      if (tiedTo)
        beam(
          l,
          [x, y - r * 0.4, z],
          [
            tiedTo[0] - origin[0],
            tiedTo[2] - origin[1],
            -tiedTo[1] - origin[2],
          ],
          0.03,
          ROPE
        );
      continue;
    }
    const first = l.pos.length;
    PUSH[sight.look](l, frame(x, y, z, -yaw));
    grow(l, first);
  }
  return l.geometry();
}
