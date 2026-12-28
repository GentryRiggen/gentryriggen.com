import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BufferAttribute, BufferGeometry } from "three";
import { COLORS, type QualitySettings } from "./buildShip";
import {
  GeoBuffer,
  box,
  cylinder,
  polygon,
  quad,
  rgb,
  type RGB,
} from "./geoBuffer";
import type { BoatKind, FunnelRecipe, ShipPaint, V3 } from "./titanicRecipe";
import { whaleTailGeometry } from "./whaleTail";

/**
 * Geometry for the separately moving or instanced parts: funnels (each its
 * own group, so the first can fall), lifeboats, ventilators, benches, bitts,
 * railing posts and the window and porthole panes. All in their own local
 * frame (ship-frame axes, converted to three.js by `GeoBuffer`).
 */

/**
 * A funnel in its own frame: origin at the centre of its foot, raked aft.
 * Buff with a black top and thin black guy bands, steam and waste pipes up
 * the forward face, a whistle on the working funnels, dark inside.
 */
export function funnelGeometry(
  f: FunnelRecipe,
  q: QualitySettings,
  paint?: Pick<ShipPaint, "funnel" | "funnelTop">
): BufferGeometry {
  // The Carnival Triumph's whale tail is its own shape.
  if (f.whaleTail) return whaleTailGeometry(f, q, paint);
  const buf = new GeoBuffer({ color: true });
  const H = f.topZ - f.baseZ;
  const lean = Math.tan(f.rake);
  const seg = q.funnelSeg;
  // Buff and black unless the ship says otherwise.
  const buff = rgb(paint?.funnel ?? COLORS.buff);
  const black = rgb(paint?.funnelTop ?? COLORS.black);
  // A tapering funnel (the Poseidon's) narrows linearly to `taper` of its
  // foot's size at the top; the others stay straight (k = 1 exactly).
  const taper = f.taper;
  const k = (z: number): number =>
    taper === undefined ? 1 : 1 - ((1 - taper) * Math.max(0, z)) / H;
  // A superellipse (the Atlantic Asphalt's boxy casing) or the ellipse.
  const power = 2 / Math.max(2, f.shape ?? 2);
  const curve = (c: number): number =>
    power === 1 ? c : Math.sign(c) * Math.pow(Math.abs(c), power);
  const ringAt = (z: number, grow = 0): V3[] => {
    const out: V3[] = [];
    const kz = k(z);
    for (let i = 0; i < seg; i += 1) {
      const t = (i / seg) * Math.PI * 2;
      const ct = curve(Math.cos(t));
      const st = curve(Math.sin(t));
      out.push(
        taper === undefined
          ? [-lean * z + (f.semiA + grow) * ct, (f.semiB + grow) * st, z]
          : [
              -lean * z + (f.semiA * kz + grow) * ct,
              (f.semiB * kz + grow) * st,
              z,
            ]
      );
    }
    return out;
  };
  // Colour bands bottom to top; each its own section so edges stay sharp.
  const blackFrom = H - f.blackTop;
  const cuts: [number, number, RGB][] = [];
  const bandH = 0.28;
  let z0 = -0.6;
  // Thin black bands and wide stripes, in order up the funnel.
  const marks: [number, number, RGB][] = [
    ...f.bands.map((b): [number, number, RGB] => [H * b, H * b + bandH, black]),
    ...(f.stripes ?? []).map((st): [number, number, RGB] => [
      H * st.from,
      H * st.to,
      rgb(st.color),
    ]),
  ].sort((a, b) => a[0] - b[0]);
  for (const [zb, zt, color] of marks) {
    cuts.push([z0, zb, buff]);
    cuts.push([zb, zt, color]);
    z0 = zt;
  }
  cuts.push([z0, blackFrom, buff]);
  cuts.push([blackFrom, H, black]);
  for (const [a, b, color] of cuts) {
    const ra = ringAt(a);
    const rb = ringAt(b, b >= H - 0.01 ? 0.06 : 0);
    const ia = ra.map((p) => buf.vertex(p, color));
    const ib = rb.map((p) => buf.vertex(p, color));
    for (let i = 0; i < seg; i += 1) {
      const j = (i + 1) % seg;
      buf.tri(ia[i], ia[j], ib[j]);
      buf.tri(ia[i], ib[j], ib[i]);
    }
  }
  // The rim and the sooty inside.
  const outer = ringAt(H, 0.06);
  const inner = ringAt(H, -0.18);
  const deep = ringAt(H - 3.5, -0.18);
  const soot = rgb(0x0b0b0b);
  const io = outer.map((p) => buf.vertex(p, black));
  const ii = inner.map((p) => buf.vertex(p, black));
  for (let i = 0; i < seg; i += 1) {
    const j = (i + 1) % seg;
    buf.tri(io[i], io[j], ii[j]);
    buf.tri(io[i], ii[j], ii[i]);
  }
  const ii2 = inner.map((p) => buf.vertex(p, soot));
  const id = deep.map((p) => buf.vertex(p, soot));
  for (let i = 0; i < seg; i += 1) {
    const j = (i + 1) % seg;
    buf.tri(ii2[i], ii2[j], id[j]);
    buf.tri(ii2[i], id[j], id[i]);
  }
  const floor = buf.vertex([-lean * (H - 3.5), 0, H - 3.5], soot);
  for (let i = 0; i < seg; i += 1) buf.tri(floor, id[i], id[(i + 1) % seg]);

  // Pipes up the forward face, above the rim.
  const pseg = Math.max(6, Math.round(seg / 4));
  for (const p of f.pipes) {
    const xAt = (z: number) =>
      -lean * z +
      f.semiA * Math.sqrt(Math.max(0, 1 - (p.y / f.semiB) ** 2)) +
      p.r +
      0.08;
    const top = H + (f.dummy ? 0.6 : 1.3);
    cylinder(
      buf,
      [xAt(0.6), p.y, 0.6],
      [xAt(blackFrom), p.y, blackFrom],
      p.r,
      p.r,
      pseg,
      buff,
      { start: true, end: false }
    );
    cylinder(
      buf,
      [xAt(blackFrom), p.y, blackFrom],
      [xAt(top), p.y, top],
      p.r,
      p.r,
      pseg,
      black,
      { start: false, end: true }
    );
  }
  if (f.emblem) funnelEmblem(buf, f, f.emblem, H);
  if (f.wave) funnelWave(buf, f, f.wave, H, seg, k);
  f.slants?.forEach((sl, i) => funnelSlant(buf, f, sl, i, H, seg, k));
  if (f.wing) {
    // A fin either side of the top, swept with the rake, in the top's
    // colour (the Poseidon's).
    const w = f.wing;
    const z = H - w.thick / 2 - 0.4;
    const half = f.semiB * k(z);
    for (const s of [1, -1])
      box(
        buf,
        [-lean * z - w.chord * 0.2, s * (half + w.span / 2 - 0.3), z],
        [w.chord, w.span + 0.6, w.thick],
        black
      );
  }
  if (f.hasWhistle) {
    const z = H * 0.76;
    const x = -lean * z + f.semiA + 0.75;
    const brass = rgb(COLORS.brass);
    cylinder(buf, [x, 0, z], [x, 0, z + 1.2], 0.26, 0.26, pseg, brass);
    cylinder(buf, [x - 0.4, 0, z + 0.4], [x, 0, z + 0.4], 0.08, 0.08, 5, brass);
  }
  const g = buf.toGeometry();
  if (!f.twinY) return g;
  // A pair side by side (the Icon's) in one mesh: this one to port, its
  // copy to starboard (ship y is three's -z).
  const port = g.clone().translate(0, 0, -f.twinY);
  const starboard = g.translate(0, 0, f.twinY);
  const pair = mergeGeometries([port, starboard]);
  port.dispose();
  starboard.dispose();
  return pair;
}

