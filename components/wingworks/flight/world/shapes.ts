// Low-poly shapes for the island's decorations, each merged into one
// vertex-coloured geometry so a whole kind draws in one call.
import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
  BoxGeometry,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hash } from "../../look/hash";

const m4 = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const v = new Vector3();
const sc = new Vector3();
const col = new Color();

export interface Place {
  at?: [number, number, number];
  turn?: [number, number, number];
  size?: [number, number, number];
}

/** A primitive, non-indexed, painted one colour and moved into place. */
export function piece(
  g: BufferGeometry,
  colour: string | Color,
  { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] }: Place = {}
): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  out.deleteAttribute("uv");
  q.setFromEuler(e.set(turn[0], turn[1], turn[2]));
  m4.compose(v.set(...at), q, sc.set(...size));
  out.applyMatrix4(m4);
  if (typeof colour === "string") col.set(colour);
  else col.copy(colour);
  const n = out.getAttribute("position").count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    c[i * 3] = col.r;
    c[i * 3 + 1] = col.g;
    c[i * 3 + 2] = col.b;
  }
  out.setAttribute("color", new Float32BufferAttribute(c, 3));
  return out;
}

/** Many pieces as one geometry (flat normals: the low-poly look). */
export function merged(pieces: BufferGeometry[]): BufferGeometry {
  const g = mergeGeometries(pieces, false);
  for (const p of pieces) p.dispose();
  if (!g) throw new Error("wingworks: pieces could not be merged");
  g.computeVertexNormals();
  return g;
}

/** Nudge each corner of a gem by a hash of where it is, so it's lumpy. */
export function lumpy(g: BufferGeometry, amount: number): BufferGeometry {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + (hash(x * 3.1 + y, z * 2.7 - y) - 0.5) * amount;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return g;
}

const TRUNK = "#7a5a40";

/** A round broadleaf tree, about 12 m tall. */
export function roundTree(): BufferGeometry {
  return merged([
    piece(new CylinderGeometry(0.45, 0.7, 5, 3, 1, true), TRUNK, {
      at: [0, 2.3, 0],
    }),
    piece(lumpy(new IcosahedronGeometry(4.3, 0), 0.25), "#79b553", {
      at: [0, 8, 0],
      size: [1, 1.08, 1],
    }),
  ]);
}

/** A pine: two stacked cones, about 16 m tall. */
export function pineTree(): BufferGeometry {
  return merged([
    piece(new CylinderGeometry(0.35, 0.55, 4, 3, 1, true), TRUNK, {
      at: [0, 2, 0],
    }),
    piece(new ConeGeometry(4, 8, 7, 1, true), "#4f8f4a", { at: [0, 7, 0] }),
    piece(new ConeGeometry(2.9, 7, 7, 1, true), "#5a9a50", {
      at: [0, 11.6, 0],
    }),
  ]);
}

/** A palm leaning a little, with a crown of drooping fronds. */
export function palmTree(): BufferGeometry {
  const parts: BufferGeometry[] = [
    piece(new CylinderGeometry(0.3, 0.5, 10, 4, 1, true), "#a7875f", {
      at: [0.7, 4.9, 0],
      turn: [0, 0, -0.14],
    }),
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    // A flat three-sided blade pointing out and down.
    parts.push(
      piece(new ConeGeometry(1.1, 6.5, 3, 1, true), "#6fae4a", {
        at: [1.4 + Math.cos(a) * 2.6, 9.3, Math.sin(a) * 2.6],
        turn: [0, -a, -1.9],
        size: [0.35, 1, 1],
      })
    );
  }
  return merged(parts);
}

/** A boulder, lumpy and chunky, about 3.5 m across at size 1. */
export function boulder(): BufferGeometry {
  return merged([
    piece(lumpy(new IcosahedronGeometry(1.8, 0), 0.45), "#ffffff", {
      size: [1.05, 1, 1],
    }),
  ]);
}

const roofs = ["#c8613f", "#b85b4a", "#5f7f9e", "#8a6252", "#d07a4a"];
const walls = ["#f3eee4", "#f6e7c8", "#e7eef2", "#f1ddd0", "#fbf8f2"];

/** A gable roof (a triangular prism) along x, `w` long, `d` deep. */
export function gable(w: number, d: number, rise: number) {
  const g = new CylinderGeometry(1, 1, 1, 3, 1);
  // Lay the prism on its side: its axis along x, one edge up.
  g.rotateZ(Math.PI / 2);
  g.rotateX(-Math.PI / 2);
  g.scale(w, rise / 1.5, d / Math.sqrt(3));
  g.translate(0, rise / 3, 0);
  return g;
}

export type Pieces = BufferGeometry[];

