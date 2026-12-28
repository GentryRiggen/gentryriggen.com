import type { InstancedBufferGeometry } from "three";
import {
  ball,
  crewGeometry,
  hash,
  LIMB,
  oar,
  skin,
  type CrewDetail,
  type CrewPerson,
  type Lists,
  type P3,
  type RGB,
  type Wardrobe,
} from "../crewMesh";
import { HIP, SHOULDER } from "../figureMesh";

/**
 * Blackbeard's crew (1.89): the lifeboats' faceless figure (`crewMesh.ts`:
 * its joints, poses and draws) in loose or striped shirts, waistcoats,
 * sashes, knee breeches, headscarves and tricorne hats, and one Blackbeard:
 * a head taller, a long black coat with gold on it, a big hat and a huge
 * black beard. Nobody carries a weapon. One shape holds every piece; the
 * shader folds away what this person isn't wearing, so it is still one draw.
 *
 * `aTint` is the piece's cloth plus 32 times when it is worn (`WORN`).
 */

const CLOTH = {
  own: 0,
  skin: 2,
  hair: 3,
  shirt: 10,
  accent: 11,
  vest: 12,
  breeches: 13,
  stocking: 14,
  boot: 15,
  felt: 16,
  trim: 17,
} as const;
/** Always, or only with this on. */
const WORN = {
  always: 0,
  scarf: 1,
  tricorne: 2,
  bare: 3,
  vest: 4,
  captain: 5,
  beard: 6,
  crew: 7,
} as const;
const W: RGB = [1, 1, 1];

function piece(cloth: number, worn: number = WORN.always): number {
  return cloth + worn * 32;
}

/** A flat strip between two rings of points, both sides seen. */
function strip(
  l: Lists,
  a: readonly P3[],
  b: readonly P3[],
  tint: number,
  up: number
): void {
  const n = a.length;
  const push = (p: P3) => {
    const k = Math.hypot(p[0], p[2]) || 1;
    l.pos.push(p[0], p[1], p[2]);
    l.nor.push((p[0] / k) * 0.75, up, (p[2] / k) * 0.75);
    l.col.push(1, 1, 1);
    l.tint.push(tint);
    l.limb.push(LIMB.none);
  };
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    for (const p of [a[i], b[i], b[j], a[i], b[j], a[j]]) push(p);
  }
}

/** Three corners low and long (one to the front), three sides turned up. */
function tricorne(l: Lists, n: number): void {
  const inner: P3[] = [];
  const outer: P3[] = [];
  const edge: P3[] = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    // 1 at a corner, 0 in the middle of a side.
    const c = 0.5 + 0.5 * Math.cos(a * 3);
    const r = 0.185 + 0.165 * c ** 1.6;
    const y = 1.745 + 0.13 * (1 - c) ** 0.8;
    const x = Math.cos(a);
    const z = Math.sin(a);
    inner.push([x * 0.135 - 0.01, 1.7, z * 0.128]);
    outer.push([x * r - 0.01, y, z * r]);
    edge.push([x * (r + 0.008) - 0.01, y + 0.03, z * (r + 0.008)]);
  }
  strip(l, inner, outer, piece(CLOTH.felt, WORN.tricorne), 0.6);
  strip(l, outer, edge, piece(CLOTH.trim, WORN.tricorne), 0.5);
}

