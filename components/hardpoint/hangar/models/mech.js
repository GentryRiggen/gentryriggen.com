// The Walkers' metal and frame. Built live in the Hangar (0.42.0) and for
// every rendered picture by scripts/hardpoint-art.
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
const V2 = (p) => new THREE.Vector2(p[0], p[1]);
export function plate(pts, depth, bevel = 0.07) {
  const s = new THREE.Shape(pts.map(V2));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.01, depth - 2 * bevel),
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    steps: 1,
  });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  // Smooth over the bevel, crisp where the outline turns (0.66.0).
  return toCreasedNormals(g, 0.7);
}
/** An armour plate with one wide, rounded bevel that catches the light. */
export function facet(pts, depth, b = 0.26) {
  const n = pts.length,
    c = pts.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  const xs = pts.map((p) => Math.abs(p[0] - c[0])),
    ys = pts.map((p) => Math.abs(p[1] - c[1])),
    kx = 1 - b / Math.max(...xs),
    ky = 1 - b / Math.max(...ys);
  const s = new THREE.Shape(
    pts.map(
      ([x, y]) =>
        new THREE.Vector2(c[0] + (x - c[0]) * kx, c[1] + (y - c[1]) * ky)
    )
  );
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.01, depth - 2 * b),
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    steps: 1,
  });
  g.translate(0, 0, -(depth - 2 * b) / 2);
  return toCreasedNormals(g, 0.7);
}
/** Worn metal: panel seams, bolts and scuffs, as a height and gloss map. */
let wear = null;
export function wornMetal() {
  if (wear) return wear;
  const N = 1024,
    make = () => {
      const c = document.createElement("canvas");
      c.width = c.height = N;
      return [c, c.getContext("2d")];
    };
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [hc, h] = make(),
    [rc, r] = make();
  h.fillStyle = "#b4b4b4";
  h.fillRect(0, 0, N, N);
  r.fillStyle = "#b0b0b0";
  r.fillRect(0, 0, N, N);
  const cut = (x, y, w, t, d) => {
    if (d > 0 && rnd() < 0.86) {
      const k = 0.3 + rnd() * 0.4;
      if (w > t) {
        cut(x, y, w * k, t, d - 1);
        cut(x + w * k, y, w * (1 - k), t, d - 1);
      } else {
        cut(x, y, w, t * k, d - 1);
        cut(x, y + t * k, w, t * (1 - k), d - 1);
      }
      return;
    }
    const v = 165 + rnd() * 40;
    h.fillStyle = `rgb(${v},${v},${v})`;
    h.fillRect(x, y, w, t);
    h.strokeStyle = "#1c1c1c";
    h.lineWidth = 5;
    h.strokeRect(x, y, w, t);
    const q = 130 + rnd() * 110;
    r.fillStyle = `rgb(${q},${q},${q})`;
    r.fillRect(x, y, w, t);
    if (w > 70 && t > 70)
      for (const [a, b] of [
        [14, 14],
        [w - 14, 14],
        [14, t - 14],
        [w - 14, t - 14],
      ]) {
        h.fillStyle = "#4a4a4a";
        h.beginPath();
        h.arc(x + a, y + b, 4.5, 0, 7);
        h.fill();
      }
    if (w > 110 && t > 90 && rnd() < 0.35) {
      h.fillStyle = "#3a3a3a";
      for (let i = 0; i < 4; i++)
        h.fillRect(x + w * 0.3, y + t * 0.35 + i * 12, w * 0.4, 5);
    }
  };
  cut(0, 0, N, N, 5);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * N,
      y = rnd() * N,
      a = rnd() * 6.3,
      l = 6 + rnd() * 50;
    r.strokeStyle = `rgba(255,255,255,${0.1 + rnd() * 0.35})`;
    r.lineWidth = 0.8 + rnd() * 1.4;
    r.beginPath();
    r.moveTo(x, y);
    r.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    r.stroke();
  }
  const tex = (c) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.repeat.set(0.3, 0.3);
    return t;
  };
  return (wear = { bumpMap: tex(hc), roughnessMap: tex(rc) });
}
/** Rust: orange blooms and runs over what's left of the paint. */
let rustMap = null;
export function rust() {
  if (rustMap) return rustMap;
  const N = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d");
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = "#4a3a33";
  x.fillRect(0, 0, N, N);
  const TONES = ["122,56,22", "92,40,18", "160,82,30", "38,30,28", "66,72,80"];
  for (let i = 0; i < 900; i++) {
    const [px, py] = [rnd() * N, rnd() * N];
    const r = 8 + rnd() * rnd() * 130;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const t = TONES[Math.floor(rnd() * TONES.length)];
    g.addColorStop(0, `rgba(${t},${0.35 + rnd() * 0.5})`);
    g.addColorStop(0.7, `rgba(${t},.25)`);
    g.addColorStop(1, `rgba(${t},0)`);
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(${rnd() < 0.5 ? "150,74,26" : "20,14,12"},${0.15 + rnd() * 0.3})`;
    x.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 5, 40 + rnd() * 190);
  }
  rustMap = new THREE.CanvasTexture(c);
  rustMap.colorSpace = THREE.SRGBColorSpace;
  rustMap.wrapS = rustMap.wrapT = THREE.RepeatWrapping;
  rustMap.repeat.set(0.22, 0.22);
  return rustMap;
}
export function mats(o) {
  const W = o.isWorn ? { ...wornMetal(), bumpScale: 1.4 } : {};
  const neon = new THREE.Color(o.neon),
    E = o.env ? { envMap: o.env, envMapIntensity: o.envI ?? 1 } : {};
  return {
    armour: new THREE.MeshPhysicalMaterial({
      name: "armour",
      color: o.armour ?? 0x0c0d11,
      metalness: o.metal ?? 0.75,
      roughness: o.rough ?? 0.3,
      clearcoat: o.coat ?? 1,
      clearcoatRoughness: 0.12,
      ...W,
      ...E,
    }),
    plate2: new THREE.MeshPhysicalMaterial({
      name: "plate2",
      color: o.second ?? 0x17191f,
      metalness: 0.85,
      roughness: 0.38,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      ...W,
      ...E,
    }),
    frame: new THREE.MeshStandardMaterial({
      name: "frame",
      color: 0x08090b,
      metalness: 0.7,
      roughness: 0.55,
      ...E,
    }),
    chrome: new THREE.MeshStandardMaterial({
      name: "chrome",
      color: 0x4c525c,
      metalness: 1,
      roughness: 0.24,
      ...E,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      name: "glass",
      color: 0x07090d,
      metalness: 0.4,
      roughness: 0.04,
      clearcoat: 1,
      ...E,
    }),
    neon: new THREE.MeshBasicMaterial({
      name: "neon",
      color: neon.clone().multiplyScalar(o.gain ?? 2.6),
      toneMapped: false,
    }),
    hot: new THREE.MeshBasicMaterial({
      name: "hot",
      color: new THREE.Color(0xffffff)
        .lerp(neon, 0.35)
        .multiplyScalar(o.gain ? o.gain * 1.1 : 3),
      toneMapped: false,
    }),
  };
}
/**
 * A smooth ceramic pod turned on a lathe: `profile` is [radius, y] pairs,
 * smoothed; `sx` and `sz` squash it. Closed at both ends.
 */
export function pod(profile, { sx = 1, sz = 1, n = 28, steps = 18 } = {}) {
  const pts = [...profile].sort((a, b) => a[1] - b[1]);
  const curve = new THREE.SplineCurve(
    pts.map(([r, y]) => new THREE.Vector2(r, y))
  );
  const line = curve.getPoints(steps);
  line.unshift(new THREE.Vector2(0, pts[0][1]));
  line.push(new THREE.Vector2(0, pts[pts.length - 1][1]));
  const g = new THREE.LatheGeometry(
    line.map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)),
    n
  );
  g.scale(sx, 1, sz);
  g.computeVertexNormals();
  return g;
}

/** An egg of radius r, squashed by [x, y, z]. */
const egg = (r, s = [1, 1, 1], n = 28) => {
  const g = new THREE.SphereGeometry(r, n, Math.round(n * 0.6));
  g.scale(...s);
  return g;
};

/**
 * A Walker (0.66.0): tall and slim, smooth ceramic shells over a dark
 * frame that shows at every joint, a smoked-glass cockpit and thin seams
 * of light. About 14 tall on y = 0, facing +z. The joints sit where
 * models/rig.js expects them (hips 6.4, knees 4.2, ankles 0.85, shoulders
 * 9, head 10.95), so poses, trophies and films still fit.
 */
export function buildWalker(o) {
  const m = mats(o),
    g = new THREE.Group(),
    kind = o.kind ?? "you";
  const add = (
    geo,
    mat,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    parent = g
  ) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(x, y, z);
    k.rotation.set(rx, ry, rz);
    k.castShadow = k.receiveShadow = true;
    parent.add(k);
    return k;
  };
  const cyl = (r1, r2, h, n = 20) => new THREE.CylinderGeometry(r1, r2, h, n);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const ring = (r, t, n = 40) => new THREE.TorusGeometry(r, t, 8, n);
  const mir = (pts, s) =>
    s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
  /** A strut from a to b, on `parent`. */
  const rod = (a, b, r, mat, parent = g, n = 10) => {
    const A = new THREE.Vector3(...a);
    const d = new THREE.Vector3(...b).sub(A);
    const k = add(cyl(r, r, d.length(), n), mat, 0, 0, 0, 0, 0, 0, parent);
    k.position.copy(A).addScaledVector(d, 0.5);
    k.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      d.clone().normalize()
    );
    return k;
  };

  // The core of it: a dark spine and hips, seen between the shells.
  add(cyl(0.42, 0.5, 1.4, 20), m.frame, 0, 7.45, -0.05);
  [-0.6, 0.6].forEach((x) =>
    rod([x, 6.9, 0.25], [x * 0.75, 8.1, 0.2], 0.07, m.chrome)
  );
  [0, 1, 2].forEach((i) =>
    add(
      new THREE.TorusGeometry(0.47 - i * 0.02, 0.05, 8, 28),
      m.frame,
      0,
      7.05 + i * 0.32,
      -0.05,
      Math.PI / 2
    )
  );
  // Pelvis: a narrow ceramic girdle over the frame.
  add(
    pod(
      [
        [0.5, 6.1],
        [1.05, 6.45],
        [1.12, 6.75],
        [0.9, 7.0],
      ],
      { sz: 0.78 }
    ),
    m.armour,
    0,
    0,
    0
  );
  add(ring(0.98, 0.025), m.neon, 0, 6.62, 0, Math.PI / 2).scale.set(
    1.08,
    0.8,
    1
  );
  add(
    plate(
      [
        [-0.34, 6.9],
        [0.34, 6.9],
        [0.26, 6.1],
        [0, 5.8],
        [-0.26, 6.1],
      ],
      0.3,
      0.08
    ),
    m.plate2,
    0,
    0,
    0.78,
    0.1
  );

  // Torso: a tapered ceramic shell, broad at the chest, narrow at the waist.
  add(
    pod(
      [
        [0.5, 7.85],
        [0.7, 8.35],
        [1.12, 9.2],
        [1.4, 9.95],
        [1.2, 10.38],
        [0.5, 10.58],
      ],
      { sz: 0.58 }
    ),
    m.armour,
    0,
    0,
    0.05
  );
  // Chest plates, left and right, a hair proud of the shell.
  for (const s of [1, -1]) {
    add(
      plate(
        mir(
          [
            [0.1, 10.3],
            [1.15, 10.42],
            [1.42, 9.95],
            [1.05, 9.3],
            [0.14, 9.45],
          ],
          s
        ),
        0.22,
        0.07
      ),
      m.armour,
      s * 0.02,
      0,
      0.74,
      -0.14,
      s * 0.36,
      0
    );
    // A seam of light under each plate.
    add(
      box(0.9, 0.028, 0.03),
      m.neon,
      s * 0.66,
      9.28,
      0.95,
      0,
      s * 0.32,
      s * 0.18
    );
    // Side ribs: dark frame showing through.
    [0, 1, 2].forEach((i) =>
      add(
        box(0.06, 0.16, 0.9),
        m.frame,
        s * (1.27 - i * 0.12),
        8.75 - i * 0.24,
        0.02
      )
    );
  }
  // The core light, low on the chest.
  add(cyl(0.26, 0.26, 0.2, 32), m.frame, 0, 8.86, 0.92, Math.PI / 2);
  add(new THREE.TorusGeometry(0.18, 0.03, 12, 40), m.neon, 0, 8.86, 1.03);
  add(egg(0.1, [1, 1, 0.5], 16), m.hot, 0, 8.86, 1.0);
  // Collar: the neck ring the cockpit sits in.
  add(cyl(0.5, 0.62, 0.3, 28), m.frame, 0, 10.55, 0.2);
  add(ring(0.56, 0.025), m.neon, 0, 10.62, 0.2, Math.PI / 2);

  // The cockpit: a compact ceramic cowl with a smoked-glass canopy.
  const head = new THREE.Group();
  head.position.set(0, 10.95, 0.35);
  g.add(head);
  const H = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
    add(geo, mat, x, y, z, rx, ry, rz, head);
  if (o.head) o.head(head);
  else {
    H(
      pod(
        [
          [0.36, -0.3],
          [0.58, 0.05],
          [0.6, 0.35],
          [0.42, 0.62],
          [0.12, 0.74],
        ],
        { sz: 1.22 }
      ),
      m.armour,
      0,
      0,
      -0.05
    );
    // The canopy, a dark glass visor wrapped round the front.
    H(
      new THREE.SphereGeometry(0.6, 40, 20, -1.15, 2.3, 1.25, 0.62),
      m.glass,
      0,
      0.28,
      0.05
    ).scale.set(1, 0.85, 1.25);
    // A thin line of light under the glass.
    H(
      new THREE.TorusGeometry(0.62, 0.018, 6, 48, 2.0),
      m.neon,
      0,
      0.04,
      0.04,
      Math.PI / 2,
      0,
      Math.PI / 2 - 1.0
    ).scale.set(1, 1.26, 1);
    // A blade of a crest, swept back.
    H(
      plate(
        [
          [0.55, 0.4],
          [-0.65, 0.62],
          [-0.95, 0.95],
          [0.3, 0.68],
        ].map(([z, y]) => [-z, y]),
        0.07,
        0.025
      ),
      m.plate2,
      0,
      0.1,
      -0.1,
      0,
      Math.PI / 2,
      0
    );
  }

  // The limbs, for models/rig.js.
  const limbs = [];
  for (const s of [1, -1]) {
    const big = kind === "rival" && s < 0 ? 1.12 : 1;
    // Shoulder: a ball joint under a smooth ceramic cap.
    const sh = new THREE.Group();
    sh.visible = o.missing !== s;
    g.add(sh);
    const S = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
      add(geo, mat, x, y, z, rx, ry, rz, sh);
    S(egg(0.38), m.frame, s * 2.6, 9.1, 0);
    S(cyl(0.26, 0.3, 0.9, 16), m.frame, s * 2.0, 9.75, 0, 0, 0, Math.PI / 2);
    S(
      egg(0.85 * big, [1.15, 0.55, 0.95]),
      m.armour,
      s * 2.5,
      9.95,
      0,
      0,
      0,
      -s * 0.24
    );
    // A blade along the top of the shoulder, swept back.
    S(
      plate(
        [
          [0.9, -0.05],
          [-0.7, 0.05],
          [-1.25, 0.32],
          [0.5, 0.14],
        ].map(([z, y]) => [-z, y]),
        0.09,
        0.03
      ),
      m.plate2,
      s * 2.6,
      10.42,
      0.05,
      0,
      Math.PI / 2,
      -s * 0.26
    );
    S(
      new THREE.TorusGeometry(0.86 * big, 0.022, 6, 48, Math.PI),
      m.neon,
      s * 2.52,
      9.68,
      0,
      Math.PI / 2,
      0,
      0
    ).scale.set(1.08, 0.95, 1);
    if (o.spikes ?? kind === "rival")
      [0, 1].forEach((i) =>
        S(
          new THREE.ConeGeometry(0.09, 1.1, 10),
          m.chrome,
          s * (2.3 + i * 0.55),
          10.75 - i * 0.12,
          -0.15,
          -0.3,
          0,
          -s * (0.35 + i * 0.25)
        )
      );

    // Arm: a slim frame bone in ceramic sleeves.
    const arm = new THREE.Group();
    arm.visible = o.missing !== s;
    arm.position.set(s * 2.62, 9, 0);
    arm.rotation.z = s * 0.06;
    g.add(arm);
    limbs.push({ kind: "arm", s, g: arm });
    const A = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
      add(geo, mat, x, y, z, rx, ry, rz, arm);
    A(cyl(0.2, 0.2, 1.6, 14), m.frame, 0, -0.85, 0);
    A(
      pod(
        [
          [0.24, -0.4],
          [0.34, -0.75],
          [0.3, -1.35],
          [0.22, -1.55],
        ],
        { sz: 1.05 }
      ),
      m.plate2
    );
    A(cyl(0.05, 0.05, 1.2, 8), m.chrome, s * 0.32, -1.15, -0.2);
    // Elbow: bare frame.
    A(cyl(0.3, 0.3, 0.55, 20), m.frame, 0, -1.85, 0, 0, 0, Math.PI / 2);
    A(egg(0.17, [1, 1, 1], 16), m.chrome, s * 0.3, -1.85, 0);
    // Forearm: a long tapered shell, a seam of light down the front.
    A(
      pod(
        [
          [0.26, -2.05],
          [0.46, -2.5],
          [0.48, -2.9],
          [0.38, -3.8],
          [0.3, -4.35],
        ],
        { sx: 0.92, sz: 1.2 }
      ),
      m.armour
    );
    A(box(0.03, 1.3, 0.03), m.neon, 0, -3.15, 0.57, -0.05);
    const gun = kind === "rival" ? s > 0 : s < 0;
    if (gun) {
      // An emitter: two slim barrels, lit at the muzzle.
      A(
        pod(
          [
            [0.32, -4.25],
            [0.4, -4.5],
            [0.34, -4.95],
          ],
          { sz: 1.3 }
        ),
        m.frame,
        0,
        0,
        0.1
      );
      [-0.15, 0.15].forEach((x) => {
        A(cyl(0.09, 0.11, 1.5, 16), m.chrome, x, -5.45, 0.18);
        A(ring(0.1, 0.025, 24), m.neon, x, -6.18, 0.18, Math.PI / 2);
        A(cyl(0.06, 0.06, 0.04, 12), m.hot, x, -6.2, 0.18);
      });
    } else {
      // A hand: a narrow palm and long jointed fingers.
      A(box(0.5, 0.42, 0.34), m.frame, 0, -4.6, 0.12);
      [-0.18, -0.06, 0.06, 0.18].forEach((x, i) => {
        A(box(0.09, 0.42, 0.11), m.plate2, x, -5.0, 0.2, 0.18);
        A(box(0.08, 0.34, 0.1), m.frame, x, -5.35, 0.3, -0.25 + i * 0.03);
      });
      A(box(0.1, 0.36, 0.12), m.plate2, s * 0.3, -4.75, 0.3, 0.4, 0, s * 0.4);
    }

    // Leg: long and lean, the frame bare at hip, knee and ankle.
    const leg = new THREE.Group();
    leg.position.set(s * 0.98, 6.4, 0);
    leg.rotation.z = s * 0.06;
    g.add(leg);
    limbs.push({ kind: "leg", s, g: leg });
    const L = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
      add(geo, mat, x, y, z, rx, ry, rz, leg);
    L(egg(0.4), m.frame, 0, 0, 0);
    // Thigh.
    L(
      pod(
        [
          [0.34, -0.15],
          [0.52, -0.55],
          [0.47, -1.4],
          [0.32, -1.95],
        ],
        { sx: 0.9, sz: 1.12 }
      ),
      m.armour,
      s * 0.04,
      0,
      0.03
    );
    L(box(0.028, 1.0, 0.03), m.neon, s * 0.3, -0.95, 0.46, 0, 0, -s * 0.1);
    // Knee: a frame drum and a small ceramic cap.
    L(cyl(0.3, 0.3, 0.62, 24), m.frame, 0, -2.2, 0, 0, 0, Math.PI / 2);
    L(egg(0.26, [0.9, 1.2, 0.6]), m.plate2, 0, -2.15, 0.3, -0.1);
    // Shin: long, with a calf, and twin pistons behind.
    L(
      pod(
        [
          [0.28, -2.45],
          [0.46, -2.95],
          [0.42, -3.7],
          [0.27, -4.9],
          [0.2, -5.3],
        ],
        { sx: 0.88, sz: 1.22 }
      ),
      m.armour,
      0,
      0,
      0
    );
    // A shin blade down the front.
    L(
      pod(
        [
          [0.08, -2.55],
          [0.26, -2.9],
          [0.2, -4.6],
          [0.06, -5.05],
        ],
        { sx: 1, sz: 0.45 }
      ),
      m.plate2,
      0,
      0,
      0.5
    );
    L(box(0.026, 1.4, 0.026), m.neon, 0, -3.75, 0.58, 0.03);
    L(cyl(0.06, 0.06, 2.4, 8), m.chrome, 0.16, -3.6, -0.5, 0.06);
    L(cyl(0.06, 0.06, 2.4, 8), m.chrome, -0.16, -3.6, -0.5, 0.06);
    // Ankle and foot: a narrow, pointed foot with a heel spur.
    L(egg(0.24), m.frame, 0, -5.55, 0);
    L(
      pod(
        [
          [0.05, -1.0],
          [0.4, -0.6],
          [0.44, 0.4],
          [0.28, 1.25],
          [0.05, 1.55],
        ],
        { sz: 0.55, n: 24 }
      ).rotateX(Math.PI / 2),
      m.armour,
      0,
      -6.05,
      0.35
    ).scale.set(1, 1, 1);
    L(box(0.62, 0.12, 2.6), m.frame, 0, -6.28, 0.35);
    L(box(0.026, 0.026, 1.4), m.neon, s * 0.36, -6.1, 0.6);

    // Back: swept fins, or a pair of thrusters.
    const back =
      o.missing === s
        ? "none"
        : (o.back ?? (kind === "rival" ? "stacks" : "fins"));
    if (back === "stacks")
      [0, 1].forEach((i) => {
        add(
          pod(
            [
              [0.14, -1.5],
              [0.24, -1.1],
              [0.22, 1.2],
              [0.17, 1.6],
            ],
            { n: 20 }
          ),
          m.armour,
          s * (0.85 + i * 0.45),
          11.4 - i * 0.35,
          -1.2,
          -0.22,
          0,
          -s * 0.18
        );
        add(
          ring(0.17, 0.03, 24),
          m.neon,
          s * (0.85 + i * 0.45) + s * 0.29,
          12.95 - i * 0.35,
          -1.55,
          Math.PI / 2 - 0.22,
          0,
          -s * 0.18
        );
      });
    else if (back === "fins") {
      add(
        plate(
          mir(
            [
              [0.7, 9.4],
              [1.15, 9.5],
              [2.45, 13.2],
              [2.25, 13.45],
              [1.0, 11.2],
            ],
            s
          ),
          0.12,
          0.04
        ),
        m.armour,
        0,
        0,
        -1.2,
        0,
        -s * 0.3,
        0
      );
      add(
        box(0.025, 3.4, 0.03),
        m.neon,
        s * 1.72,
        11.4,
        -1.15,
        0,
        -s * 0.3,
        -s * 0.34
      );
    }
  }
  // The back pack: a slim reactor, what you see of your Walker in battle.
  add(
    pod(
      [
        [0.4, 7.7],
        [0.85, 8.3],
        [0.92, 9.4],
        [0.7, 10.1],
        [0.3, 10.3],
      ],
      { sx: 1.25, sz: 0.62 }
    ),
    m.armour,
    0,
    0,
    -1.0
  );
  add(box(0.05, 1.8, 0.05), m.neon, 0, 9.05, -1.6);
  [0, 1, 2, 3].forEach((i) =>
    add(box(0.5, 0.06, 0.08), m.frame, 0, 8.4 + i * 0.36, -1.56)
  );
  for (const s of [1, -1]) {
    add(cyl(0.22, 0.32, 0.6, 20), m.frame, s * 0.62, 7.95, -1.45, 0.5);
    add(ring(0.24, 0.035, 28), m.neon, s * 0.62, 7.7, -1.6, Math.PI / 2 + 0.5);
  }
  g.userData = { m, head, limbs };
  return g;
}
/** A pilot about 1.9 units tall, facing +z. `pose`: run phase in radians, or null to stand. */
export function buildPilot(o) {
  const m = mats({ ...o, gain: 3 }),
    g = new THREE.Group();
  const suit = new THREE.MeshPhysicalMaterial({
    color: 0x0a0b0e,
    roughness: 0.42,
    metalness: 0.2,
    clearcoat: 0.7,
    clearcoatRoughness: 0.25,
    ...(o.env ? { envMap: o.env } : {}),
  });
  const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 6, 14);
  const put = (geo, mat, x, y, z, p = g) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(x, y, z);
    k.castShadow = true;
    p.add(k);
    return k;
  };
  const torso = put(cap(0.2, 0.36), suit, 0, 1.22, 0);
  torso.scale.set(1.15, 1, 0.8);
  put(new THREE.BoxGeometry(0.34, 0.4, 0.16), m.plate2, 0, 1.3, -0.2);
  put(new THREE.SphereGeometry(0.17, 24, 18), m.armour, 0, 1.75, 0.02);
  const v = put(
    new THREE.SphereGeometry(0.173, 24, 12, 0.55, Math.PI - 1.1, 1.25, 0.42),
    m.neon,
    0,
    1.75,
    0.025
  );
  const limb = (x, y, len, r) => {
    const a = new THREE.Group();
    a.position.set(x, y, 0);
    g.add(a);
    put(cap(r, len * 0.36), suit, 0, -len * 0.25, 0, a);
    const b = new THREE.Group();
    b.position.y = -len * 0.5;
    a.add(b);
    put(cap(r * 0.85, len * 0.36), suit, 0, -len * 0.25, 0, b);
    return { a, b };
  };
  const j = {
    lA: limb(-0.28, 1.42, 0.68, 0.075),
    rA: limb(0.28, 1.42, 0.68, 0.075),
    lL: limb(-0.12, 0.92, 0.9, 0.105),
    rL: limb(0.12, 0.92, 0.9, 0.105),
  };
  [-1, 1].forEach((s) =>
    put(new THREE.BoxGeometry(0.025, 0.4, 0.02), m.neon, s * 0.15, 1.28, 0.165)
  );
  g.userData.pose = (p) => {
    const k = p === null ? 0 : 1,
      s = Math.sin(p ?? 0);
    j.lL.a.rotation.x = -s * 0.95 * k;
    j.rL.a.rotation.x = s * 0.95 * k;
    j.lL.b.rotation.x = k * (0.5 + 0.7 * Math.max(0, -Math.cos(p ?? 0)));
    j.rL.b.rotation.x = k * (0.5 + 0.7 * Math.max(0, Math.cos(p ?? 0)));
    j.lA.a.rotation.x = s * 0.9 * k;
    j.rA.a.rotation.x = -s * 0.9 * k;
    j.lA.b.rotation.x = j.rA.b.rotation.x = -1.2 * k;
    g.rotation.x = 0.16 * k;
    if (!k) {
      j.lA.a.rotation.z = -0.14;
      j.rA.a.rotation.z = 0.14;
    }
  };
  g.userData.pose(null);
  return g;
}
