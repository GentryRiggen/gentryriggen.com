// The Walkers' metal and frame. Built live in the Hangar (0.42.0) and for
// every rendered picture by scripts/hardpoint-art.
import * as THREE from "three";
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
  return g;
}
/** A faceted armour plate: one wide flat chamfer that catches the light. */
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
    bevelSegments: 1,
    steps: 1,
  });
  g.translate(0, 0, -(depth - 2 * b) / 2);
  return g;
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
  const cyl = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const mir = (pts, s) =>
    s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
  // torso
  add(
    plate(
      [
        [-1.6, 10.3],
        [1.6, 10.3],
        [1.95, 9.6],
        [1.2, 8.2],
        [0.7, 7.7],
        [-0.7, 7.7],
        [-1.2, 8.2],
        [-1.95, 9.6],
      ],
      1.7,
      0.16
    ),
    m.frame
  );
  for (const s of [1, -1]) {
    add(
      facet(
        mir(
          [
            [0.1, 10.2],
            [1.6, 10.42],
            [2.25, 9.85],
            [1.95, 9.15],
            [0.95, 8.7],
            [0.1, 9.0],
          ],
          s
        ),
        0.9,
        0.24
      ),
      m.armour,
      s * 0.06,
      0,
      0.98,
      -0.16,
      s * 0.4,
      0
    );
    add(
      plate(
        mir(
          [
            [0.55, 9.95],
            [1.4, 10.08],
            [1.7, 9.8],
            [1.3, 9.45],
            [0.55, 9.36],
          ],
          s
        ),
        0.12,
        0.03
      ),
      m.plate2,
      s * 0.1,
      0,
      1.4,
      -0.16,
      s * 0.4,
      0
    );
    add(
      plate(
        mir(
          [
            [0.3, 8.72],
            [1.5, 8.95],
            [1.75, 8.7],
            [1.2, 8.05],
            [0.42, 7.85],
          ],
          s
        ),
        0.5,
        0.1
      ),
      m.armour,
      0,
      0,
      0.82,
      0.12,
      s * 0.35,
      0
    );
    add(
      plate(
        mir(
          [
            [1.3, 9.2],
            [2.15, 9.4],
            [1.75, 8.3],
            [1.05, 7.75],
          ],
          s
        ),
        1.5,
        0.1
      ),
      m.plate2,
      0,
      0,
      -0.15
    );
    add(
      plate(
        mir(
          [
            [0.62, 10.1],
            [1.8, 10.25],
            [1.4, 10.8],
            [0.75, 11.2],
          ],
          s
        ),
        1.3,
        0.1
      ),
      m.armour,
      0,
      0,
      -0.3
    );
    add(
      cyl(0.08, 0.08, 1.5, 12),
      m.chrome,
      s * 0.85,
      7.5,
      0.35,
      0,
      0,
      s * 0.25
    );
    add(cyl(0.15, 0.15, 0.7, 12), m.frame, s * 0.95, 7.9, 0.35, 0, 0, s * 0.25);
    add(
      box(1.1, 0.03, 0.04),
      m.neon,
      s * 0.98,
      8.83,
      1.16,
      0,
      s * 0.4,
      s * 0.2
    );
    [0, 1, 2].forEach((i) =>
      add(
        box(0.42, 0.035, 0.05),
        m.frame,
        s * 1.0,
        9.9 - i * 0.1,
        1.5 - 0.02 * i,
        0,
        s * 0.4,
        s * 0.1
      )
    );
  }
  // abs
  [0, 1, 2].forEach((i) =>
    add(
      plate(
        [
          [-0.72 + i * 0.07, 7.95 - i * 0.33],
          [0.72 - i * 0.07, 7.95 - i * 0.33],
          [0.64 - i * 0.07, 7.68 - i * 0.33],
          [-0.64 + i * 0.07, 7.68 - i * 0.33],
        ],
        1.5 - i * 0.12,
        0.05
      ),
      m.plate2,
      0,
      0,
      0.12
    )
  );
  add(cyl(0.62, 0.7, 1.1, 20), m.frame, 0, 7.3, 0);
  // core
  add(cyl(0.3, 0.3, 0.3, 32), m.frame, 0, 8.86, 1.4, Math.PI / 2);
  add(new THREE.TorusGeometry(0.2, 0.025, 12, 40), m.neon, 0, 8.86, 1.57);
  // pelvis
  add(
    plate(
      [
        [-1.1, 7.0],
        [1.1, 7.0],
        [1.45, 6.5],
        [0.5, 5.85],
        [-0.5, 5.85],
        [-1.45, 6.5],
      ],
      1.5,
      0.12
    ),
    m.frame
  );
  add(
    plate(
      [
        [-0.5, 7.0],
        [0.5, 7.0],
        [0.42, 6.1],
        [0, 5.65],
        [-0.42, 6.1],
      ],
      0.4,
      0.08
    ),
    m.armour,
    0,
    0,
    0.85,
    0.08
  );
  // head
  const head = new THREE.Group();
  head.position.set(0, 10.95, 0.35);
  g.add(head);
  const H = (...a) => add(...a, head);
  if (o.head) o.head(head);
  else if (kind === "rival") {
    H(
      plate(
        [
          [-0.5, -0.65],
          [-0.78, 0.05],
          [-0.62, 0.55],
          [0.62, 0.55],
          [0.78, 0.05],
          [0.5, -0.65],
          [0.28, -0.85],
          [-0.28, -0.85],
        ],
        1.25,
        0.13
      ),
      m.armour,
      0,
      0,
      0,
      0.12,
      0,
      0
    );
    for (const s of [1, -1]) {
      H(
        plate(
          mir(
            [
              [0.12, 0.02],
              [0.66, 0.2],
              [0.6, 0.02],
              [0.18, -0.1],
            ],
            s
          ),
          0.08,
          0.015
        ),
        m.hot,
        0,
        0.02,
        0.7,
        0.12,
        0,
        0
      );
      H(
        plate(
          mir(
            [
              [0.05, 0.22],
              [0.8, 0.44],
              [0.74, 0.2],
              [0.1, 0.02],
            ],
            s
          ),
          0.3,
          0.05
        ),
        m.plate2,
        0,
        0.06,
        0.62,
        0.12,
        0,
        0
      );
    }
    [-0.3, -0.15, 0, 0.15, 0.3].forEach((x) =>
      H(box(0.05, 0.4, 0.12), m.chrome, x, -0.42, 0.66, 0.12, 0, 0)
    );
  } else {
    H(
      plate(
        [
          [-0.4, -0.7],
          [-0.66, 0.0],
          [-0.5, 0.52],
          [-0.2, 0.7],
          [0.2, 0.7],
          [0.5, 0.52],
          [0.66, 0.0],
          [0.4, -0.7],
          [0, -0.85],
        ],
        1.2,
        0.14
      ),
      m.armour,
      0,
      0,
      0,
      0.08,
      0,
      0
    );
    H(
      plate(
        [
          [-0.6, 0.12],
          [0, -0.04],
          [0.6, 0.12],
          [0.55, -0.02],
          [0, -0.17],
          [-0.55, -0.02],
        ],
        0.1,
        0.015
      ),
      m.hot,
      0,
      0,
      0.67,
      0.06,
      0,
      0
    );
    H(
      plate(
        [
          [-0.62, 0.36],
          [0, 0.18],
          [0.62, 0.36],
          [0.6, 0.18],
          [0, 0.0],
          [-0.6, 0.18],
        ],
        0.3,
        0.05
      ),
      m.plate2,
      0,
      0.06,
      0.62,
      0.06,
      0,
      0
    );
    H(
      plate(
        [
          [0.5, -0.1],
          [0.85, 0.75],
          [0.6, 1.35],
          [0.2, 0.6],
        ]
          .map(([z, y]) => [-z, y])
          .reverse(),
        0.1,
        0.03
      ),
      m.armour,
      0,
      0.05,
      0,
      0,
      Math.PI / 2,
      0
    );
  }
  // The limbs, for models/rig.js.
  const limbs = [];
  for (const s of [1, -1]) {
    // shoulders: layered
    const sh = new THREE.Group();
    sh.visible = o.missing !== s;
    g.add(sh);
    const S = (...a) => add(...a, sh);
    S(new THREE.SphereGeometry(0.75, 24, 16), m.frame, s * 2.75, 9.55, 0);
    const big = kind === "rival" && s < 0 ? 1.12 : 1;
    S(
      facet(
        mir(
          [
            [2.0, 10.35],
            [2.9, 10.95],
            [4.15 * big, 10.75],
            [4.75 * big, 9.95],
            [4.5 * big, 8.95],
            [3.6, 9.0],
            [2.55, 9.3],
          ],
          s
        ),
        2.5,
        0.42
      ),
      m.armour,
      0,
      0,
      0,
      0,
      0,
      0
    );
    S(
      plate(
        mir(
          [
            [2.35, 10.55],
            [2.95, 11.1],
            [4.1 * big, 10.95],
            [4.35 * big, 10.55],
            [3.3, 10.45],
          ],
          s
        ),
        1.6,
        0.1
      ),
      m.plate2,
      0,
      0.04,
      0
    );
    S(
      plate(
        mir(
          [
            [3.0, 9.1],
            [4.45 * big, 9.05],
            [4.3 * big, 8.45],
            [3.2, 8.35],
          ],
          s
        ),
        1.9,
        0.12
      ),
      m.plate2
    );
    S(
      box(1.3 * big, 0.03, 0.04),
      m.neon,
      s * 3.72 * (big > 1 ? 1.04 : 1),
      9.22,
      1.16
    );
    S(box(0.03, 0.03, 1.8), m.neon, s * 4.66 * big, 9.4, 0);
    [0, 1, 2].forEach((i) =>
      S(box(0.5, 0.06, 0.06), m.frame, s * 3.3, 10.1 - i * 0.17, 1.16)
    );
    if (o.spikes ?? kind === "rival")
      [0, 1].forEach((i) =>
        S(
          new THREE.ConeGeometry(0.17, 0.95, 5),
          m.chrome,
          s * (3.3 + i * 0.75),
          11.25 - i * 0.12,
          0.2,
          0,
          0,
          -s * (0.25 + i * 0.2)
        )
      );
    // arm
    const arm = new THREE.Group();
    arm.visible = o.missing !== s;
    arm.position.set(s * 3.45, 9, 0);
    arm.rotation.z = s * 0.07;
    g.add(arm);
    limbs.push({ kind: "arm", s, g: arm });
    const A = (geo, mat, x, y, z, rx, ry, rz) =>
      add(geo, mat, x, y, z, rx, ry, rz, arm);
    A(cyl(0.42, 0.36, 1.7), m.frame, 0, -0.95, 0);
    A(cyl(0.1, 0.1, 1.5, 10), m.chrome, s * 0.36, -1.1, -0.2);
    A(cyl(0.5, 0.5, 0.95, 24), m.plate2, 0, -1.85, 0, 0, 0, Math.PI / 2);
    A(
      facet(
        [
          [-0.6, -1.7],
          [0.6, -1.7],
          [0.92, -2.5],
          [0.62, -4.3],
          [-0.62, -4.3],
          [-0.92, -2.5],
        ],
        1.6,
        0.36
      ),
      m.armour,
      0,
      0,
      0.1
    );
    A(
      facet(
        [
          [-0.34, -1.95],
          [0.34, -1.95],
          [0.46, -2.6],
          [0.16, -3.9],
          [-0.16, -3.9],
          [-0.46, -2.6],
        ],
        0.4,
        0.13
      ),
      m.plate2,
      0,
      0,
      0.92
    );
    A(box(0.035, 1.25, 0.04), m.neon, 0, -3.0, 1.13);
    const gun = kind === "rival" ? s > 0 : s < 0;
    if (gun) {
      [-0.26, 0.26].forEach((x) => {
        A(cyl(0.17, 0.17, 1.5, 18), m.chrome, x, -4.75, 0.15);
        A(cyl(0.23, 0.23, 0.35, 18), m.frame, x, -5.4, 0.15);
      });
      A(box(1.15, 0.5, 1.0), m.frame, 0, -4.4, 0.12);
    } else
      [-0.42, -0.14, 0.14, 0.42].forEach((x) => {
        A(box(0.2, 0.65, 0.28), m.plate2, x, -4.6, 0.3, 0.25);
        A(box(0.17, 0.5, 0.24), m.frame, x, -5.02, 0.3, -0.25);
      });
    // leg
    const leg = new THREE.Group();
    leg.position.set(s * 1.05, 6.4, 0);
    leg.rotation.z = s * 0.1;
    g.add(leg);
    limbs.push({ kind: "leg", s, g: leg });
    const L = (geo, mat, x, y, z, rx, ry, rz) =>
      add(geo, mat, x, y, z, rx, ry, rz, leg);
    L(new THREE.SphereGeometry(0.62, 20, 14), m.frame, 0, 0, 0);
    L(
      facet(
        [
          [-0.5, 0.1],
          [0.7, 0.3],
          [0.95, -0.7],
          [0.5, -2.0],
          [-0.42, -2.0],
          [-0.66, -0.9],
        ].map(([x, y]) => [x * s, y]),
        1.4,
        0.32
      ),
      m.armour
    );
    L(box(0.03, 0.9, 0.04), m.neon, s * 0.42, -0.75, 0.72, 0, 0, -s * 0.12);
    L(cyl(0.5, 0.5, 1.15, 24), m.frame, 0, -2.2, 0, 0, 0, Math.PI / 2);
    L(
      facet(
        [
          [-0.4, -1.55],
          [0.4, -1.55],
          [0.62, -2.15],
          [0, -3.0],
          [-0.62, -2.15],
        ],
        0.75,
        0.22
      ),
      m.armour,
      0,
      0,
      0.75,
      -0.1
    );
    L(cyl(0.11, 0.11, 2.2, 10), m.chrome, 0.2, -3.2, -0.75, 0.12);
    L(cyl(0.11, 0.11, 2.2, 10), m.chrome, -0.2, -3.2, -0.75, 0.12);
    L(
      facet(
        [
          [-0.45, -2.4],
          [0.45, -2.4],
          [0.92, -3.4],
          [0.58, -5.5],
          [-0.58, -5.5],
          [-0.92, -3.4],
        ],
        1.7,
        0.4
      ),
      m.armour,
      0,
      0,
      0.05
    );
    L(
      facet(
        [
          [-0.24, -2.95],
          [0.24, -2.95],
          [0.4, -3.7],
          [0.2, -5.2],
          [-0.2, -5.2],
          [-0.4, -3.7],
        ],
        0.36,
        0.12
      ),
      m.plate2,
      0,
      0,
      0.94,
      -0.03
    );
    L(box(0.03, 1.5, 0.04), m.neon, 0, -4.1, 1.14, -0.03);
    L(cyl(0.46, 0.5, 0.6, 20), m.frame, 0, -5.55, 0);
    L(
      plate(
        [
          [1.25, -6.35],
          [-2.05, -6.35],
          [-2.05, -6.0],
          [-0.95, -5.4],
          [0.85, -5.4],
          [1.25, -5.8],
        ].reverse(),
        1.75,
        0.12
      ),
      m.armour,
      0,
      0,
      0,
      0,
      Math.PI / 2,
      0
    );
    L(box(0.75, 0.3, 0.6), m.plate2, -0.42, -6.18, 1.85);
    L(box(0.75, 0.3, 0.6), m.plate2, 0.42, -6.18, 1.85);
    // back
    const back =
      o.missing === s
        ? "none"
        : (o.back ?? (kind === "rival" ? "stacks" : "fins"));
    if (back === "stacks")
      [0, 1].forEach((i) => {
        add(
          cyl(0.22, 0.2, 3.3, 20),
          m.chrome,
          s * (1.15 + i * 0.5),
          11.6 - i * 0.35,
          -1.25,
          -0.22,
          0,
          -s * 0.22
        );
        add(
          cyl(0.18, 0.18, 0.04, 20),
          m.neon,
          s * (1.15 + i * 0.5) + s * 0.37,
          13.22 - i * 0.35,
          -1.61,
          -0.22,
          0,
          -s * 0.22
        );
      });
    else if (back === "fins") {
      add(
        plate(
          mir(
            [
              [1.0, 9.2],
              [1.75, 9.4],
              [2.9, 12.9],
              [2.55, 13.5],
              [1.5, 11.6],
            ],
            s
          ),
          0.28,
          0.07
        ),
        m.armour,
        0,
        0,
        -1.35,
        0,
        -s * 0.25,
        0
      );
      add(box(0.03, 3.0, 0.04), m.neon, s * 2.18, 11.6, -1.02, 0, 0, -s * 0.31);
    }
  }
  add(
    plate(
      [
        [-1.4, 10.2],
        [1.4, 10.2],
        [1.1, 8],
        [-1.1, 8],
      ],
      1.1,
      0.12
    ),
    m.frame,
    0,
    0,
    -1.3
  );
  // The back pack: what you see of your own Walker in a battle.
  add(
    facet(
      [
        [-1.25, 10.0],
        [1.25, 10.0],
        [1.4, 9.2],
        [1.0, 7.7],
        [-1.0, 7.7],
        [-1.4, 9.2],
      ],
      0.7,
      0.18
    ),
    m.armour,
    0,
    0,
    -1.95
  );
  add(box(0.34, 1.9, 0.16), m.plate2, 0, 8.9, -2.32);
  [0, 1, 2, 3].forEach((i) =>
    add(box(0.44, 0.1, 0.1), m.chrome, 0, 8.25 + i * 0.42, -2.4)
  );
  for (const s of [1, -1]) {
    add(cyl(0.34, 0.5, 0.75, 14), m.plate2, s * 0.72, 8.15, -2.45, 0.95);
    add(cyl(0.4, 0.4, 0.06, 20), m.frame, s * 0.72, 7.96, -2.75, 0.95);
    add(
      new THREE.TorusGeometry(0.34, 0.06, 8, 28),
      m.neon,
      s * 0.72,
      7.93,
      -2.78,
      0.95 + Math.PI / 2
    );
    [0, 1, 2].forEach((i) =>
      add(box(0.46, 0.07, 0.08), m.frame, s * 0.74, 9.15 + i * 0.2, -2.3)
    );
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