export function buildPirateGeometry(
  detail: CrewDetail
): InstancedBufferGeometry {
  const near = detail === "near";
  const l: Lists = { pos: [], nor: [], col: [], tint: [], limb: [] };
  const body = near ? 12 : 8;
  const limb = near ? 7 : 5;
  const add = (
    rings: readonly { at: P3; rx: number; rz: number }[],
    n: number,
    tint: number,
    joint: number = LIMB.none,
    cap: { start?: boolean; end?: boolean } = {}
  ) => skin(l, rings, n, W, tint, joint, cap);
  // The breeches' seat, the sash, and a loose shirt blousing over it.
  add(
    [
      { at: [0, 0.72, 0], rx: 0.15, rz: 0.19 },
      { at: [0, 0.94, 0], rx: 0.15, rz: 0.19 },
    ],
    body,
    piece(CLOTH.breeches),
    LIMB.none,
    { start: near }
  );
  add(
    [
      { at: [0, 0.9, 0], rx: 0.165, rz: 0.205 },
      { at: [0, 1.03, 0], rx: 0.165, rz: 0.205 },
    ],
    body,
    piece(CLOTH.accent)
  );
  add(
    [
      { at: [0, 1.0, 0], rx: 0.15, rz: 0.19 },
      { at: [0.01, 1.08, 0], rx: 0.18, rz: 0.215 },
      { at: [0.01, 1.32, 0], rx: 0.17, rz: 0.215 },
      { at: [0, 1.46, 0], rx: 0.09, rz: 0.13 },
    ],
    body,
    piece(CLOTH.shirt),
    LIMB.none,
    { end: true }
  );
  // The sash's loose end, at the left hip.
  add(
    [
      { at: [0.1, 0.98, -0.17], rx: 0.03, rz: 0.055 },
      { at: [0.11, 0.62, -0.2], rx: 0.02, rz: 0.075 },
    ],
    4,
    piece(CLOTH.accent),
    LIMB.legL
  );
  // A waistcoat, open at the front (the shader cuts it).
  add(
    [
      { at: [0, 0.93, 0], rx: 0.185, rz: 0.228 },
      { at: [0.01, 1.1, 0], rx: 0.195, rz: 0.232 },
      { at: [0.01, 1.32, 0], rx: 0.185, rz: 0.232 },
      { at: [0, 1.45, 0], rx: 0.11, rz: 0.155 },
    ],
    near ? 16 : 10,
    piece(CLOTH.vest, WORN.vest)
  );
  if (near)
    add(
      [
        { at: [0, 1.44, 0], rx: 0.055, rz: 0.055 },
        { at: [0.01, 1.56, 0], rx: 0.05, rz: 0.05 },
      ],
      6,
      piece(CLOTH.skin)
    );
  // The head (no face).
  add(
    ball([0.02, 1.64, 0], [0.12, 0.138, 0.11], -0.96, near ? 6 : 3),
    near ? 11 : 7,
    piece(CLOTH.skin)
  );
  // Bare: hair, tied back. With a hat, the tail shows under it.
  add(
    ball([-0.02, 1.672, 0], [0.13, 0.135, 0.124], -0.2, near ? 4 : 2),
    near ? 11 : 7,
    piece(CLOTH.hair, WORN.bare)
  );
  add(
    [
      { at: [-0.12, 1.66, 0], rx: 0.05, rz: 0.06 },
      { at: [-0.17, 1.52, 0], rx: 0.045, rz: 0.05 },
      { at: [-0.17, 1.36, 0], rx: 0.015, rz: 0.02 },
    ],
    5,
    piece(CLOTH.hair, WORN.crew)
  );
  // A headscarf: snug, with a band and two tails.
  add(
    ball([-0.008, 1.668, 0], [0.138, 0.142, 0.13], -0.12, near ? 4 : 3),
    near ? 11 : 7,
    piece(CLOTH.accent, WORN.scarf)
  );
  for (const s of [-1, 1])
    add(
      [
        { at: [-0.13, 1.66, s * 0.02], rx: 0.03, rz: 0.03 },
        { at: [-0.19, 1.54, s * 0.05], rx: 0.02, rz: 0.045 },
        { at: [-0.21, 1.42, s * 0.08], rx: 0.012, rz: 0.05 },
      ],
      4,
      piece(CLOTH.accent, WORN.scarf)
    );
  // A tricorne: its crown and its brim.
  add(
    ball([-0.01, 1.7, 0], [0.138, 0.15, 0.13], -0.05, near ? 4 : 2),
    near ? 11 : 7,
    piece(CLOTH.felt, WORN.tricorne)
  );
  tricorne(l, near ? 24 : 12);
  // A short beard on some of them.
  add(
    [
      { at: [0.07, 1.61, 0], rx: 0.075, rz: 0.098 },
      { at: [0.085, 1.55, 0], rx: 0.072, rz: 0.085 },
      { at: [0.1, 1.47, 0], rx: 0.03, rz: 0.035 },
    ],
    near ? 8 : 6,
    piece(CLOTH.hair, WORN.beard),
    LIMB.none,
    { end: true }
  );
  captain(l, near);
  for (const s of [-1, 1]) {
    const arm = s < 0 ? LIMB.armL : LIMB.armR;
    const leg = s < 0 ? LIMB.legL : LIMB.legR;
    const z = s * (SHOULDER[2] + 0.015);
    // Full sleeves, gathered at the wrist.
    add(
      [
        { at: [0, 1.44, z], rx: 0.07, rz: 0.066 },
        { at: [0, 1.12, z * 1.06], rx: 0.078, rz: 0.075 },
        { at: [0, 0.94, z * 1.1], rx: 0.085, rz: 0.08 },
        { at: [0, 0.9, z * 1.1], rx: 0.045, rz: 0.042 },
      ],
      limb,
      piece(CLOTH.shirt),
      arm,
      { start: near }
    );
    add(
      [
        { at: [0, 0.91, z * 1.1], rx: 0.045, rz: 0.042 },
        { at: [0, 0.8, z * 1.12], rx: 0.05, rz: 0.042 },
      ],
      limb,
      piece(CLOTH.skin),
      arm,
      { end: true }
    );
    const h = s * HIP[2];
    // Breeches, wide to below the knee; stockings; buckled shoes.
    add(
      [
        { at: [0, 0.9, h], rx: 0.105, rz: 0.098 },
        { at: [0, 0.44, h], rx: 0.1, rz: 0.092 },
      ],
      limb,
      piece(CLOTH.breeches),
      leg,
      { end: near }
    );
    add(
      [
        { at: [0, 0.5, h], rx: 0.1, rz: 0.092 },
        { at: [0, 0.38, h], rx: 0.085, rz: 0.08 },
      ],
      limb,
      piece(CLOTH.breeches),
      leg + 2,
      { end: true }
    );
    add(
      [
        { at: [0, 0.42, h], rx: 0.06, rz: 0.056 },
        { at: [0, 0.07, h], rx: 0.045, rz: 0.044 },
      ],
      limb,
      piece(CLOTH.stocking),
      leg + 2
    );
    add(
      [
        { at: [0.03, 0.1, h], rx: 0.085, rz: 0.055 },
        { at: [0.05, 0.0, h], rx: 0.13, rz: 0.06 },
      ],
      limb,
      piece(CLOTH.boot),
      leg + 2,
      { end: near, start: near }
    );
  }
  oar(l, near ? 6 : 3);
  return crewGeometry(l);
}

