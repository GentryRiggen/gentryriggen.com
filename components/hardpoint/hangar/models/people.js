// Commanders and pilots: shared by the Hangar and scripts/hardpoint-art.
import * as THREE from "three";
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
  you: { neon: "#ffd400", rim: "#ffb800" },
  brix: { neon: "#ff4a0a", rim: "#ff2a00" },
  rattle: { neon: "#ff4a0a", rim: "#ff2a00" },
  rook: { neon: "#ffd400", rim: "#ffb800" },
  vane: { neon: "#ffd400", rim: "#ffb800" },
  kessra: { neon: "#ff1f5a", rim: "#ff0a46" },
  okoro: { neon: "#1dffb0", rim: "#00e89a" },
  wren: { neon: "#1dffb0", rim: "#00e89a" },
  harrow: { neon: "#2f7bff", rim: "#1257ff" },
  varga: { neon: "#2f7bff", rim: "#1257ff" },
  pell: { neon: "#2f7bff", rim: "#1257ff" },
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
export function wardrobe(id, env, look = WHO[id]) {
  const w = look,
    m = mats({ neon: w.neon, env, gain: 2.4 }),
    E = { envMap: env };
  m.glass = new THREE.MeshPhysicalMaterial({
    color: 0x020204,
    metalness: 0.2,
    roughness: 0.05,
    clearcoat: 1,
    ...E,
  });
  m.cloth = new THREE.MeshPhysicalMaterial({
    color: 0x0a0b0e,
    metalness: 0.1,
    roughness: 0.55,
    sheen: 1,
    sheenColor: new THREE.Color(w.rim).multiplyScalar(0.25),
    sheenRoughness: 0.4,
    ...E,
  });
  m.mirror = new THREE.MeshStandardMaterial({
    color: 0xd5dae2,
    metalness: 1,
    roughness: 0.06,
    ...E,
  });
  m.white = new THREE.MeshPhysicalMaterial({
    color: 0xb9c0c9,
    metalness: 0.1,
    roughness: 0.22,
    clearcoat: 1,
    ...E,
  });
  m.void = new THREE.MeshBasicMaterial({ color: 0x010102 });
  return m;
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
    soft = ["wren", "okoro"].includes(id),
    big = ["rook", "kessra", "brix"].includes(id) ? 1.14 : 1;
  const head = new THREE.Group();
  head.position.y = -0.28;
  head.scale.setScalar(1.08);
  g.add(head);
  buildHead(id, m, head);
  add(new THREE.CylinderGeometry(0.5, 0.6, 0.9, 40), m.frame, 0, -1.3, -0.1);
  if (!soft)
    add(
      lathe(
        [
          [0.52, -1.25],
          [0.72, -1.5],
          [1.25, -1.72],
          [1.75, -2.0],
          [1.9, -2.6],
          [1.5, -3.6],
        ],
        64
      ),
      m.plate2,
      0,
      0,
      -0.12,
      0,
      0,
      0,
      big,
      1,
      0.56
    );
  [0, 1, 2].forEach((i) =>
    add(
      new THREE.TorusGeometry(0.55 + i * 0.03, 0.05, 10, 48),
      m.plate2,
      0,
      -1.22 - i * 0.12,
      -0.08,
      P / 2
    )
  );
  const body = add(
    new THREE.SphereGeometry(1, 64, 48),
    soft ? m.cloth : m.frame,
    0,
    -3.1,
    -0.1,
    0,
    0,
    0,
    1.7 * big,
    1.45,
    0.86
  );
  if (soft) {
    add(
      lathe(
        [
          [0.86, -0.75],
          [0.98, -1.2],
          [1.35, -1.6],
          [1.95, -2.0],
          [2.25, -2.7],
          [2.4, -4.2],
        ],
        72
      ),
      Object.assign(m.cloth.clone(), { side: DS }),
      0,
      0,
      -0.1,
      0,
      0,
      0,
      1,
      1,
      0.62
    );
    add(new THREE.BoxGeometry(0.02, 1.1, 0.03), m.neon, 0, -2.9, 1.38, -0.1);
  } else
    [1, -1].forEach((s) => {
      const white = id === "pell" ? m.white : m.armour;
      add(
        facet(
          mir(
            [
              [0.06, -1.65],
              [0.85, -1.5],
              [1.3, -1.95],
              [1.15, -2.75],
              [0.4, -3.1],
              [0.06, -2.9],
            ],
            s
          ),
          0.6,
          0.18
        ),
        white,
        0,
        -0.12,
        0.78,
        -0.14,
        s * 0.32
      );
      const pad = new THREE.Group();
      pad.position.set(s * 1.72 * big, -2.02, -0.1);
      pad.rotation.z = -s * 0.3;
      g.add(pad);
      const A = (
        geo,
        mat,
        x,
        y,
        z,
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
        pad.add(k);
      };
      [0, 1, 2].forEach((i) =>
        A(
          new THREE.SphereGeometry(
            0.82 - i * 0.05,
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
          1,
          0.74,
          1
        )
      );
      A(
        new THREE.TorusGeometry(0.815, 0.013, 8, 72),
        m.neon,
        0,
        0.07,
        0,
        P / 2,
        0,
        0,
        1,
        1,
        1
      );
      if (id === "rook")
        add(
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
        add(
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
          add(
            new THREE.CapsuleGeometry(0.035, 0.28, 4, 8),
            m.chrome,
            s * (1.5 + i * 0.15),
            -2.1 - i * 0.07,
            0.72 - i * 0.07
          );
      if (id === "rattle")
        [0, 1, 2].forEach((i) =>
          add(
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
        add(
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
/** A full-height pilot about 6.6 units tall on y=0, facing +z. */
export function buildFigure(id, env, look = WHO[id]) {
  const g = new THREE.Group(),
    m = wardrobe(id, env, look),
    suit = new THREE.MeshPhysicalMaterial({
      color: 0x0b0c10,
      metalness: 0.35,
      roughness: 0.34,
      clearcoat: 0.9,
      clearcoatRoughness: 0.2,
      envMap: env,
    });
  const mesh = (
    p,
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
    k.castShadow = true;
    p.add(k);
    return k;
  };
  const body = new THREE.Group();
  g.add(body);
  mesh(
    body,
    lathe([
      [0, 3.35],
      [0.5, 3.4],
      [0.58, 3.65],
      [0.46, 4.1],
      [0.6, 4.7],
      [0.72, 5.1],
      [0.62, 5.4],
      [0.24, 5.55],
      [0.2, 5.8],
    ]),
    suit,
    0,
    0,
    0,
    0,
    0,
    0,
    1.08,
    1,
    0.68
  );
  [1, -1].forEach((s) => {
    mesh(
      body,
      facet(
        s > 0
          ? [
              [0.03, 5.25],
              [0.5, 5.35],
              [0.72, 5.05],
              [0.55, 4.65],
              [0.03, 4.6],
            ]
          : [
              [0.03, 5.25],
              [0.5, 5.35],
              [0.72, 5.05],
              [0.55, 4.65],
              [0.03, 4.6],
            ]
              .map(([x, y]) => [-x, y])
              .reverse(),
        0.26,
        0.08
      ),
      m.armour,
      0,
      0,
      0.42,
      -0.06,
      s * 0.3
    );
    mesh(
      body,
      new THREE.SphereGeometry(0.3, 32, 24),
      m.armour,
      s * 0.86,
      5.18,
      0,
      0,
      0,
      -s * 0.3,
      1.1,
      0.95,
      1.05
    );
    mesh(
      body,
      new THREE.BoxGeometry(0.016, 0.95, 0.016),
      m.neon,
      s * 0.3,
      4.75,
      -0.5,
      0.1,
      0,
      s * 0.12
    );
  });
  mesh(
    body,
    facet(
      [
        [-0.4, 5.3],
        [0.4, 5.3],
        [0.46, 4.7],
        [0.28, 4.2],
        [-0.28, 4.2],
        [-0.46, 4.7],
      ],
      0.3,
      0.1
    ),
    m.plate2,
    0,
    0,
    -0.44
  );
  mesh(body, new THREE.BoxGeometry(0.02, 0.9, 0.02), m.hot, 0, 4.75, -0.61);
  mesh(
    body,
    new THREE.TorusGeometry(0.55, 0.06, 10, 48),
    m.plate2,
    0,
    3.75,
    0,
    P / 2,
    0,
    0,
    1.08,
    0.7,
    1
  );
  const hd = new THREE.Group();
  hd.position.y = 6.12;
  hd.scale.setScalar(0.44);
  body.add(hd);
  buildHead(id, m, hd);
  const leg = (s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.31, 3.5, 0);
    g.add(a);
    mesh(
      a,
      lathe(
        [
          [0, 0.1],
          [0.3, 0.05],
          [0.335, -0.35],
          [0.27, -1.1],
          [0.2, -1.65],
          [0, -1.7],
        ],
        32
      ),
      suit
    );
    const b = new THREE.Group();
    b.position.y = -1.65;
    a.add(b);
    mesh(
      b,
      lathe(
        [
          [0, 0.1],
          [0.2, 0.05],
          [0.225, -0.45],
          [0.15, -1.2],
          [0.15, -1.6],
          [0, -1.6],
        ],
        32
      ),
      suit
    );
    mesh(
      b,
      facet(
        [
          [-0.15, 0.15],
          [0.15, 0.15],
          [0.17, -0.1],
          [0, -0.35],
          [-0.17, -0.1],
        ],
        0.16,
        0.05
      ),
      m.armour,
      0,
      0,
      0.17
    );
    mesh(
      b,
      new THREE.CylinderGeometry(0.235, 0.21, 0.95, 32),
      m.armour,
      0,
      -1.0,
      0
    );
    mesh(
      b,
      plate(
        [
          [0.28, -1.85],
          [-0.58, -1.85],
          [-0.58, -1.72],
          [-0.2, -1.45],
          [0.22, -1.45],
        ].reverse(),
        0.36,
        0.05
      ),
      m.armour,
      0,
      0,
      0,
      0,
      P / 2
    );
    mesh(
      b,
      new THREE.BoxGeometry(0.014, 0.8, 0.014),
      m.neon,
      s * 0.235,
      -1.0,
      0
    );
    return { a, b };
  };
  const arm = (s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.88, 5.12, 0);
    g.add(a);
    mesh(
      a,
      lathe(
        [
          [0, 0.1],
          [0.19, 0],
          [0.2, -0.4],
          [0.15, -1.1],
          [0, -1.15],
        ],
        28
      ),
      suit
    );
    const b = new THREE.Group();
    b.position.y = -1.1;
    a.add(b);
    mesh(
      b,
      lathe(
        [
          [0, 0.08],
          [0.16, 0],
          [0.19, -0.3],
          [0.12, -1.0],
          [0, -1.0],
        ],
        28
      ),
      m.armour
    );
    mesh(
      b,
      new THREE.SphereGeometry(0.14, 20, 14),
      suit,
      0,
      -1.14,
      0.03,
      0,
      0,
      0,
      0.8,
      1.3,
      1
    );
    return { a, b };
  };
  const j = { lL: leg(-1), rL: leg(1), lA: arm(-1), rA: arm(1) };
  g.userData.pose = (p, mode = "run") => {
    const s = Math.sin(p ?? 0),
      c = Math.cos(p ?? 0);
    if (mode === "stand" || p === null) {
      j.lL.a.rotation.set(0, 0, -0.1);
      j.rL.a.rotation.set(0, 0, 0.1);
      j.lL.b.rotation.x = j.rL.b.rotation.x = 0.02;
      j.lA.a.rotation.set(0.05, 0, -0.2);
      j.rA.a.rotation.set(0.05, 0, 0.2);
      j.lA.b.rotation.x = j.rA.b.rotation.x = -0.25;
      body.rotation.x = 0;
      return;
    }
    if (mode === "leap") {
      j.lL.a.rotation.x = -1.35;
      j.lL.b.rotation.x = 1.5;
      j.rL.a.rotation.x = 0.45;
      j.rL.b.rotation.x = 0.8;
      j.lA.a.rotation.x = 0.9;
      j.rA.a.rotation.x = -2.5;
      j.lA.b.rotation.x = -0.7;
      j.rA.b.rotation.x = -0.3;
      body.rotation.x = 0.2;
      return;
    }
    if (mode === "seat") {
      j.lL.a.rotation.set(-1.45, 0, -0.1);
      j.rL.a.rotation.set(-1.45, 0, 0.1);
      j.lL.b.rotation.x = j.rL.b.rotation.x = 1.25;
      // Both hands on the handle between the knees.
      j.lA.a.rotation.set(-0.55, 0, 0.3);
      j.rA.a.rotation.set(-0.55, 0, -0.3);
      j.lA.b.rotation.x = j.rA.b.rotation.x = -0.7;
      body.rotation.x = 0;
      return;
    }
    if (mode === "hang") {
      j.lL.a.rotation.set(-0.5, 0, -0.14);
      j.rL.a.rotation.set(0.12, 0, 0.14);
      j.lL.b.rotation.x = 0.8;
      j.rL.b.rotation.x = 0.35;
      // Arms up, on the risers.
      j.lA.a.rotation.set(-2.75, 0, 0.12);
      j.rA.a.rotation.set(-2.75, 0, -0.12);
      j.lA.b.rotation.x = j.rA.b.rotation.x = -0.35;
      body.rotation.x = 0;
      return;
    }
    j.lL.a.rotation.x = -s * 0.95 - 0.1;
    j.rL.a.rotation.x = s * 0.95 - 0.1;
    j.lL.b.rotation.x = 0.35 + 1.05 * Math.max(0, -c);
    j.rL.b.rotation.x = 0.35 + 1.05 * Math.max(0, c);
    j.lA.a.rotation.x = s * 0.95;
    j.rA.a.rotation.x = -s * 0.95;
    j.lA.b.rotation.x = j.rA.b.rotation.x = -1.45;
    body.rotation.x = 0.16;
  };
  g.userData.pose(null);
  Object.assign(g.userData, { body, head: hd, joints: j, m, suit });
  return g;
}
