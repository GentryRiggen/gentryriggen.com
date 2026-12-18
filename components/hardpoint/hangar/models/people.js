// Commanders and pilots: shared by the Hangar and scripts/hardpoint-art.
import * as THREE from "three";
import { buildFace } from "./face.js";
import { buildHuman, idleHuman, poseHuman } from "./human.js";
import { mats, plate, facet } from "./mech.js";
const P = Math.PI,
  DS = THREE.DoubleSide;
/** A band or patch of an ellipsoid facing +z: half-angles across, polar range down. */
const patch = (r, half, t0, t1, off = 0) =>
  new THREE.SphereGeometry(
    r,
    64,
    32,
    P / 2 - half + off,
    half * 2,
    t0,
    t1 - t0
  );
const lathe = (pts, n = 48) =>
  new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(p[0], p[1])),
    n
  );
export const WHO = {
  you: { neon: "#e4ff1a", rim: "#e4ff1a" },
  brix: { neon: "#ff2e9f", rim: "#ff2e9f" },
  rattle: { neon: "#ff2e9f", rim: "#ff2e9f" },
  rook: { neon: "#e4ff1a", rim: "#e4ff1a" },
  vane: { neon: "#e4ff1a", rim: "#e4ff1a" },
  kessra: { neon: "#ff3b1f", rim: "#ff3b1f" },
  okoro: { neon: "#9b5cff", rim: "#9b5cff" },
  wren: { neon: "#9b5cff", rim: "#9b5cff" },
  harrow: { neon: "#12e2ff", rim: "#12e2ff" },
  varga: { neon: "#12e2ff", rim: "#12e2ff" },
  pell: { neon: "#12e2ff", rim: "#12e2ff" },
};
export function buildHead(id, m, g) {
  const add = (
    geo,
    mat,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(x, y, z);
    k.rotation.set(rx, ry, rz);
    k.scale.set(sx, sy, sz);
    g.add(k);
    return k;
  };
  const both = (f) => [1, -1].forEach(f),
    mir = (pts, s) => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());
  const skull = (mat = m.armour, sx = 0.8, sy = 1.02, sz = 0.94) =>
    add(new THREE.SphereGeometry(1, 64, 48), mat, 0, 0, 0, 0, 0, 0, sx, sy, sz);
  const jaw = (mat = m.plate2) => {
    const j = add(
      new THREE.SphereGeometry(0.8, 48, 32),
      mat,
      0,
      -0.5,
      0.2,
      0,
      0,
      0,
      0.78,
      0.82,
      0.86
    );
    return j;
  };
  const ds = (mat) => {
    const k = mat.clone();
    k.side = DS;
    return k;
  };
  if (id === "you") {
    skull();
    jaw(m.armour);
    add(
      patch(1.015, 1.12, 1.2, 1.78),
      m.glass,
      0,
      0,
      0,
      0,
      0,
      0,
      0.8,
      1.02,
      0.94
    );
    add(
      patch(1.035, 1.0, 1.5, 1.535),
      m.hot,
      0,
      0,
      0,
      0,
      0,
      0,
      0.8,
      1.02,
      0.94
    );
    add(
      new THREE.TorusGeometry(1.01, 0.016, 8, 80, P * 0.9),
      m.neon,
      0,
      0,
      0,
      0,
      P / 2,
      0.15,
      0.94,
      1.02,
      0.8
    );
    both((s) => {
      add(
        new THREE.CylinderGeometry(0.26, 0.3, 0.16, 40),
        m.plate2,
        s * 0.8,
        -0.12,
        0,
        0,
        0,
        P / 2
      );
      add(
        new THREE.TorusGeometry(0.17, 0.014, 8, 40),
        m.neon,
        s * 0.89,
        -0.12,
        0,
        0,
        P / 2
      );
    });
    add(
      plate(
        [
          [-0.2, 0.1],
          [0.2, 0.1],
          [0.13, -0.25],
          [-0.13, -0.25],
        ],
        0.2,
        0.05
      ),
      m.frame,
      0,
      -0.72,
      0.76,
      0.25
    );
  } else if (id === "brix") {
    skull(m.plate2, 0.86, 0.98, 0.94);
    add(
      facet(
        [
          [-0.62, 0.62],
          [0.62, 0.62],
          [0.8, 0.1],
          [0.55, -0.75],
          [0.25, -1.0],
          [-0.25, -1.0],
          [-0.55, -0.75],
          [-0.8, 0.1],
        ],
        0.7,
        0.2
      ),
      m.armour,
      0,
      0.02,
      0.66,
      0.04
    );
    both((s) => {
      add(
        new THREE.CylinderGeometry(0.31, 0.34, 0.34, 40),
        m.chrome,
        s * 0.35,
        0.16,
        1.08,
        P / 2
      );
      add(
        new THREE.CylinderGeometry(0.25, 0.25, 0.04, 40),
        m.glass,
        s * 0.35,
        0.16,
        1.26,
        P / 2
      );
      add(
        new THREE.TorusGeometry(0.225, 0.017, 10, 48),
        m.hot,
        s * 0.35,
        0.16,
        1.29
      );
      add(
        new THREE.CylinderGeometry(0.22, 0.22, 0.5, 32),
        m.plate2,
        s * 0.62,
        -0.72,
        0.78,
        0,
        0,
        P / 2 - s * 0.5
      );
      add(
        new THREE.CylinderGeometry(0.235, 0.235, 0.06, 32),
        m.chrome,
        s * 0.8,
        -0.82,
        0.78,
        0,
        0,
        P / 2 - s * 0.5
      );
    });
    [0, 1, 2].forEach((i) =>
      add(
        new THREE.BoxGeometry(0.34, 0.03, 0.05),
        m.frame,
        0,
        -0.48 - i * 0.1,
        1.02
      )
    );
    add(
      new THREE.BoxGeometry(0.03, 0.5, 0.03),
      m.neon,
      -0.6,
      0.52,
      0.82,
      -0.35,
      -0.3,
      0.5
    );
  } else if (id === "rattle") {
    skull(m.armour, 0.82, 1, 0.94);
    jaw(m.armour);
    both((s) =>
      add(
        plate(
          mir(
            [
              [0.1, 0.02],
              [0.66, 0.26],
              [0.6, -0.02],
              [0.16, -0.12],
            ],
            s
          ),
          0.1,
          0.02
        ),
        m.hot,
        0,
        0.1,
        0.88,
        0,
        s * 0.28,
        0
      )
    );
    for (let i = -3; i <= 3; i++)
      add(
        new THREE.CapsuleGeometry(0.05, 0.2, 4, 12),
        m.chrome,
        i * 0.125,
        -0.58 + Math.abs(i) * 0.025,
        0.9 - Math.abs(i) * 0.045,
        0.1,
        i * 0.12
      );
    add(
      plate(
        [
          [-0.5, -0.4],
          [0.5, -0.4],
          [0.42, -0.8],
          [-0.42, -0.8],
        ],
        0.2,
        0.05
      ),
      m.frame,
      0,
      0.02,
      0.76
    );
    for (let i = 0; i < 9; i++) {
      const a = -0.75 + i * 0.28,
        l = 0.75 + 0.35 * Math.sin((i / 8) * P);
      const k = new THREE.Group();
      k.rotation.x = -a;
      g.add(k);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, l, 4), m.armour);
      c.position.y = 0.95 + l / 2;
      c.scale.z = 1.5;
      k.add(c);
      const e = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, l * 0.8, 0.018),
        m.neon
      );
      e.position.set(0, 0.98 + l / 2, 0.13);
      e.rotation.x = -0.12;
      k.add(e);
    }
  } else if (id === "rook") {
    skull(m.plate2, 0.8, 0.95, 0.9);
    add(
      facet(
        [
          [-0.72, 0.9],
          [0.72, 0.9],
          [0.8, 0],
          [0.5, -1.05],
          [0, -1.22],
          [-0.5, -1.05],
          [-0.8, 0],
        ],
        1.2,
        0.22
      ),
      m.armour,
      0,
      0.02,
      0.34
    );
    add(new THREE.BoxGeometry(1.3, 0.13, 0.1), m.frame, 0, 0.16, 0.93);
    add(new THREE.BoxGeometry(1.16, 0.03, 0.05), m.hot, 0, 0.16, 0.99);
    add(
      facet(
        [
          [-0.13, 0.75],
          [0.13, 0.75],
          [0.18, -0.2],
          [0, -1.15],
          [-0.18, -0.2],
        ],
        0.4,
        0.1
      ),
      m.plate2,
      0,
      0.02,
      0.96
    );
    [-0.62, -0.21, 0.21, 0.62].forEach((x) =>
      add(
        facet(
          [
            [-0.15, 0],
            [0.15, 0],
            [0.15, 0.4],
            [-0.15, 0.4],
          ],
          1.0,
          0.06
        ),
        m.armour,
        x,
        0.84,
        0.3
      )
    );
    both((s) =>
      [0, 1, 2, 3].forEach((i) =>
        add(
          new THREE.BoxGeometry(0.22, 0.03, 0.04),
          m.frame,
          s * 0.4,
          -0.22 - i * 0.12,
          0.95
        )
      )
    );
  } else if (id === "vane") {
    skull();
    jaw(m.armour);
    add(
      plate(
        [
          [0.55, -0.75],
          [0.7, 0.1],
          [0.42, 0.42],
          [0.1, 0.5],
          [0.04, -0.95],
        ],
        0.14,
        0.05
      ),
      m.armour,
      0,
      0,
      0.83,
      0,
      0.35
    );
    add(
      plate(
        mir(
          [
            [0.55, -0.75],
            [0.7, 0.1],
            [0.42, 0.42],
            [0.1, 0.5],
            [0.04, -0.95],
          ],
          -1
        ),
        0.14,
        0.05
      ),
      m.armour,
      0,
      0,
      0.83,
      0,
      -0.35
    );
    add(
      new THREE.BoxGeometry(0.4, 0.028, 0.04),
      m.hot,
      -0.34,
      0.1,
      0.97,
      0,
      -0.35,
      -0.14
    );
    add(
      new THREE.TorusGeometry(0.22, 0.02, 10, 56),
      m.hot,
      0.35,
      0.1,
      1.0,
      0,
      0.32
    );
    add(
      new THREE.CylinderGeometry(0.2, 0.2, 0.03, 40),
      m.glass,
      0.35,
      0.1,
      0.98,
      P / 2,
      0,
      -0.32
    );
    add(
      plate(
        [
          [0.75, 0.55],
          [0.6, 1.1],
          [0.1, 1.75],
          [-0.9, 2.1],
          [-1.5, 1.8],
          [-1.0, 1.35],
          [-0.85, 0.5],
          [-0.2, 0.9],
        ]
          .map(([z, y]) => [-z, y])
          .reverse(),
        0.12,
        0.04
      ),
      m.armour,
      0,
      0,
      0,
      0,
      P / 2
    );
    const c = new THREE.CatmullRomCurve3(
      [
        [0, 0.98, 0.72],
        [0, 1.45, 0.42],
        [0, 1.82, -0.05],
        [0, 2.14, -0.9],
      ].map((p) => new THREE.Vector3(...p))
    );
    add(new THREE.TubeGeometry(c, 40, 0.017, 8), m.neon);
  } else if (id === "kessra") {
    skull(m.frame, 0.74, 1, 0.86);
    both((s) => {
      add(
        facet(
          mir(
            [
              [0.02, 0.95],
              [0.5, 0.62],
              [0.74, 0.1],
              [0.48, -0.7],
              [0.04, -1.25],
            ],
            s
          ),
          0.5,
          0.16
        ),
        m.armour,
        0,
        0,
        0.62,
        0,
        s * 0.42
      );
      add(
        plate(
          mir(
            [
              [0.12, 0.0],
              [0.6, 0.24],
              [0.5, 0.06],
              [0.2, -0.1],
            ],
            s
          ),
          0.06,
          0.012
        ),
        m.hot,
        0,
        0.06,
        0.97,
        0,
        s * 0.4
      );
      add(
        plate(
          mir(
            [
              [0.45, 0.4],
              [0.75, 0.2],
              [1.25, 1.5],
              [1.15, 2.35],
              [0.85, 1.4],
            ],
            s
          ),
          0.16,
          0.05
        ),
        m.armour,
        0,
        0,
        0.1,
        -0.12,
        s * 0.3
      );
      add(
        plate(
          mir(
            [
              [0.1, 0.8],
              [0.42, 0.62],
              [0.5, 1.5],
              [0.34, 1.95],
            ],
            s
          ),
          0.14,
          0.04
        ),
        m.armour,
        0,
        0,
        0.3,
        -0.12,
        s * 0.2
      );
    });
    add(new THREE.BoxGeometry(0.022, 1.9, 0.03), m.neon, 0, -0.1, 0.99);
  } else if (id === "okoro") {
    const hood = new THREE.SphereGeometry(
      1.2,
      64,
      48,
      P / 2 + 0.78,
      2 * P - 1.56,
      0,
      2.3
    );
    const q = hood.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i);
      if (y > 0.5) {
        q.setY(i, y + (y - 0.5) * 0.75);
        q.setZ(i, q.getZ(i) + (y - 0.5) * 0.25);
      }
    }
    hood.computeVertexNormals();
    add(hood, ds(m.cloth), 0, 0, -0.06, 0, 0, 0, 0.92, 1, 0.98);
    add(
      new THREE.SphereGeometry(0.86, 64, 48),
      m.mirror,
      0,
      -0.06,
      0.12,
      0,
      0,
      0,
      0.8,
      1.05,
      0.9
    );
    add(
      patch(0.875, 0.95, 1.36, 1.42),
      m.hot,
      0,
      -0.06,
      0.12,
      0,
      0,
      0,
      0.8,
      1.05,
      0.9
    );
  } else if (id === "wren") {
    const hood = new THREE.SphereGeometry(
      1.25,
      64,
      48,
      P / 2 + 0.62,
      2 * P - 1.24,
      0,
      2.5
    );
    const q = hood.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i);
      if (y > 0.2) q.setZ(i, q.getZ(i) + (y - 0.2) * 0.5);
    }
    hood.computeVertexNormals();
    add(hood, ds(m.cloth), 0, 0, -0.12, 0, 0, 0, 0.88, 1.06, 0.95);
    add(
      new THREE.SphereGeometry(0.85, 48, 32),
      m.void,
      0,
      -0.05,
      -0.05,
      0,
      0,
      0,
      0.85,
      1.05,
      0.9
    );
    both((s) =>
      add(new THREE.SphereGeometry(0.052, 20, 14), m.hot, s * 0.22, 0.08, 0.74)
    );
  } else if (id === "harrow") {
    skull(m.armour, 0.78, 1, 0.94);
    jaw(m.armour);
    both((s) =>
      add(
        plate(
          mir(
            [
              [0.36, 0.6],
              [0.76, 0.2],
              [0.92, 1.75],
              [0.72, 1.35],
            ],
            s
          ),
          0.22,
          0.06
        ),
        m.armour,
        0,
        0,
        -0.1,
        -0.05,
        s * 0.3
      )
    );
    add(
      new THREE.CylinderGeometry(0.36, 0.42, 0.5, 48),
      m.plate2,
      0.33,
      0.12,
      0.92,
      P / 2
    );
    add(
      new THREE.CylinderGeometry(0.3, 0.3, 0.04, 48),
      m.glass,
      0.33,
      0.12,
      1.18,
      P / 2
    );
    [0.27, 0.15].forEach((r) =>
      add(new THREE.TorusGeometry(r, 0.014, 10, 56), m.hot, 0.33, 0.12, 1.21)
    );
    add(
      plate(
        [
          [-0.12, 0.0],
          [-0.62, 0.14],
          [-0.56, 0.02],
          [-0.16, -0.09],
        ].reverse(),
        0.06,
        0.012
      ),
      m.hot,
      0,
      0.1,
      0.9,
      0,
      -0.3
    );
    add(
      plate(
        [
          [-0.3, -0.45],
          [0.3, -0.45],
          [0.2, -0.95],
          [-0.2, -0.95],
        ],
        0.2,
        0.05
      ),
      m.plate2,
      0,
      0,
      0.82,
      0.2
    );
  } else if (id === "varga") {
    skull(m.void, 0.72, 0.95, 0.86);
    jaw(m.frame);
    add(
      plate(
        [
          [-0.46, -0.3],
          [0, -0.2],
          [0.46, -0.3],
          [0.36, -0.85],
          [0, -1.12],
          [-0.36, -0.85],
        ],
        0.3,
        0.08
      ),
      m.armour,
      0,
      0,
      0.72,
      0.1
    );
    both((s) =>
      add(
        plate(
          mir(
            [
              [0.14, 0.03],
              [0.5, 0.12],
              [0.48, 0.05],
              [0.16, -0.03],
            ],
            s
          ),
          0.05,
          0.01
        ),
        m.hot,
        0,
        0.06,
        0.84,
        0,
        s * 0.3
      )
    );
    add(
      lathe([
        [0.0, 1.22],
        [0.8, 1.2],
        [1.16, 1.02],
        [1.1, 0.86],
        [0.84, 0.62],
        [0.8, 0.3],
      ]),
      m.armour,
      0,
      0.12,
      -0.02,
      -0.12
    );
    add(
      new THREE.CylinderGeometry(0.825, 0.805, 0.03, 64, 1, true),
      m.neon,
      0,
      0.66,
      0.04,
      -0.12
    );
    const brim = new THREE.CylinderGeometry(
      1.14,
      1.14,
      0.04,
      64,
      1,
      false,
      -1.05,
      2.1
    );
    add(brim, m.armour, 0, 0.4, 0.12, 0.26);
    add(
      facet(
        [
          [-0.16, 0.1],
          [0, 0.26],
          [0.16, 0.1],
          [0, -0.16],
        ],
        0.12,
        0.05
      ),
      m.chrome,
      0,
      0.9,
      0.96,
      -0.1
    );
  } else if (id === "pell") {
    add(
      new THREE.SphereGeometry(1, 64, 48),
      m.white,
      0,
      0.06,
      0,
      0,
      0,
      0,
      0.86,
      1.06,
      0.98
    );
    add(
      patch(1.012, 0.98, 1.0, 2.25),
      m.glass,
      0,
      0.06,
      0,
      0,
      0,
      0,
      0.86,
      1.06,
      0.98
    );
    [
      [0, 0.22, 0.17],
      [-0.36, 0.36, 0.09],
      [0.36, 0.36, 0.09],
      [-0.42, 0.05, 0.11],
      [0.42, 0.05, 0.11],
      [-0.2, -0.16, 0.07],
      [0.2, -0.16, 0.07],
      [0, -0.36, 0.05],
    ].forEach(([x, y, r]) => {
      const z =
        0.99 *
          Math.sqrt(
            Math.max(0, 1 - (x / 0.86) ** 2 - ((y - 0.06) / 1.06) ** 2)
          ) +
        0.03;
      add(
        new THREE.TorusGeometry(r, 0.013, 8, 40),
        m.hot,
        x,
        y,
        z,
        -y * 0.5,
        x * 0.9
      );
      add(new THREE.SphereGeometry(r * 0.35, 16, 12), m.neon, x, y, z - 0.01);
    });
    both((s) => {
      add(
        new THREE.CylinderGeometry(0.24, 0.28, 0.14, 40),
        m.white,
        s * 0.86,
        0,
        0,
        0,
        0,
        P / 2
      );
      add(
        new THREE.CylinderGeometry(0.014, 0.014, 1.0, 8),
        m.chrome,
        s * 0.94,
        0.55,
        -0.05
      );
    });
  }
}
/** What `id` wears: every material, in their colour. */
export function wardrobe(id, env, look = WHO[id === "her" ? "you" : id]) {
  const w = look,
    m = mats({ neon: w.neon, env, gain: 2.4 }),
    E = { envMap: env };
  m.glass = new THREE.MeshPhysicalMaterial({
    name: "glass",
    color: 0x020204,
    metalness: 0.2,
    roughness: 0.05,
    clearcoat: 1,
    ...E,
  });
  m.cloth = new THREE.MeshPhysicalMaterial({
    name: "cloth",
    color: 0x0a0b0e,
    metalness: 0.1,
    roughness: 0.55,
    sheen: 1,
    sheenColor: new THREE.Color(w.rim).multiplyScalar(0.25),
    sheenRoughness: 0.4,
    ...E,
  });
  m.mirror = new THREE.MeshStandardMaterial({
    name: "mirror",
    color: 0xd5dae2,
    metalness: 1,
    roughness: 0.06,
    ...E,
  });
  m.white = new THREE.MeshPhysicalMaterial({
    name: "white",
    color: 0xb9c0c9,
    metalness: 0.1,
    roughness: 0.22,
    clearcoat: 1,
    ...E,
  });
  m.void = new THREE.MeshBasicMaterial({ name: "void", color: 0x010102 });
  return m;
}
/**
 * Builds under the gear (0.67.0): how wide the shoulders, how far they
 * slope, the chest, waist and hips, the neck and arms. Plain and lifelike.
 */
