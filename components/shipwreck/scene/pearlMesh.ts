import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Matrix4,
  Path,
  PlaneGeometry,
  Shape,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Pearl Harbor's still things (three.js axes: x along her, y up, z to
 * starboard, where Ford Island is). Each is one mesh of coloured parts.
 */

/** Ford Island's shore this far off her centreline, to starboard. */
export const SHORE_Z = 58;

/** The same every time: 0 to 1 from two whole numbers. */
function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

class Parts {
  readonly list: BufferGeometry[] = [];

  /** Add a part in one colour (or one worked out from each point). */
  add(
    g: BufferGeometry,
    color: number | ((x: number, y: number, z: number) => Color)
  ): void {
    const flat = g.index ? g.toNonIndexed() : g;
    flat.deleteAttribute("uv");
    flat.computeVertexNormals();
    const p = flat.getAttribute("position");
    const col = new Float32Array(p.count * 3);
    const one = typeof color === "number" ? new Color(color) : null;
    for (let i = 0; i < p.count; i += 1) {
      const c =
        one ??
        (color as (x: number, y: number, z: number) => Color)(
          p.getX(i),
          p.getY(i),
          p.getZ(i)
        );
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    flat.setAttribute("color", new BufferAttribute(col, 3));
    if (flat !== g) g.dispose();
    this.list.push(flat);
  }

  box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number
  ): void {
    this.add(new BoxGeometry(w, h, d).translate(x, y, z), color);
  }

  build(): BufferGeometry {
    const out = mergeGeometries(this.list);
    for (const g of this.list) g.dispose();
    return out;
  }
}

/** A lumpy round tree, its foot at (x, z). */
function pushTree(l: Parts, x: number, z: number, h: number, k: number): void {
  l.add(
    new CylinderGeometry(0.35, 0.6, h * 0.5, 5).translate(x, 2 + h * 0.25, z),
    0x5b4a36
  );
  for (let i = 0; i < 3; i += 1) {
    const g = new IcosahedronGeometry(h * (0.42 - i * 0.05), 1);
    const p = g.getAttribute("position");
    for (let v = 0; v < p.count; v += 1) {
      // (By place, so the corners the faces share stay together.)
      const n =
        0.84 +
        0.32 *
          hash(
            Math.round(p.getX(v) * 40) + k,
            Math.round(p.getY(v) * 40) + Math.round(p.getZ(v) * 7)
          );
      p.setXYZ(v, p.getX(v) * n, p.getY(v) * n * 0.8, p.getZ(v) * n);
    }
    const a = hash(k, i) * 6.28;
    const out = i === 0 ? 0 : h * 0.24;
    g.translate(
      x + Math.cos(a) * out,
      2 + h * (0.66 - i * 0.08),
      z + Math.sin(a) * out
    );
    const tone = 0.8 + 0.4 * hash(k, i + 7);
    l.add(g, new Color(0x4d6b33).multiplyScalar(tone).getHex());
  }
}

/** A palm: a leaning trunk and a crown of drooping fronds. */
function pushPalm(l: Parts, x: number, z: number, h: number, k: number): void {
  const lean = (hash(k, 3) - 0.5) * 0.22;
  const trunk = new CylinderGeometry(0.22, 0.42, h, 5).translate(0, h / 2, 0);
  trunk.applyMatrix4(new Matrix4().makeRotationZ(lean));
  l.add(trunk.translate(x, 2, z), 0x8a7a62);
  const tx = x - Math.sin(lean) * h;
  const ty = 2 + Math.cos(lean) * h;
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + k;
    const f = new ConeGeometry(0.75, 5.4, 3).translate(0, 2.7, 0);
    f.scale(1, 1, 0.25);
    f.applyMatrix4(new Matrix4().makeRotationZ(-1.75 - 0.3 * hash(k, i)));
    f.applyMatrix4(new Matrix4().makeRotationY(a));
    l.add(f.translate(tx, ty, z), i % 2 ? 0x55743a : 0x486632);
  }
}