/**
 * A wavy stripe all round a funnel (the Poseidon's gold wave): three swells
 * a side, just proud of the surface.
 */
function funnelWave(
  buf: GeoBuffer,
  f: FunnelRecipe,
  w: NonNullable<FunnelRecipe["wave"]>,
  H: number,
  seg: number,
  k: (z: number) => number
): void {
  const lean = Math.tan(f.rake);
  const color = rgb(w.color);
  const n = seg * 2;
  const at = (i: number, dz: number): V3 => {
    const t = (i / n) * Math.PI * 2;
    const z = H * w.z + w.amp * Math.sin(6 * t) + dz;
    const kz = k(z);
    return [
      -lean * z + (f.semiA * kz + 0.05) * Math.cos(t),
      (f.semiB * kz + 0.05) * Math.sin(t),
      z,
    ];
  };
  for (let i = 0; i < n; i += 1) {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    quad(
      buf,
      [
        at(i, -w.height / 2),
        at(i + 1, -w.height / 2),
        at(i + 1, w.height / 2),
        at(i, w.height / 2),
      ],
      [Math.cos(t) / f.semiA, Math.sin(t) / f.semiB, 0],
      color
    );
  }
}

/**
 * A slanted band of dazzle round a funnel (the Olympic's 1918 paint): the
 * funnel cut by a leaning plane, a strip just proud of the surface (each
 * band a little further out, so crossing bands never fight).
 */