const FIGURES = {
  her: {
    sh: 1.4,
    slope: 0.32,
    chest: 1.12,
    waist: 0.8,
    hip: 1.22,
    neck: 0.36,
    arm: 0.24,
    pad: 0.6,
  },
  him: {
    sh: 1.95,
    slope: 0.08,
    chest: 1.62,
    waist: 1.08,
    hip: 1.1,
    neck: 0.58,
    arm: 0.34,
    pad: 0.86,
  },
  them: {
    sh: 1.62,
    slope: 0.18,
    chest: 1.32,
    waist: 0.95,
    hip: 1.08,
    neck: 0.46,
    arm: 0.28,
    pad: 0.72,
  },
};
const FIGURE_OF = {
  rook: "her",
  harrow: "her",
  kessra: "her",
  wren: "her",
  pell: "her",
  brix: "him",
  okoro: "him",
  varga: "him",
  vane: "him",
  rattle: "them",
  you: "him",
};

/** Hair seen from under or behind the helmet: each woman's is her own. */
const HAIR = {
  rook: { style: "bun", colour: "#3b2a20" },
  harrow: { style: "braid", colour: "#c8c6c4" },
  kessra: { style: "ponytail", colour: "#15110f" },
  wren: { style: "long", colour: "#6e3520" },
  pell: { style: "bob", colour: "#d6c29a" },
};