/** A hangar with a round roof, its big doors toward the harbour. */
function pushHangar(l: Parts, x: number, z: number): void {
  const w = 74;
  const d = 58;
  l.box(w, 11, d, x, 7.5, z, 0xb9b7ab);
  const roof = new CylinderGeometry(
    w / 2 + 1,
    w / 2 + 1,
    d + 2,
    20,
    1,
    false,
    0,
    Math.PI
  );
  roof.applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2));
  roof.applyMatrix4(new Matrix4().makeRotationY(Math.PI / 2));
  roof.scale(1, 0.26, 1);
  l.add(roof.translate(x, 13, z), 0x7d8a86);
  // Doors in six leaves, a band of windows over them.
  for (let i = 0; i < 6; i += 1)
    l.box(
      10,
      8.2,
      0.4,
      x - 27.5 + i * 11,
      6.1,
      z - d / 2 - 0.1,
      i % 2 ? 0x77807f : 0x6b7473
    );
  l.box(66, 1.5, 0.4, x, 11.6, z - d / 2 - 0.1, 0x3d5058);
}

/** The island's water tower: four legs, a tank and its cone. */
function pushWaterTower(l: Parts, x: number, z: number): void {
  for (const [dx, dz] of [
    [-4, -4],
    [4, -4],
    [4, 4],
    [-4, 4],
  ])
    l.box(0.7, 30, 0.7, x + dx, 17, z + dz, 0x8d9290);
  for (const y of [11, 21]) {
    l.box(8.6, 0.5, 8.6, x, y, z, 0x8d9290);
  }
  l.add(new CylinderGeometry(6.4, 6.4, 9, 14).translate(x, 36, z), 0xd8d6cc);
  l.add(new ConeGeometry(6.9, 3.4, 14).translate(x, 42.2, z), 0x9aa19e);
}

/** The hills behind the harbour, blue with distance. */
function pushHills(l: Parts): void {
  const W = 72;
  const D = 9;
  const g = new PlaneGeometry(9000, 2200, W, D);
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const u = (p.getZ(i) + 1100) / 2200;
    const ridge =
      0.55 +
      0.22 * Math.sin(x * 0.0013 + 1.2) +
      0.13 * Math.sin(x * 0.0041 + u * 2) +
      0.1 * Math.abs(Math.sin(x * 0.0093 + u * 5)) +
      0.07 * hash(i, 5);
    const up = Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) ** 1.4;
    p.setXYZ(i, x, -6 + 430 * ridge * up, p.getZ(i) + 3000);
  }
  const low = new Color(0x6f8a68);
  const high = new Color(0x7f98a8);
  l.add(g, (_x, y) => low.clone().lerp(high, Math.min(1, y / 260)));
}

/** Ford Island, the hills beyond it, and her two mooring quays. */
export function harbourGeometry(beam: number): BufferGeometry {
  const l = new Parts();
  // The quay: a stone wall with a lighter coping.
  l.box(1800, 4, 13, 0, 0, SHORE_Z + 7, 0x9b978a);
  l.box(1800, 0.5, 14, 0, 2.2, SHORE_Z + 7, 0xbdb9ac);
  // The land, in patches of dry and green grass.
  const land = new PlaneGeometry(1800, 1030, 60, 30);
  land.rotateX(-Math.PI / 2);
  land.translate(0, 2.1, SHORE_Z + 14 + 515);
  const dry = new Color(0x93905a);
  const green = new Color(0x667c42);
  l.add(land, (x, _y, z) => {
    const n =
      0.5 +
      0.3 * Math.sin(x * 0.021 + z * 0.013) +
      0.2 * Math.sin(x * 0.007 - z * 0.03);
    return green.clone().lerp(dry, n);
  });
  // The shore road and the paving before the hangars.
  l.box(1800, 0.3, 9, 0, 2.2, SHORE_Z + 30, 0x8d897e);
  l.box(1000, 0.3, 90, -40, 2.2, 226, 0xa6a294);
  for (let i = 0; i < 5; i += 1) pushHangar(l, -420 + i * 190, 300);
  pushWaterTower(l, 215, 190);
  // Low quarters among the trees, along the shore.
  for (let i = 0; i < 7; i += 1) {
    const x = -300 + i * 92 + 20 * hash(i, 1);
    const z = SHORE_Z + 62 + 12 * hash(i, 2);
    l.box(22, 5, 11, x, 4.5, z, 0xd5cfbd);
    const roof = new CylinderGeometry(0.1, 9.4, 3.6, 4, 1).rotateY(Math.PI / 4);
    l.add(roof.scale(1.75, 1, 0.98).translate(x, 8.8, z), 0x7c5546);
  }
  for (let i = 0; i < 26; i += 1) {
    const x = -760 + i * 60 + 30 * hash(i, 11);
    const z = SHORE_Z + 42 + 14 * hash(i, 12) + (i % 4) * 14;
    if (i % 3 === 0) pushTree(l, x, z + 8, 9 + 5 * hash(i, 13), i);
    else pushPalm(l, x, z - 4, 10 + 5 * hash(i, 14), i);
  }
  // Her mooring quays: concrete caps on piles, a bollard on each.
  for (const x of [-60, 55]) {
    const z = beam / 2 + 13;
    l.box(8.6, 4, 8.6, x, -1, z, 0x7f7a6d);
    l.box(10, 1.6, 10, x, 1.8, z, 0xc9c5b8);
    l.add(
      new CylinderGeometry(0.7, 0.8, 1.4, 8).translate(x, 3.3, z),
      0x33373a
    );
  }
  pushHills(l);
  return l.build();
}