function funnelSlant(
  buf: GeoBuffer,
  f: FunnelRecipe,
  sl: NonNullable<FunnelRecipe["slants"]>[number],
  index: number,
  H: number,
  seg: number,
  k: (z: number) => number
): void {
  const lean = Math.tan(f.rake);
  const color = rgb(sl.color);
  const out = 0.05 + 0.012 * (index + 1);
  const n = seg * 2;
  const at = (i: number, dz: number): V3 => {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const z0 = H * sl.z;
    const z = z0 + sl.tilt * f.semiA * c + (sl.roll ?? 0) * f.semiB * s + dz;
    const kz = k(z);
    return [-lean * z + (f.semiA * kz + out) * c, (f.semiB * kz + out) * s, z];
  };
  for (let i = 0; i < n; i += 1) {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    quad(
      buf,
      [
        at(i, -sl.height / 2),
        at(i + 1, -sl.height / 2),
        at(i + 1, sl.height / 2),
        at(i, sl.height / 2),
      ],
      [Math.cos(t) / f.semiA, Math.sin(t) / f.semiB, 0],
      color
    );
  }
}

/**
 * The fleet's mark on each side of a funnel: a five-pointed star standing
 * just proud of the surface, a letter "C" on it (an arc of short bars).
 */
function funnelEmblem(
  buf: GeoBuffer,
  f: FunnelRecipe,
  e: NonNullable<FunnelRecipe["emblem"]>,
  H: number
): void {
  const z = H * e.z;
  const lean = Math.tan(f.rake);
  const cx = -lean * z;
  const star = rgb(e.star);
  const letter = rgb(e.letter);
  for (const s of [1, -1]) {
    // On the side: across the funnel's curve, fore and aft (x) by up (z).
    const at = (u: number, v: number, off: number): V3 => {
      const yy = Math.sqrt(Math.max(0, 1 - (u / f.semiA) ** 2)) * f.semiB;
      return [cx + u - lean * v, s * (yy + off), z + v];
    };
    if (e.letterOnly) {
      // A thick "C" alone (Costa's), `r` to the middle of its stroke, its
      // gap to the viewer's right on either side.
      // In small pieces across and along, so it lies on the curve.
      const w = e.r * 0.3;
      const n = 24;
      const across = 3;
      for (let i = 0; i < n; i += 1) {
        const a0 = Math.PI * (0.27 + (1.46 * i) / n);
        const a1 = Math.PI * (0.27 + (1.46 * (i + 1)) / n);
        const p = (a: number, rr: number) =>
          at(-s * Math.cos(a) * rr, Math.sin(a) * rr, 0.06);
        for (let k = 0; k < across; k += 1) {
          const r0 = e.r - w + (2 * w * k) / across;
          const r1 = e.r - w + (2 * w * (k + 1)) / across;
          quad(
            buf,
            [p(a0, r0), p(a1, r0), p(a1, r1), p(a0, r1)],
            [0, s, 0],
            letter
          );
        }
      }
      continue;
    }
    const pts: V3[] = [];
    for (let i = 0; i < 10; i += 1) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? e.r : e.r * 0.42;
      pts.push(at(Math.cos(a) * rr, Math.sin(a) * rr, 0.04));
    }
    polygon(buf, pts, [0, s, 0], star);
    // The C: an open arc of quads, its gap facing forward.
    const R = e.r * 0.36;
    const w = e.r * 0.1;
    const n = 9;
    for (let i = 0; i < n; i += 1) {
      const a0 = Math.PI * (0.25 + (1.5 * i) / n);
      const a1 = Math.PI * (0.25 + (1.5 * (i + 1)) / n);
      // Its gap to the viewer's right on either side, so it reads "C".
      const p = (a: number, r: number) =>
        at(-s * Math.cos(a) * r, Math.sin(a) * r, 0.07);
      quad(
        buf,
        [p(a0, R - w), p(a1, R - w), p(a1, R + w), p(a0, R + w)],
        [0, s, 0],
        letter
      );
    }
  }
}

/**
 * What a boat's lid does as her people get in (`BOAT_OPEN_GLSL`): each
 * vertex's `aLid` is 0 (not the lid), or its rise when open (a share of
 * the boat's depth) over `LID_CANVAS` (the canvas, taken off: it lies in
 * the boat as her boards) or `LID_ROOF` (a modern boat's side screens,
 * rolled up under her roof).
 */
const LID_CANVAS = 10;
const LID_ROOF = 20;
/** An open boat's boards over her keel (a share of her depth). */
export const BOAT_FLOOR = 0.42;
/** Her thwarts, and a modern boat's floor, the same way. */
const BOAT_THWART = 0.78;
export const MODERN_BOAT_FLOOR = 0.5;
const BOARDS = rgb(0x8d6a42);

