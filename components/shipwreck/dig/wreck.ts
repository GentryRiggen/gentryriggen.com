import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  TorusGeometry,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { arabiaGuardHB } from "@/components/shipwreck/model/arabiaRecipe";
import {
  arabiaHB,
  arabiaSheerZ,
  ARABIA_STEM_X,
  ARABIA_STERN_X,
  ARABIA_WHEEL,
} from "@/lib/shipwreck/ships/arabia";
import { hash } from "../scene/arabia/noise";
import { cargoAfloat, snagTree } from "../scene/arabia/riverMesh";

/**
 * The Arabia as the diggers found her: the river took her cabins, chimneys
 * and pilothouse; her hull, main deck, boilers, engine shaft, a paddle
 * wheel and the tree in her bow were still there, dark with mud. Drawn on
 * her own lines (`ships/arabia.ts`). Three.js axes: x forward, y up from
 * her keel, z to starboard.
 */
const TIMBER = [0x5a4229, 0x4b3621, 0x66492c, 0x3f2d1b] as const;
const DECKING = [0x7d6342, 0x6c5335, 0x8a6e4a, 0x5d472d] as const;
const IRON = 0x3b2a22;

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);

/** Her sides, plank by plank from her keel to her deck. */
function shell(): BufferGeometry {
  const g = new BufferGeometry();
  const pos: number[] = [];
  const N = 52;
  const L = 9;
  const at = (i: number, k: number, s: number) => {
    const x = ARABIA_STERN_X + ((ARABIA_STEM_X - ARABIA_STERN_X) * i) / N;
    const top = arabiaSheerZ(x);
    const y = (top * k) / L;
    return [x, y, s * arabiaHB(x, Math.max(0.02, y))];
  };
  for (const s of [-1, 1])
    for (let i = 0; i < N; i += 1)
      for (let k = 0; k < L; k += 1) {
        const [a, b, c, d] = [
          at(i, k, s),
          at(i + 1, k, s),
          at(i + 1, k + 1, s),
          at(i, k + 1, s),
        ];
        if (s > 0) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
        else pos.push(...a, ...c, ...b, ...a, ...d, ...c);
      }
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

/** Open hatches in her deck: [from x, to x, half width]. */
export const HATCHES = [
  [13.6, 17.8, 2.1],
  [-0.6, 3.2, 1.9],
  [-20.5, -15.6, 2.1],
] as const;

export function wreckGeometry(): BufferGeometry {
  const p = new Painter();
  // Her hull: its planks in strips, each its own dark brown.
  {
    const g = shell();
    p.add(g, TIMBER[0]);
    for (let k = 1; k < 5; k += 1)
      for (const s of [-1, 1])
        for (let i = 0; i < 13; i += 1) {
          const x0 = -24 + i * 3.75;
          const mid = x0 + 1.8;
          const y = 0.42 * k;
          const w = arabiaHB(mid, y);
          const w1 = arabiaHB(x0, y);
          const w2 = arabiaHB(x0 + 3.6, y);
          if (w < 1.5) continue;
          p.add(
            box(3.68, 0.36, 0.09),
            TIMBER[Math.floor(hash(i, k * 7 + s) * 4)],
            [mid, y, s * (w + 0.02)],
            [1, 1, 1],
            [0, -s * Math.atan2(w2 - w1, 3.6), 0]
          );
        }
  }
  // Her deck: planks fore and aft, out on the guards; some gone.
  const isOpen = (x: number, z: number) =>
    HATCHES.some(([a, b, w]) => x > a && x < b && Math.abs(z) < w);
  const PLANK = 0.62;
  for (let r = -13; r <= 13; r += 1) {
    const z = r * PLANK;
    for (let i = 0; i < 26; i += 1) {
      const x0 = -25.4 + i * 2 + 0.5 * hash(r, 3);
      const x1 = x0 + 1.96;
      const mid = (x0 + x1) / 2;
      const hb = arabiaGuardHB(mid, arabiaHB(mid, 2));
      if (Math.abs(z) > hb - 0.15) continue;
      if (isOpen(mid, z)) continue;
      const n = hash(i * 1.3, r * 2.7);
      // The guards round her wheels broke first.
      const isGuard = Math.abs(z) > arabiaHB(mid, 2) + 0.2;
      if (n < (isGuard ? 0.22 : 0.05)) continue;
      p.add(
        box(1.96, 0.1, PLANK - 0.04),
        DECKING[Math.floor(hash(i, r + 40) * 4)],
        [mid, arabiaSheerZ(mid) - 0.03 + 0.05 * (n - 0.5), z],
        [1, 1, 1],
        [0.03 * (hash(r, i) - 0.5), 0, 0.03 * (n - 0.5)]
      );
    }
  }
  // Beams under it, seen where planks are gone, and out to the guards.
  for (let i = 0; i < 26; i += 1) {
    const x = -24.6 + i * 2;
    const hb = arabiaGuardHB(x, arabiaHB(x, 2)) - 0.1;
    p.add(box(0.24, 0.24, hb * 2), TIMBER[i % 4], [
      x,
      arabiaSheerZ(x) - 0.22,
      0,
    ]);
  }
  // The hatches' edges, and what is stowed under them.
  for (const [a, b, w] of HATCHES) {
    const mid = (a + b) / 2;
    const y = arabiaSheerZ(mid);
    for (const s of [-1, 1]) {
      p.add(box(b - a + 0.4, 0.42, 0.18), TIMBER[2], [mid, y + 0.1, s * w]);
      p.add(box(0.18, 0.42, 2 * w), TIMBER[1], [
        s > 0 ? b + 0.1 : a - 0.1,
        y + 0.1,
        0,
      ]);
    }
    p.add(box(b - a, 0.1, 2 * w), 0x1d150e, [mid, 0.75, 0]);
    for (let i = 0; i < 9; i += 1) {
      const kind = hash(i, mid) < 0.55 ? "barrel" : "crate";
      p.add(
        cargoAfloat(kind),
        kind === "barrel" ? 0x7d5a35 : 0x94713f,
        [
          a + 0.6 + ((b - a - 1.2) * (i % 4)) / 3,
          1.2 + 0.35 * hash(i, 5),
          -w + 0.6 + (2 * w - 1.2) * hash(i, 9),
        ],
        [1, 1, 1],
        [0, hash(i, 7) * 3, 0]
      );
    }
  }
  // Three boilers side by side, their fire doors forward.
  for (const z of [-1.5, 0, 1.5]) {
    p.add(
      new CylinderGeometry(0.56, 0.56, 7.4, 18),
      z ? 0x4a3024 : 0x55382a,
      [8.4, 3.3, z],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
    for (const x of [5.2, 7.4, 9.6, 11.8])
      p.add(
        new CylinderGeometry(0.59, 0.59, 0.14, 18),
        IRON,
        [x, 3.3, z],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      );
  }
  p.add(box(1.2, 1.4, 4.6), 0x33241c, [11.9, 2.85, 0]);
  p.add(
    new CylinderGeometry(0.3, 0.3, 4.4, 12),
    0x55382a,
    [6.4, 4.2, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  // Her engines, and the long shaft across her to the wheels.
  for (const s of [-1, 1]) {
    p.add(box(6.4, 0.5, 0.5), TIMBER[1], [-7.4, 3.0, s * 2.6]);
    p.add(
      new CylinderGeometry(0.36, 0.36, 2.6, 14),
      0x55382a,
      [-9.4, 3.5, s * 2.6],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
  }
  const W = ARABIA_WHEEL;
  p.add(
    new CylinderGeometry(0.2, 0.2, W.y1 * 2, 12),
    IRON,
    [W.x, W.z, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  for (const s of [-1, 1])
    p.add(box(0.7, 2.2, 0.5), TIMBER[0], [W.x, 3.2, s * 4.3]);
  // Her paddle wheels: nearly whole to starboard, half gone to port.
  for (const s of [1, -1]) {
    const arms = 14;
    const has = (i: number) => (s > 0 ? i !== 5 : i > 3 && i < 12);
    for (const y of [W.y0 + 0.25, (W.y0 + W.y1) / 2, W.y1 - 0.25]) {
      p.add(
        new CylinderGeometry(0.62, 0.62, 0.2, 14),
        IRON,
        [W.x, W.z, s * y],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      );
      if (s > 0)
        for (const r of [W.r * 0.62, W.r * 0.93])
          p.add(new TorusGeometry(r, 0.07, 5, 40), IRON, [W.x, W.z, s * y]);
      for (let i = 0; i < arms; i += 1) {
        if (!has(i)) continue;
        const a = ((i + 0.3) / arms) * Math.PI * 2;
        p.add(
          box(0.17, W.r - 0.3, 0.13),
          TIMBER[(i + 1) % 4],
          [W.x + Math.cos(a) * W.r * 0.5, W.z + Math.sin(a) * W.r * 0.5, s * y],
          [1, 1, 1],
          [0, 0, a - Math.PI / 2]
        );
      }
    }
    for (let i = 0; i < arms; i += 1) {
      if (!has(i)) continue;
      const a = ((i + 0.3) / arms) * Math.PI * 2;
      p.add(
        box(0.09, 0.72, W.y1 - W.y0 - 0.1),
        DECKING[i % 4],
        [
          W.x + Math.cos(a) * (W.r - 0.42),
          W.z + Math.sin(a) * (W.r - 0.42),
          (s * (W.y0 + W.y1)) / 2,
        ],
        [1, 1, 1],
        [0, 0, a - Math.PI / 2]
      );
    }
  }
  // Her rudder, her capstan and the stump of a chimney.
  p.add(box(2.1, 2.0, 0.16), TIMBER[2], [ARABIA_STERN_X + 0.1, 1.2, 0]);
  p.add(new CylinderGeometry(0.32, 0.4, 0.95, 12), 0x5e4a36, [21.4, 3.2, -1.4]);
  p.add(new CylinderGeometry(0.42, 0.42, 0.12, 12), IRON, [21.4, 3.7, -1.4]);
  p.add(
    new CylinderGeometry(0.55, 0.55, 5.2, 16, 1, true),
    IRON,
    [13.6, 2.9, -4.1],
    [1, 1, 1],
    [0.1, 0.5, Math.PI / 2]
  );
  // The tree that sank her, still through her bow.
  {
    const lean = 0.62;
    const turn = new Euler(0, 0, -lean);
    p.add(
      snagTree(),
      0x5c452b,
      [18.6, 5.5, 0.4],
      [0.8, 0.8, 0.8],
      [turn.x, turn.y, turn.z]
    );
  }
  // Freight on her deck, just as it was stacked.
  for (let i = 0; i < 26; i += 1) {
    const isFore = i < 14;
    const x = isFore ? 12.6 + 8 * hash(i, 61) : -24 + 11 * hash(i, 62);
    const z = (hash(i, 63) * 2 - 1) * (isFore ? 3.6 : 4.2);
    if (isOpen(x, z)) continue;
    const kind = i % 3 ? "barrel" : "crate";
    p.add(
      cargoAfloat(kind),
      kind === "barrel" ? 0x7b5733 : 0x8c6a3c,
      [x, arabiaSheerZ(x) + 0.42, z],
      [1, 1, 1],
      [kind === "barrel" && i % 2 ? Math.PI / 2 : 0, hash(i, 64) * 3, 0]
    );
  }
  return p.geometry();
}