/** What only Blackbeard has on. */
function captain(l: Lists, near: boolean): void {
  const own = (cloth: number) => piece(cloth, WORN.captain);
  const n = near ? 12 : 8;
  // A huge beard, over his chest.
  skin(
    l,
    [
      { at: [0.055, 1.665, 0], rx: 0.09, rz: 0.118 },
      { at: [0.09, 1.57, 0], rx: 0.115, rz: 0.15 },
      { at: [0.13, 1.42, 0], rx: 0.115, rz: 0.17 },
      { at: [0.15, 1.24, 0], rx: 0.085, rz: 0.125 },
      { at: [0.16, 1.08, 0], rx: 0.03, rz: 0.04 },
    ],
    n,
    W,
    own(CLOTH.felt),
    LIMB.none,
    { end: true }
  );
  // Long black hair to his shoulders.
  skin(
    l,
    [
      { at: [-0.04, 1.72, 0], rx: 0.125, rz: 0.135 },
      { at: [-0.07, 1.56, 0], rx: 0.11, rz: 0.155 },
      { at: [-0.09, 1.4, 0], rx: 0.07, rz: 0.15 },
    ],
    n,
    W,
    own(CLOTH.felt),
    LIMB.none
  );
  for (const s of [-1, 1]) {
    const arm = s < 0 ? LIMB.armL : LIMB.armR;
    const leg = s < 0 ? LIMB.legL : LIMB.legR;
    const z = s * (SHOULDER[2] + 0.015);
    // The coat's sleeves, with wide red cuffs edged in gold.
    const sleeve = (
      a: number,
      b: number,
      r: number,
      r2: number,
      cloth: number
    ) =>
      skin(
        l,
        [
          { at: [0, a, z * (1 + (1.42 - a) * 0.2)], rx: r, rz: r },
          { at: [0, b, z * (1 + (1.42 - b) * 0.2)], rx: r2, rz: r2 },
        ],
        near ? 8 : 5,
        W,
        own(cloth),
        arm,
        { start: true }
      );
    sleeve(1.47, 0.98, 0.092, 0.09, CLOTH.vest);
    sleeve(1.1, 0.92, 0.105, 0.115, CLOTH.accent);
    sleeve(1.13, 1.09, 0.108, 0.108, CLOTH.trim);
    // Its skirts, flaring to the knee: they go with his legs.
    const h = s * HIP[2];
    skin(
      l,
      [
        { at: [0, 0.98, h * 0.9], rx: 0.18, rz: 0.14 },
        { at: [-0.03, 0.7, h * 1.25], rx: 0.2, rz: 0.16 },
        { at: [-0.05, 0.42, h * 1.6], rx: 0.235, rz: 0.185 },
      ],
      near ? 10 : 7,
      W,
      own(CLOTH.vest),
      leg
    );
    skin(
      l,
      [
        { at: [-0.05, 0.43, h * 1.6], rx: 0.24, rz: 0.19 },
        { at: [-0.05, 0.4, h * 1.6], rx: 0.242, rz: 0.192 },
      ],
      near ? 10 : 7,
      W,
      own(CLOTH.trim),
      leg
    );
    // Tall black boots.
    skin(
      l,
      [
        { at: [0, 0.46, h], rx: 0.1, rz: 0.095 },
        { at: [0, 0.07, h], rx: 0.07, rz: 0.065 },
      ],
      near ? 7 : 5,
      W,
      own(CLOTH.boot),
      leg + 2
    );
  }
}