/**
 * The lid's part of the painted steel's vertex shader: `aOpen` (per boat,
 * `BoatControls.open`) 0 shut, 1 open. A mesh with neither attribute reads
 * zeros, so everything else painted is untouched.
 */
export const BOAT_OPEN_GLSL = {
  pars: `
attribute float aLid;
attribute float aOpen;
`,
  position: `
if (aLid > 1.0) transformed.y += (aLid - (aLid > 15.0 ? ${LID_ROOF.toFixed(1)} : ${LID_CANVAS.toFixed(1)})) * aOpen;
`,
  color: `
if (aLid > 1.0 && aLid < 15.0) vColor.rgb = mix(vColor.rgb, vec3(${BOARDS.map((c) => c.toFixed(4)).join(", ")}), aOpen);
`,
} as const;

/**
 * A boat in its own frame: origin on the keel at its middle, bow +x. The
 * wooden lifeboats and cutters are white with a varnished gunwale and a
 * canvas cover; the collapsibles are low, wooden-bottomed with canvas sides.
 */
export function boatGeometry(
  kind: BoatKind,
  q: QualitySettings,
  paint?: { hull: number; bottom: number; cover?: number }
): BufferGeometry {
  const buf = new GeoBuffer({ color: true, extra: "aLid" });
  const isCollapsible = kind === "collapsible";
  // Unit boat 1 long, 1 wide, 1 deep; instances scale it.
  const stations = q.hullSub >= 3 ? 14 : 9;
  const shape = isCollapsible
    ? [
        [1, 1],
        [0.97, 0.55],
        [0.8, 0.12],
        [0, 0],
      ]
    : [
        [1, 1],
        [0.95, 0.62],
        [0.75, 0.25],
        [0.38, 0.05],
        [0, 0],
      ];
  const own = !isCollapsible && paint;
  const hullColor = rgb(own ? paint.hull : isCollapsible ? 0xd8d2c0 : 0xf1efe8);
  const gunwale = rgb(isCollapsible ? 0x7a6a52 : 0x7a5230);
  const keelColor = rgb(
    own ? paint.bottom : isCollapsible ? 0x6d5e48 : 0xf1efe8
  );
  // A painted boat's bottom colour runs up to its waterline.
  const keelTo = own ? 0.4 : 0.15;
  const rows: { y: number; z: number; color: RGB }[] = [];
  // Port gunwale down to the keel and up to the starboard gunwale.
  rows.push({ y: 1, z: 1.08, color: gunwale });
  for (const [y, z] of shape)
    rows.push({ y, z, color: z < keelTo ? keelColor : hullColor });
  for (let i = shape.length - 2; i >= 0; i -= 1)
    rows.push({
      y: -shape[i][0],
      z: shape[i][1],
      color: shape[i][1] < keelTo ? keelColor : hullColor,
    });
  rows.push({ y: -1, z: 1.08, color: gunwale });
  // Starboard to port, so (row step) x (+x) faces outboard.
  rows.reverse();
  const ids: number[][] = [];
  for (let i = 0; i <= stations; i += 1) {
    const t = -1 + (2 * i) / stations;
    const w = 0.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.6);
    const sheer = 0.12 * t * t;
    ids.push(
      rows.map((r) =>
        buf.vertex(
          [t * 0.5, r.y * w, Math.min(1.08, r.z) + (r.z >= 1 ? sheer : 0)],
          r.color
        )
      )
    );
  }
  for (let i = 0; i < stations; i += 1)
    for (let k = 0; k < rows.length - 1; k += 1) {
      const a = ids[i][k];
      const b = ids[i + 1][k];
      const c = ids[i + 1][k + 1];
      const d = ids[i][k + 1];
      buf.tri(a, d, c);
      buf.tri(a, c, b);
    }
  // The top: a canvas cover with a ridge, or the open collapsible's floor.
  // A painted canopy (a modern enclosed boat's): a rounded roof over
  // upright sides, standing well above the gunwale.
  const coverHex = isCollapsible ? undefined : paint?.cover;
  const canopy = coverHex !== undefined;
  const cover = rgb(
    isCollapsible ? 0x8a7a60 : coverHex !== undefined ? coverHex : 0xd8d0bb
  );
  // Across the top, port to starboard: (y as a share of the half-width,
  // height over the gunwale as a share of the ridge).
  const across: [number, number][] = canopy
    ? [
        [1, 0],
        [0.94, 0.55],
        [0.8, 0.85],
        [0.45, 1],
        [0, 1.04],
        [-0.45, 1],
        [-0.8, 0.85],
        [-0.94, 0.55],
        [-1, 0],
      ]
    : isCollapsible
      ? [
          [1, 0],
          [0, 1],
          [-1, 0],
        ]
      : [
          // (The canvas folds down here into the boat's sides and boards.)
          [1, 0],
          [0.88, 0.12],
          [0, 1],
          [-0.88, 0.12],
          [-1, 0],
        ];
  const top: number[][] = [];
  for (let i = 0; i <= stations; i += 1) {
    const t = -1 + (2 * i) / stations;
    const w = 0.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.6);
    const sheer = 0.12 * t * t;
    const ridge = isCollapsible
      ? 0.0
      : canopy
        ? 0.7 * (1 - Math.pow(Math.abs(t), 3) * 0.7)
        : 0.22 * (1 - t * t * 0.6);
    const zEdge = 1.08 + sheer;
    const lid = (fz: number): number => {
      if (isCollapsible) return 0;
      if (canopy) return LID_ROOF + Math.max(0, 0.85 - fz) * ridge;
      return LID_CANVAS + (fz === 0 ? 0 : BOAT_FLOOR - zEdge - fz * ridge);
    };
    top.push(
      across.map(([fy, fz]) =>
        buf.vertex(
          [
            t * 0.5,
            fy * w * (canopy ? 0.97 : 1),
            zEdge + fz * ridge - (isCollapsible && fz > 0 ? 0.3 : 0),
          ],
          cover,
          undefined,
          undefined,
          lid(fz)
        )
      )
    );
  }
  for (let i = 0; i < stations; i += 1)
    for (let k = 0; k < across.length - 1; k += 1) {
      const a = top[i][k];
      const b = top[i + 1][k];
      const c = top[i + 1][k + 1];
      const d = top[i][k + 1];
      // Rows port to starboard across the top: faces up.
      buf.tri(a, d, c);
      buf.tri(a, c, b);
    }
  // Inside her, under the lid until it opens: a modern boat's floor, sides
  // and roof posts, or a wooden one's thwarts.
  const halfAt = (t: number) =>
    0.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.6);
  const flat = (p: V3[], c: RGB, lids?: number[]) => {
    const v = p.map((q3, i) =>
      buf.vertex(q3, c, undefined, undefined, lids?.[i])
    );
    buf.tri(v[0], v[1], v[2]);
    buf.tri(v[0], v[2], v[3]);
  };
  if (canopy) {
    const inner = rgb(0xb9b6ad);
    const deck = rgb(0x6f7276);
    const z0 = MODERN_BOAT_FLOOR;
    const rows3: [number, number][] = [
      [0.98, 1.06],
      [0.9, z0],
      [-0.9, z0],
      [-0.98, 1.06],
    ];
    for (let k = 0; k < 3; k += 1)
      for (let i = 0; i < stations; i += 1) {
        const at = (n: number, r: [number, number]): V3 => {
          const t = -1 + (2 * n) / stations;
          return [t * 0.5, r[0] * halfAt(t), r[1]];
        };
        flat(
          [
            at(i, rows3[k]),
            at(i, rows3[k + 1]),
            at(i + 1, rows3[k + 1]),
            at(i + 1, rows3[k]),
          ],
          k === 1 ? deck : inner
        );
      }
    // Under the roof (it is seen from the seats, and past the open sides).
    const lining = rgb(0x8f8a80);
    const under = top.map((r) =>
      [2, 4, 6].map((k) => {
        const i = r[k] * 3;
        return buf.vertex(
          [buf.pos[i], -buf.pos[i + 2], buf.pos[i + 1] - 0.012],
          lining
        );
      })
    );
    for (let i = 0; i < stations; i += 1)
      for (let k = 0; k < 2; k += 1) {
        buf.tri(under[i][k], under[i + 1][k + 1], under[i][k + 1]);
        buf.tri(under[i][k], under[i + 1][k], under[i + 1][k + 1]);
      }
    for (const t of [-0.62, -0.2, 0.2, 0.62])
      for (const s of [-1, 1]) {
        const y = s * 0.93 * halfAt(t);
        // (Folded down while she is shut.)
        const up = LID_ROOF + 0.12 * t * t + 0.56;
        const w = 0.006;
        const p: V3[] = [
          [t * 0.5 - s * w, y, 1.02],
          [t * 0.5 + s * w, y, 1.02],
          [t * 0.5 + s * w, y, 1.02],
          [t * 0.5 - s * w, y, 1.02],
        ];
        // Facing outboard.
        flat([p[1], p[0], p[3], p[2]], inner, [0, 0, up, up]);
      }
  } else if (!isCollapsible) {
    for (const t of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const y = 0.93 * halfAt(t);
      const x = t * 0.5;
      const z = BOAT_THWART;
      const wood = rgb(0xa87c4c);
      flat(
        [
          [x - 0.014, y, z],
          [x - 0.014, -y, z],
          [x + 0.014, -y, z],
          [x + 0.014, y, z],
        ],
        wood
      );
      flat(
        [
          [x + 0.014, y, z],
          [x + 0.014, -y, z],
          [x + 0.014, -y, z - 0.05],
          [x + 0.014, y, z - 0.05],
        ],
        wood
      );
    }
  }
  return buf.toGeometry();
}