/** A strand of beads along `pts`, thick at the root: braids and tails. */
function strand(parent, mat, pts, r0, r1, n = 14) {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p))
  );
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const k = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mat);
    k.userData.isHair = true;
    k.position.copy(curve.getPoint(t));
    const r = r0 + (r1 - r0) * t;
    k.scale.set(r, r * 1.5, r);
    k.lookAt(k.position.clone().add(curve.getTangent(t)));
    k.rotateX(P / 2);
    parent.add(k);
  }
}

function wearHair(id, head) {
  const h = HAIR[id];
  if (!h) return;
  const mat = new THREE.MeshStandardMaterial({
    name: "hair",
    color: h.colour,
    roughness: 0.6,
  });
  const put = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(x, y, z);
    k.scale.set(sx, sy, sz);
    head.add(k);
    return k;
  };
  if (h.style === "bun") {
    // A neat low bun at the nape.
    put(new THREE.SphereGeometry(0.36, 24, 16), 0.3, -0.6, -0.9, 1, 0.85, 0.8);
    put(
      new THREE.CylinderGeometry(
        0.8,
        0.86,
        0.45,
        40,
        1,
        true,
        P / 2 - 0.2,
        P + 0.4
      ),
      0,
      -0.55,
      -0.1,
      1,
      1,
      0.9
    ).material.side = DS;
  } else if (h.style === "braid")
    // One long braid, over her right shoulder.
    strand(
      head,
      mat,
      [
        [0.42, -0.45, -0.62],
        [0.85, -1.0, -0.35],
        [1.05, -1.7, 0.2],
        [1.0, -2.6, 0.55],
        [0.95, -3.2, 0.62],
      ],
      0.17,
      0.09,
      20
    );
  else if (h.style === "ponytail")
    // High and long, down her back.
    strand(
      head,
      mat,
      [
        [-0.2, 0.3, -0.85],
        [-0.55, -0.1, -1.1],
        [-1.0, -0.9, -0.7],
        [-1.15, -1.7, 0.05],
        [-1.1, -2.6, 0.45],
        [-1.0, -3.2, 0.55],
      ],
      0.22,
      0.08,
      34
    );
  else if (h.style === "long") {
    // Loose to the shoulders behind, and a fall of it over one side.
    [1, -1].forEach((s) =>
      strand(
        head,
        mat,
        [
          [s * 0.6, -0.35, -0.15],
          [s * 0.9, -0.95, 0.15],
          [s * 0.98, -1.75, 0.45],
          [s * 0.9, -2.5, 0.55],
        ],
        0.22,
        0.11,
        36
      )
    );
  } else if (h.style === "bob") {
    // A sleek bob, cut level at the jaw, out from under the helmet.
    put(
      new THREE.CylinderGeometry(
        0.82,
        0.92,
        0.75,
        40,
        1,
        true,
        P / 2 - 0.5,
        P + 1
      ),
      0,
      -0.55,
      -0.1,
      1,
      1,
      0.9
    ).material.side = DS;
  }
}