/**
 * The USS Arizona Memorial, across her middle: 56 m long [WP-M] and about
 * 11 m wide, white, low in the middle and rising at the ends, with seven
 * tall openings down each side that you can see right through. It stands on
 * two piers and does not touch her [WP-M].
 */
export const MEMORIAL = { x: -8, halfLen: 28, halfW: 5.5 } as const;

export function memorialGeometry(): BufferGeometry {
  const { x, halfLen, halfW } = MEMORIAL;
  const l = new Parts();
  const top = (u: number) => 6.7 + 2.5 * u * u;
  const under = (u: number) => 2.3 + 1.1 * u * u;
  const N = 24;
  /** Its long side: a band from `lo` to `hi`, bending with the roof. */
  const outline = (
    lo: (u: number) => number,
    hi: (u: number) => number
  ): Shape => {
    const s = new Shape();
    for (let i = 0; i <= N; i += 1) {
      const u = -1 + (2 * i) / N;
      if (i === 0) s.moveTo(u * halfLen, lo(u));
      else s.lineTo(u * halfLen, lo(u));
    }
    for (let i = N; i >= 0; i -= 1) {
      const u = -1 + (2 * i) / N;
      s.lineTo(u * halfLen * 1.015, hi(u));
    }
    return s;
  };
  const place = (g: BufferGeometry, from: number) =>
    // Its length runs across her: the drawing's x to −z, its depth to x.
    g.rotateY(Math.PI / 2).translate(x + from, 0, 0);
  const wall = outline(under, top);
  for (let i = -3; i <= 3; i += 1) {
    const mid = i * 5.1;
    const u = mid / halfLen;
    const hole = new Path();
    hole.moveTo(mid - 1.75, under(u) + 1.35);
    hole.lineTo(mid + 1.75, under(u) + 1.35);
    hole.lineTo(mid + 1.5, top(u) - 0.7);
    hole.lineTo(mid - 1.5, top(u) - 0.7);
    hole.closePath();
    wall.holes.push(hole);
  }
  const depth = 0.7;
  for (const from of [-halfW, halfW - depth])
    l.add(
      place(new ExtrudeGeometry(wall, { depth, bevelEnabled: false }), from),
      0xf4f4ef
    );
  const span = { depth: halfW * 2, bevelEnabled: false };
  l.add(
    place(
      new ExtrudeGeometry(
        outline(
          (u) => top(u) - 0.45,
          (u) => top(u) + 0.12
        ),
        span
      ),
      -halfW
    ),
    0xfafaf6
  );
  l.add(
    place(
      new ExtrudeGeometry(
        outline(under, (u) => under(u) + 0.6),
        span
      ),
      -halfW
    ),
    0xd2d3cd
  );
  // The shrine room's wall and the entry end.
  for (const s of [-1, 1])
    l.box(halfW * 2, 5, 0.6, x, 5.7, s * halfLen * 0.84, 0xe6e7e2);
  for (const s of [-1, 1])
    l.box(6.4, 9, 6.4, x, -1.6, s * (halfLen - 5), 0xd6d8d3);
  // The little dock where visitors land.
  l.box(16, 0.8, 7, x, 1.1, halfLen + 5, 0xc4c5bf);
  return l.build();
}