/**
 * A cowl ventilator, about 3 m tall at scale 1, mouth facing +x; its
 * mouth lined `lining` (default near black, the Titanic's), its outside
 * `body` (default white).
 */
export function ventGeometry(
  q: QualitySettings,
  lining = 0x2a1a14,
  body: number = COLORS.white
): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const white = rgb(body);
  const seg = Math.max(8, q.cylSeg);
  cylinder(buf, [0, 0, 0], [0, 0, 0.35], 0.55, 0.5, seg, white, {
    start: false,
    end: true,
  });
  cylinder(buf, [0, 0, 0.3], [0, 0, 2.0], 0.36, 0.36, seg, white, {
    start: false,
    end: false,
  });
  cylinder(buf, [-0.05, 0, 1.9], [0.25, 0, 2.55], 0.37, 0.48, seg, white, {
    start: false,
    end: false,
  });
  cylinder(buf, [0.25, 0, 2.55], [0.85, 0, 2.75], 0.48, 0.72, seg, white, {
    start: false,
    end: false,
  });
  // The mouth's dark inside.
  cylinder(buf, [0.8, 0, 2.74], [0.84, 0, 2.75], 0.66, 0.68, seg, rgb(lining), {
    start: false,
    end: true,
  });
  return buf.toGeometry();
}