const PARS = /* glsl */ `
// Hat (1 scarf, 2 tricorne, 3 bare), waistcoat, beard, 1 Blackbeard.
attribute vec4 iWear;
// Waistcoat or coat, and which breeches.
attribute vec4 iCloth;
varying vec4 vWear;
bool pirateWears(float worn) {
  bool cap = iWear.w > 0.5;
  if (worn < 0.5) return true;
  if (worn < 3.5) return abs(iWear.x - worn) < 0.5;
  if (worn < 4.5) return iWear.y > 0.5;
  if (worn < 5.5) return cap;
  if (worn < 6.5) return iWear.z > 0.5;
  return !cap;
}
`;

const POSITION = /* glsl */ `
{
  float worn = floor(aTint / 32.0);
  if (!pirateWears(worn)) transformed = iAt.xyz;
  // (Blackbeard's hat is a size bigger.)
  else if (iWear.w > 0.5 && abs(worn - 2.0) < 0.5) {
    vec3 big = vec3(0.0, 1.72, 0.0) + (position - vec3(0.0, 1.70, 0.0)) * vec3(1.42, 1.5, 1.42);
    transformed = crewPose(big, 1.0) * iAt.w + iAt.xyz;
  }
}
`;

const COLOR = /* glsl */ `
{
  float worn = floor(aTint / 32.0);
  float cloth = aTint - worn * 32.0;
  bool cap = iWear.w > 0.5;
  vec3 c = vColor.rgb;
  vec3 linen = vec3(0.66, 0.6, 0.47);
  if (cloth > 16.5) c = cap ? vec3(0.72, 0.42, 0.06) : vec3(0.55, 0.45, 0.26);
  else if (cloth > 15.5) c = cap ? vec3(0.012) : vec3(0.05, 0.034, 0.024);
  else if (cloth > 14.5) c = vec3(0.022, 0.016, 0.012);
  else if (cloth > 13.5) c = iCloth.w > 0.66 ? mix(vec3(0.72, 0.44, 0.3), vec3(0.16, 0.075, 0.04), iTone.x) : linen * 0.92;
  else if (cloth > 12.5) c = cap ? vec3(0.03, 0.026, 0.026)
    : iCloth.w < 0.33 ? vec3(0.4, 0.31, 0.18) : iCloth.w < 0.66 ? vec3(0.13, 0.07, 0.035) : vec3(0.045, 0.075, 0.16);
  else if (cloth > 11.5) c = iCloth.rgb;
  else if (cloth > 10.5) c = iCoat;
  else if (cloth > 9.5) c = linen;
  else if (cloth > 2.5) c = mix(vec3(0.3, 0.16, 0.06), vec3(0.018, 0.012, 0.01), iTone.y);
  else if (cloth > 1.5) c = mix(vec3(0.72, 0.44, 0.3), vec3(0.16, 0.075, 0.04), iTone.x);
  vColor.rgb = c;
  // 1: a shirt with stripes in the accent; 2: open down the front.
  float kind = cloth > 9.5 && cloth < 10.5 && iWear.y < -0.5 ? 1.0
    : cloth > 11.5 && cloth < 12.5 && aLimb < 0.5 ? (cap ? 3.0 : 2.0) : 0.0;
  vWear = vec4(position.xyz, kind);
  vStripe = iCoat;
}
`;