/**
 * The repair ship Vestal, 141 m, alongside to port (`x0` to `x1` along
 * the Arizona, `gap` metres off her side): a merchant hull with a long
 * house amidships, one tall funnel, two masts and their derricks (ours,
 * from her photographs).
 */
export const VESTAL = { x0: -100, x1: 30, gap: 5, beam: 17 } as const;

export function vestalGeometry(beam: number): BufferGeometry {
  const l = new Parts();
  const { x0, x1, gap } = VESTAL;
  const half = VESTAL.beam / 2;
  const z = -(beam / 2 + gap + half);
  /** Her plan: a fine bow, a round stern; `k` narrows it. */
  const plan = (k: number): Shape => {
    const s = new Shape();
    const N = 28;
    const width = (u: number) =>
      half * k * Math.min(1, (1 - u) ** 0.62 * 1.9, 0.35 + (u * 14) ** 0.6);
    for (let i = 0; i <= N; i += 1) {
      const u = i / N;
      const x = x0 + u * (x1 - x0);
      if (i === 0) s.moveTo(x, -width(u));
      else s.lineTo(x, -width(u));
    }
    for (let i = N; i >= 0; i -= 1) {
      const u = i / N;
      s.lineTo(x0 + u * (x1 - x0), width(u));
    }
    return s;
  };
  const slab = (k: number, y0: number, y1: number, color: number) =>
    l.add(
      new ExtrudeGeometry(plan(k), { depth: y1 - y0, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, y0, z),
      color
    );
  slab(0.94, -3, 0.5, 0x3b2a26);
  slab(1, 0.5, 5.6, 0x5c636b);
  slab(0.96, 5.6, 5.8, 0x8a7a5e);
  // The forecastle and the poop, a deck higher.
  l.box(13, 2.3, 9.5, x1 - 17, 6.8, z, 0x5c636b);
  l.box(16, 2.3, 13, x0 + 12, 6.8, z, 0x5c636b);
  // The long house, the boat deck, the bridge.
  l.box(52, 3, 12.5, -36, 7.2, z, 0x828a91);
  l.box(46, 0.3, 15, -36, 8.8, z, 0x8a7a5e);
  l.box(34, 2.8, 9.5, -36, 10.3, z, 0x828a91);
  l.box(9, 6, 12, -14, 12, z, 0x8b939a);
  l.box(9.2, 1.1, 12.2, -14, 13.4, z, 0x2c363d);
  for (const s of [-1, 1]) {
    l.box(51, 0.8, 0.1, -36, 7.5, z + s * 6.3, 0x39444b);
    for (let i = 0; i < 4; i += 1)
      l.add(
        new IcosahedronGeometry(1, 1)
          .scale(3.4, 0.9, 1.1)
          .translate(-52 + i * 10, 10, z + s * 6.4),
        0xb9bcb8
      );
  }
  l.add(new CylinderGeometry(2, 2.1, 13, 14).translate(-32, 18, z), 0x767e85);
  l.add(
    new CylinderGeometry(2.05, 2.05, 1.6, 14).translate(-32, 24, z),
    0x26292c
  );
  // Her masts, each with a yard and two derricks.
  for (const x of [8, -72]) {
    l.add(
      new CylinderGeometry(0.28, 0.5, 26, 7).translate(x, 18.5, z),
      0x6b6250
    );
    l.box(0.35, 0.35, 11, x, 27, z, 0x6b6250);
    for (const s of [-1, 1]) {
      const boom = new CylinderGeometry(0.18, 0.24, 17, 5).translate(0, 8.5, 0);
      boom.rotateZ(s * 0.95);
      l.add(boom.translate(x, 8, z), 0x8d8468);
    }
  }
  return l.build();
}