/**
 * A drum ("oil-drum") ventilator, about 2.7 m tall at scale 1: a fat
 * cylinder under a flat cap, the air drawn in through the dark gap.
 */
export function drumVentGeometry(
  q: QualitySettings,
  lining = 0x2a1a14,
  body: number = COLORS.white
): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const white = rgb(body);
  const seg = Math.max(10, q.cylSeg + 2);
  cylinder(buf, [0, 0, 0], [0, 0, 0.3], 1.0, 0.95, seg, white, {
    start: false,
    end: true,
  });
  cylinder(buf, [0, 0, 0.3], [0, 0, 2.2], 0.82, 0.82, seg, white, {
    start: false,
    end: false,
  });
  cylinder(buf, [0, 0, 2.2], [0, 0, 2.45], 0.7, 0.7, seg, rgb(lining), {
    start: false,
    end: false,
  });
  cylinder(buf, [0, 0, 2.45], [0, 0, 2.7], 1.08, 1.0, seg, white, {
    start: true,
    end: true,
  });
  return buf.toGeometry();
}

/**
 * A shipping container 1 m each way (scaled to its size), white, for its own
 * paint to tint: corrugated long sides (stripes of shade, `stripes` of
 * them), darker frame edges, and doors with their locking bars at one end.
 * No line's name or mark on it.
 */
export function cargoGeometry(stripes: number): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const face = (pts: [V3, V3, V3, V3], shade: number) => {
    const c: RGB = [shade, shade, shade];
    const i = pts.map((p) => buf.vertex(p, c));
    buf.tri(i[0], i[1], i[2]);
    buf.tri(i[0], i[2], i[3]);
  };
  const h = 0.5;
  const side = (s: 1 | -1, x0: number, x1: number, z0: number, z1: number) => {
    const a: V3 = [s > 0 ? x1 : x0, s * h, z0];
    const b: V3 = [s > 0 ? x0 : x1, s * h, z0];
    return [a, b, [b[0], b[1], z1], [a[0], a[1], z1]] as [V3, V3, V3, V3];
  };
  for (const s of [1, -1] as const) {
    if (stripes === 0) {
      face(side(s, -h, h, -h, h), 0.92);
      continue;
    }
    // The top and bottom rails and the corner posts, then the corrugation.
    face(side(s, -h, h, -h, -0.42), 0.62);
    face(side(s, -h, h, 0.43, h), 0.72);
    face(side(s, -h, -0.485, -0.42, 0.43), 0.66);
    face(side(s, 0.485, h, -0.42, 0.43), 0.66);
    for (let i = 0; i < stripes; i += 1) {
      const x0 = -0.485 + (0.97 * i) / stripes;
      face(
        side(s, x0, x0 + 0.97 / stripes, -0.42, 0.43),
        i % 2 === 0 ? 1 : 0.76
      );
    }
  }
  // Roof, floor, the plain end and the doors.
  face(
    [
      [-h, -h, h],
      [h, -h, h],
      [h, h, h],
      [-h, h, h],
    ],
    0.94
  );
  face(
    [
      [-h, h, -h],
      [h, h, -h],
      [h, -h, -h],
      [-h, -h, -h],
    ],
    0.4
  );
  const end = (s: 1 | -1, y0: number, y1: number, z0: number, z1: number) =>
    (s > 0
      ? [
          [h, y0, z0],
          [h, y1, z0],
          [h, y1, z1],
          [h, y0, z1],
        ]
      : [
          [-h, y1, z0],
          [-h, y0, z0],
          [-h, y0, z1],
          [-h, y1, z1],
        ]) as [V3, V3, V3, V3];
  face(end(1, -h, h, -h, h), 0.84);
  if (stripes === 0) face(end(-1, -h, h, -h, h), 0.8);
  else {
    const bars = [-h, -0.36, -0.32, -0.14, -0.1, 0, 0.1, 0.14, 0.32, 0.36, h];
    for (let i = 0; i < bars.length - 1; i += 1)
      face(
        end(-1, bars[i], bars[i + 1], -h, h),
        i === 1 || i === 3 || i === 6 || i === 8 ? 0.5 : i === 4 ? 0.7 : 0.88
      );
  }
  return buf.toGeometry();
}