export function buildBust(id, env, look = WHO[id]) {
  const g = new THREE.Group(),
    m = wardrobe(id, env, look);
  const add = (
    geo,
    mat,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(x, y, z);
    k.rotation.set(rx, ry, rz);
    k.scale.set(sx, sy, sz);
    g.add(k);
    return k;
  };
  const mir = (pts, s) =>
      s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse(),
    soft = ["wren", "okoro"].includes(id);
  const head = new THREE.Group();
  head.position.y = -0.28;
  head.scale.setScalar(1.08);
  g.add(head);
  buildHead(id, m, head);
  wearHair(id, head);
  // The figure under the helmet (0.67.0): who they are shows in the build
  // and the hair, never a face.
  const f = FIGURES[FIGURE_OF[id] ?? "them"];
  const isHer = FIGURE_OF[id] === "her";
  add(
    new THREE.CylinderGeometry(f.neck, f.neck * 1.18, 0.9, 40),
    m.frame,
    0,
    -1.3,
    -0.1
  );
  [0, 1, 2].forEach((i) =>
    add(
      new THREE.TorusGeometry(f.neck + 0.05 + i * 0.03, 0.045, 10, 48),
      m.plate2,
      0,
      -1.22 - i * 0.12,
      -0.08,
      P / 2
    )
  );
  // Shoulders to hips, turned on a lathe and pressed flat front to back.
  const shape = [
    [f.neck * 1.05, -1.5],
    [f.sh * 0.55, -1.62 - f.slope * 0.4],
    [f.sh * 0.92, -1.8 - f.slope],
    [f.sh, -2.15 - f.slope],
    [f.chest, -2.75],
    [f.chest * (isHer ? 1.0 : 0.95), -3.1],
    [f.waist, -3.85],
    [f.hip * 0.97, -4.55],
    [f.hip, -4.95],
    [f.hip * 0.94, -5.7],
  ];
  const suit = id === "pell" ? m.white : m.cloth;
  add(lathe(shape, 72), suit, 0, 0, -0.1, 0, 0, 0, 1, 1, 0.6);
  // A ceramic breastplate over the front, shaped to them.
  if (!soft) {
    const plateShape = shape
      .slice(1, 6)
      .map(([r, y]) => [r * 1.045 + 0.03, y + 0.02]);
    add(
      new THREE.LatheGeometry(
        plateShape.map(([r, y]) => new THREE.Vector2(r, y)),
        48,
        -1.15,
        2.3
      ),
      id === "pell" ? m.armour : m.white,
      0,
      0,
      -0.1,
      0,
      0,
      0,
      1,
      1,
      0.6
    );
  }
  // A belt at the waist and a seam of light down the middle.
  add(
    new THREE.TorusGeometry(f.waist * 1.02, 0.07, 8, 64),
    m.frame,
    0,
    -3.85,
    -0.1,
    P / 2,
    0,
    0,
    1,
    0.6,
    1
  );
  add(
    new THREE.BoxGeometry(0.03, 1.3, 0.03),
    m.neon,
    0,
    -3.15,
    f.chest * 0.6 - 0.04,
    -0.08
  );
  [1, -1].forEach((s) => {
    const white = id === "pell" ? m.white : m.armour;
    // Arms hang at their sides, a little out from the hips.
    const at = [s * f.sh * 0.97, -2.25 - f.slope, -0.1];
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(f.arm, 1.5, 6, 20),
      m.plate2
    );
    arm.position.set(at[0] + s * 0.05, at[1] - 0.95, at[2]);
    arm.rotation.z = s * 0.06;
    g.add(arm);
    const fore = new THREE.Mesh(
      new THREE.CapsuleGeometry(f.arm * 0.85, 1.4, 6, 20),
      white
    );
    fore.position.set(at[0] + s * 0.16, at[1] - 2.65, at[2] + 0.12);
    fore.rotation.set(0.12, 0, s * 0.1);
    g.add(fore);
    // A shoulder cap: ceramic shells, each a little lower.
    const pad = new THREE.Group();
    pad.position.set(s * f.sh * 0.9, -1.95 - f.slope, -0.1);
    pad.rotation.z = -s * (0.3 + f.slope * 0.4);
    pad.scale.setScalar(f.pad / 0.82);
    g.add(pad);
    const A = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sy = 1) => {
      const k = new THREE.Mesh(geo, mat);
      k.position.set(x, y, z);
      k.rotation.set(rx, ry, rz);
      k.scale.set(1, sy, 1);
      pad.add(k);
    };
    [0, 1].forEach((i) =>
      A(
        new THREE.SphereGeometry(
          0.82 - i * 0.06,
          56,
          28,
          0,
          P * 2,
          0,
          P * 0.46
        ),
        i % 2 ? m.plate2 : white,
        s * i * 0.13,
        -i * 0.26,
        0,
        0,
        0,
        -s * i * 0.16,
        0.74
      )
    );
    A(new THREE.TorusGeometry(0.815, 0.013, 8, 72), m.neon, 0, 0.07, 0, P / 2);
    // What each of them wears on the shoulders, set to their build.
    const ex = (...a) => {
      const k = add(...a);
      k.removeFromParent();
      k.position.x *= f.sh / 1.8;
      k.scale.x *= f.sh / 1.8;
      g.add(k);
      return k;
    };
    if (id === "rook")
      ex(
        facet(
          mir(
            [
              [1.2, -1.35],
              [2.5, -1.45],
              [2.75, -2.1],
              [1.5, -2.0],
            ],
            s
          ),
          1.4,
          0.18
        ),
        m.armour,
        0,
        0,
        -0.1
      );
    if (id === "kessra")
      ex(
        plate(
          mir(
            [
              [1.3, -1.6],
              [2.2, -1.7],
              [3.0, -0.45],
              [2.75, -1.9],
              [1.7, -2.3],
            ],
            s
          ),
          0.5,
          0.1
        ),
        m.armour
      );
    if (id === "varga")
      for (let i = 0; i < 7; i++)
        ex(
          new THREE.CapsuleGeometry(0.035, 0.28, 4, 8),
          m.chrome,
          s * (1.5 + i * 0.15),
          -2.1 - i * 0.07,
          0.72 - i * 0.07
        );
    if (id === "rattle")
      [0, 1, 2].forEach((i) =>
        ex(
          new THREE.ConeGeometry(0.11, 0.6, 5),
          m.chrome,
          s * (1.45 + i * 0.34),
          -1.35 - i * 0.13,
          0.05,
          0,
          0,
          -s * (0.15 + i * 0.25)
        )
      );
    if (id === "you" || id === "harrow" || id === "brix")
      ex(
        new THREE.BoxGeometry(0.024, 0.85, 0.03),
        m.neon,
        s * 0.72,
        -2.4,
        1.12,
        -0.14,
        s * 0.32,
        s * 0.1
      );
  });
  if (["vane", "kessra"].includes(id)) {
    const col = new THREE.CylinderGeometry(
      1.75,
      0.95,
      1.9,
      64,
      1,
      true,
      P - 2.05,
      4.1
    );
    add(col, Object.assign(m.cloth.clone(), { side: DS }), 0, -0.95, -0.15);
    const pts = [];
    for (let i = 0; i <= 50; i++) {
      const a = P - 2.05 + (4.1 * i) / 50;
      pts.push(
        new THREE.Vector3(Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75 - 0.15)
      );
    }
    add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.014, 6),
      m.neon
    );
  }
  if (id === "pell")
    add(new THREE.BoxGeometry(0.03, 1.2, 0.03), m.neon, 0, -2.45, 1.1, -0.14);
  g.userData = { head, m };
  return g;
}
/**
 * Someone head to toe, about 6.75 tall on y = 0, facing +z: you, with your
 * own face under a helmet ("her" for a woman, 0.63.0), or a commander in
 * their mask. `detail`: how
 * coarse the sculpt is, 1 for up close.
 */