export function house(tint: number, out: Pieces, place: Matrix4) {
  const wall = walls[Math.floor(tint * walls.length) % walls.length];
  const roof = roofs[Math.floor(tint * 7.3) % roofs.length];
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  add(new BoxGeometry(9, 7, 7), wall, { at: [0, 1.5, 0] });
  add(gable(10.4, 8.4, 3.6), roof, { at: [0, 5, 0] });
  add(new BoxGeometry(1, 3, 1), "#9a8b80", { at: [2.6, 7.4, 1.4] });
  add(new BoxGeometry(1.6, 2.6, 0.2), "#6a5446", { at: [0, 1.3, 3.55] });
}

export function barn(out: Pieces, place: Matrix4) {
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  add(new BoxGeometry(16, 10, 11), "#b5473a", { at: [0, 3, 0] });
  add(gable(17.4, 12.6, 5), "#4e5358", { at: [0, 8, 0] });
  add(new BoxGeometry(5, 5.6, 0.3), "#f1ece2", { at: [0, 2.8, 5.55] });
  add(new BoxGeometry(4.2, 4.8, 0.35), "#8f3a30", { at: [0, 2.8, 5.6] });
}

export function silo(out: Pieces, place: Matrix4) {
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  add(new CylinderGeometry(3, 3, 16, 10, 1, true), "#d9dcd8", {
    at: [0, 6, 0],
  });
  add(
    new SphereGeometry(3.05, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2),
    "#9aa3a8",
    {
      at: [0, 14, 0],
    }
  );
}

export function shed(out: Pieces, place: Matrix4) {
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  add(new BoxGeometry(8, 5, 6), "#b39a78", { at: [0, 0.5, 0] });
  add(new BoxGeometry(9, 0.4, 7), "#6c7277", {
    at: [0, 3.4, 0],
    turn: [0.18, 0, 0],
  });
}

/** The lighthouse on the point, with its keeper's cottage. */
export function lighthouse(out: Pieces, place: Matrix4) {
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  const bands = 5;
  for (let k = 0; k < bands; k++) {
    const r0 = 3.4 - k * 0.32;
    add(
      new CylinderGeometry(r0 - 0.32, r0, 5.2, 12, 1, true),
      k % 2 ? "#d9463a" : "#fbfaf6",
      { at: [0, 2.6 + k * 5.2 - 1, 0] }
    );
  }
  const top = bands * 5.2 - 1;
  add(new CylinderGeometry(2.9, 2.9, 0.6, 12), "#2f343b", {
    at: [0, top + 0.3, 0],
  });
  add(new CylinderGeometry(1.6, 1.6, 2.6, 8, 1, true), "#ffe9a6", {
    at: [0, top + 1.9, 0],
  });
  add(new ConeGeometry(2.1, 2.2, 8), "#d9463a", { at: [0, top + 4.3, 0] });
  add(new BoxGeometry(8, 4.5, 6), "#fbfaf6", { at: [7.5, 1.2, 1] });
  add(gable(9, 7.4, 2.6), "#d9463a", { at: [7.5, 3.45, 1] });
}

/** The control tower by the runway. */
export function tower(out: Pieces, place: Matrix4) {
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  add(new BoxGeometry(9, 4.5, 7), "#e4e6e8", { at: [4, 1.25, 0] });
  add(new BoxGeometry(5, 13, 5), "#f4f5f6", { at: [0, 5.5, 0] });
  add(new CylinderGeometry(4, 3.2, 3, 8), "#2b4d6a", { at: [0, 13.5, 0] });
  add(new CylinderGeometry(4.5, 4.5, 0.6, 8), "#f4f5f6", {
    at: [0, 15.3, 0],
  });
  add(new BoxGeometry(5.4, 0.8, 5.4), "#2f7fd8", { at: [0, 11.6, 0] });
  add(new CylinderGeometry(0.08, 0.08, 3, 4), "#2b2f36", {
    at: [0, 17, 0],
  });
}

/** A tall windsock, orange and white, blowing gently downwind. */
export function windsock(out: Pieces, place: Matrix4) {
  const add = (g: BufferGeometry, c: string, p: Place) =>
    out.push(piece(g, c, p).applyMatrix4(place));
  add(new CylinderGeometry(0.12, 0.16, 9, 5), "#a9b1ba", { at: [0, 4.5, 0] });
  for (let k = 0; k < 4; k++) {
    const r = 0.9 - k * 0.16;
    add(
      new CylinderGeometry(r - 0.16, r, 1.3, 8, 1, true),
      k % 2 ? "#fbfaf6" : "#ff7a3d",
      {
        at: [0.8 + k * 1.3, 8.6 - k * 0.12, 0],
        turn: [0, 0, -Math.PI / 2 - 0.08],
      }
    );
  }
}