/** A teak bench with iron ends, seat facing +y. */
export function benchGeometry(): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const teak = rgb(0x7b5234);
  const iron = rgb(0x26262a);
  box(buf, [0, 0, 0.45], [1.9, 0.48, 0.07], teak);
  box(buf, [0, -0.24, 0.72], [1.9, 0.06, 0.42], teak, 0);
  for (const x of [-0.85, 0.85]) box(buf, [x, 0, 0.3], [0.08, 0.5, 0.6], iron);
  return buf.toGeometry();
}

/** A pair of mooring bitts on a base plate. */
export function bollardGeometry(q: QualitySettings): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const black = rgb(0x1c1c1e);
  box(buf, [0, 0, 0.05], [1.3, 0.55, 0.1], black);
  for (const x of [-0.38, 0.38])
    cylinder(
      buf,
      [x, 0, 0.1],
      [x, 0, 0.7],
      0.19,
      0.19,
      Math.max(8, q.cylSeg),
      black
    );
  return buf.toGeometry();
}

/** One railing post, 1.05 m. */
export function postGeometry(): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  box(buf, [0, 0, 0.525], [0.05, 0.05, 1.05], rgb(COLORS.rail), 0, 0, {
    bottom: false,
  });
  return buf.toGeometry();
}

/**
 * A riverboat's turned post's nominal height (m) and a balustrade bay's
 * nominal length: the instances scale to theirs (`ShipRecipe.fretwork`).
 */
export const FRET_POST_H = 2.55;
export const FRET_BAY_L = 2.9;

/** A flat strip both ways round (seen from either side), in x–z. */
function flatStrip(
  buf: GeoBuffer,
  outer: [number, number][],
  inner: [number, number][],
  color: RGB
): void {
  for (let i = 0; i < outer.length - 1; i += 1) {
    const q: [V3, V3, V3, V3] = [
      [outer[i][0], 0, outer[i][1]],
      [outer[i + 1][0], 0, outer[i + 1][1]],
      [inner[i + 1][0], 0, inner[i + 1][1]],
      [inner[i][0], 0, inner[i][1]],
    ];
    quad(buf, q, [0, 1, 0], color);
    quad(buf, q, [0, -1, 0], color);
  }
}

/** An arc of a flat strip `w` wide about (cx, cz), angles a0..a1. */
function arcStrip(
  buf: GeoBuffer,
  cx: number,
  cz: number,
  r: number,
  w: number,
  a0: number,
  a1: number,
  seg: number,
  color: RGB
): void {
  const ring = (rr: number): [number, number][] =>
    Array.from({ length: seg + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / seg;
      return [cx + rr * Math.cos(a), cz + rr * Math.sin(a)];
    });
  flatStrip(buf, ring(r), ring(r - w), color);
}

/**
 * A riverboat's turned post, `FRET_POST_H` tall from its foot, with a
 * fretwork bracket either side of its head along the rail (local x): a
 * quarter-round sweep from the post to the deck over it, and at full
 * detail a ring in the corner (the gingerbread). Flat, seen both ways.
 */