export function buildFigure(id, env, look = WHO[id], detail = 1.35) {
  const m = wardrobe(id, env, look);
  const isYou = id === "you" || id === "her";
  const { group, joints } = buildHuman({
    build: 0,
    soft: id === "her" ? 1 : 0,
    head: isYou,
    detail,
    mat: (role) => m[role] ?? new THREE.MeshStandardMaterial({ name: role }),
  });
  if (!isYou) {
    const mask = new THREE.Group();
    mask.position.set(0, 0.42, 0.03);
    mask.scale.setScalar(0.42);
    joints.head.add(mask);
    buildHead(id, m, mask);
  }
  group.userData = {
    joints,
    m,
    pose: (p, mode) => poseHuman(joints, p, mode),
    idle: (t) => idleHuman(joints, t),
  };
  group.userData.pose(null);
  return group;
}

/** What nobody wears off duty. */
const KIT = ["web", "buckle", "pack", "holster", "plate"];

/**
 * Someone with a face, in a flight jacket: for the pictures you look them in
 * the eye in (0.63.0). `who` is a face in face.js, `mood` what it is doing.
 */
export function buildPerson(
  who,
  { neon, mood, detail = 1, build = 0, soft = 0, hasKit = false }
) {
  const m = wardrobe("you", null, { neon, rim: neon });
  const { group, joints } = buildHuman({
    build,
    soft,
    head: false,
    detail,
    mat: (role) => m[role] ?? new THREE.MeshStandardMaterial({ name: role }),
  });
  if (!hasKit)
    group.children
      .filter((k) => k.isMesh && KIT.includes(k.material.name))
      .forEach((k) => group.remove(k));
  const face = buildFace(who, { mood, detail });
  face.position.set(0, 0.4, 0.06);
  joints.head.add(face);
  poseHuman(joints, null);
  group.userData = { joints, m, face, kind: "figure" };
  return group;
}