const FRAGMENT = /* glsl */ `
if (vWear.w > 1.5) {
  // (Blackbeard's coat, 3, is open wider, over a red waistcoat.)
  if (vWear.x > 0.0 && vWear.w > 2.5 && abs(vWear.z) < 0.13)
    diffuseColor.rgb = abs(vWear.z) > 0.112 || (abs(vWear.z) < 0.014 && fract(vWear.y * 14.0) < 0.45)
      ? vec3(0.72, 0.42, 0.06) : vec3(0.42, 0.02, 0.018);
  else if (vWear.x > 0.0 && vWear.w < 2.5 && abs(vWear.z) < 0.062) diffuseColor.rgb = vec3(0.66, 0.6, 0.47);
} else if (vWear.w > 0.5) {
  float s = vWear.y * 8.5;
  float w = fwidth(s);
  float band = smoothstep(0.5 - w, 0.5 + w + 1e-4, abs(fract(s) - 0.5) * 2.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, vStripe, mix(band, 0.5, clamp(w * 1.6 - 0.5, 0.0, 1.0)));
}
`;

/** Scarves, sashes and stripes. */
const ACCENTS: readonly RGB[] = [
  [0.55, 0.02, 0.018],
  [0.55, 0.02, 0.018],
  [0.025, 0.08, 0.32],
  [0.62, 0.31, 0.025],
  [0.02, 0.2, 0.17],
];
const VESTS: readonly RGB[] = [
  [0.14, 0.06, 0.022],
  [0.03, 0.05, 0.12],
  [0.24, 0.02, 0.022],
  [0.04, 0.09, 0.045],
];

export const PIRATES: Wardrobe = {
  key: "shipwreck-pirates",
  build: buildPirateGeometry,
  pars: PARS + "varying vec3 vStripe;\n",
  position: POSITION,
  color: COLOR,
  fragmentPars: "\nvarying vec4 vWear;\nvarying vec3 vStripe;\n",
  fragment: FRAGMENT,
  attributes: { iWear: 4, iCloth: 4 },
  dress(i: number, p: CrewPerson, set): void {
    const pick = (list: readonly RGB[], k: number): RGB =>
      list[Math.floor(hash(p.who, k) * list.length)];
    // (No lifejackets in 1718.)
    set.iGear.setZ(i, -1);
    if (p.captain) {
      set.iAt.setW(i, p.scale * 1.16);
      set.iTone.setXY(i, 0.12, 1);
      set.iCoat.setXYZ(i, 0.5, 0.018, 0.018);
      set.iCloth.setXYZW(i, 0.02, 0.021, 0.032, 0.5);
      set.iWear.setXYZW(i, 2, 1, 0, 1);
      return;
    }
    const a = pick(ACCENTS, 11);
    const v = pick(VESTS, 12);
    const hat = hash(p.who, 13);
    const top = hash(p.who, 14);
    set.iCoat.setXYZ(i, a[0], a[1], a[2]);
    set.iTone.setXY(i, hash(p.who, 101) * hash(p.who, 102), hash(p.who, 103));
    set.iCloth.setXYZW(i, v[0], v[1], v[2], hash(p.who, 15));
    set.iWear.setXYZW(
      i,
      hat < 0.44 ? 1 : hat < 0.84 ? 2 : 3,
      // A waistcoat, a striped shirt, or a plain one.
      top < 0.4 ? 1 : top < 0.82 ? -1 : 0,
      hash(p.who, 16) < 0.35 ? 1 : 0,
      0
    );
  },
};

/** What her people wear: the Queen Anne's Revenge's are pirates. */
export function wardrobeOf(ship: string): Wardrobe | undefined {
  return ship === "revenge" ? PIRATES : undefined;
}