export function fretPostGeometry(
  q: Pick<QualitySettings, "fretwork">,
  hex: number
): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const c = rgb(hex);
  const H = FRET_POST_H;
  box(buf, [0, 0, H / 2], [0.11, 0.11, H], c, 0, 0, { bottom: false });
  const full = q.fretwork === "full";
  const R = 0.85;
  for (const s of [1, -1]) {
    // The sweep: centred out along the beam and down the post, from the
    // post (angle pi or 0) round to the deck's underside (pi/2).
    const a0 = s > 0 ? Math.PI : 0;
    arcStrip(buf, s * R, H - R, R, 0.07, a0, Math.PI / 2, full ? 6 : 3, c);
    if (full) {
      const k = 0.24;
      arcStrip(buf, s * k, H - k, 0.12, 0.04, 0, Math.PI * 2, 8, c);
    }
  }
  return buf.toGeometry();
}

/**
 * A bay of white balustrade `FRET_BAY_L` long from its foot (local x),
 * 1 m high: a newel post at its start, the handrail, the bottom rail and
 * flat balusters between (13 at full detail with a diamond in the middle,
 * 6 simple, 3 sparse).
 */
export function fretBayGeometry(
  q: Pick<QualitySettings, "fretwork">,
  hex: number
): BufferGeometry {
  const buf = new GeoBuffer({ color: true });
  const c = rgb(hex);
  const L = FRET_BAY_L;
  box(buf, [L / 2, 0, 1.0], [L, 0.08, 0.06], c);
  box(buf, [L / 2, 0, 0.1], [L, 0.05, 0.05], c);
  box(buf, [0, 0, 0.5], [0.08, 0.08, 1.0], c, 0, 0, { bottom: false });
  const n = q.fretwork === "full" ? 13 : q.fretwork === "simple" ? 6 : 3;
  const w = 0.018;
  for (let i = 0; i < n; i += 1) {
    const x = (L * (i + 0.5)) / n;
    const pts: [V3, V3, V3, V3] = [
      [x - w, 0, 0.12],
      [x + w, 0, 0.12],
      [x + w, 0, 0.97],
      [x - w, 0, 0.97],
    ];
    quad(buf, pts, [0, 1, 0], c);
    quad(buf, pts, [0, -1, 0], c);
  }
  if (q.fretwork === "full") {
    const d = 0.17;
    const m: [V3, V3, V3, V3] = [
      [L / 2, 0, 0.55 - d],
      [L / 2 + d, 0, 0.55],
      [L / 2, 0, 0.55 + d],
      [L / 2 - d, 0, 0.55],
    ];
    quad(buf, m, [0, 1, 0], c);
    quad(buf, m, [0, -1, 0], c);
  }
  return buf.toGeometry();
}

/**
 * A pane facing +z in three.js, unit size, with a rim: `aGlass` is 1 on the
 * glass (the part that lights up) and 0 on the rim.
 */
function pane(
  glass: [number, number][],
  rim: [number, number][][],
  rimHex: number
): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const isGlass: number[] = [];
  const idx: number[] = [];
  const glassColor = rgb(0x1b242c);
  const rimColor = rgb(rimHex);
  const fan = (pts: [number, number][], color: RGB, g: number, z: number) => {
    const base = pos.length / 3;
    pos.push(0, 0, z);
    col.push(...color);
    isGlass.push(g);
    for (const [x, y] of pts) {
      pos.push(x, y, z);
      col.push(...color);
      isGlass.push(g);
    }
    for (let i = 0; i < pts.length; i += 1)
      idx.push(base, base + 1 + i, base + 1 + ((i + 1) % pts.length));
  };
  fan(glass, glassColor, 1, 0);
  for (const ring of rim) {
    const base = pos.length / 3;
    for (const [x, y] of ring) {
      pos.push(x, y, 0.004);
      col.push(...rimColor);
      isGlass.push(0);
    }
    const n = ring.length / 2;
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      idx.push(base + i, base + n + i, base + n + j);
      idx.push(base + i, base + n + j, base + j);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute("aGlass", new BufferAttribute(new Float32Array(isGlass), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A round porthole (unit diameter): glass in a brass rim. */
export function portholePaneGeometry(): BufferGeometry {
  const seg = 10;
  const circle = (r: number): [number, number][] =>
    Array.from({ length: seg }, (_, i) => {
      const t = (i / seg) * Math.PI * 2;
      return [Math.cos(t) * r, Math.sin(t) * r];
    });
  return pane(circle(0.4), [[...circle(0.4), ...circle(0.5)]], 0x8c6c3e);
}

/** A window (unit square): glass in a white frame. */
export function windowPaneGeometry(): BufferGeometry {
  const sq = (h: number): [number, number][] => [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ];
  return pane(sq(0.42), [[...sq(0.42), ...sq(0.5)]], 0xe8e4d8);
}
