// The commanders' signature parts, worn by them and, once you have beaten
// them, by you. Each is a working part of a machine, bolted to the back
// pack or the shoulders, and made to be looked at from every side: the
// battlefield shows your Walker from behind.
import * as THREE from "three";
import { facet, plate } from "./mech.js";

const P = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mir = (pts, s) => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());
const pair = (f) => [1, -1].forEach(f);
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const ring = (r, t, n = 40) => new THREE.TorusGeometry(r, t, 8, n);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
/** A slab with one wide chamfer, centred. */
const slab = (w, h, d, b = 0.1) =>
  facet(
    [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ],
    d,
    b
  );

/** Building blocks on one parent. */
function tools(parent) {
  const add = (geo, mat, at = [0, 0, 0], rot = [0, 0, 0]) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(...at);
    k.rotation.set(...rot);
    parent.add(k);
    return k;
  };
  return {
    add,
    /** A group of its own, so it can move. */
    group(name, at = [0, 0, 0], rot = [0, 0, 0]) {
      const g = new THREE.Group();
      g.name = name;
      g.position.set(...at);
      g.rotation.set(...rot);
      parent.add(g);
      return { g, ...tools(g) };
    },
    /** A bar from a to b. */
    strut(a, b, r, mat, r2 = r, n = 14) {
      const [from, to] = [V(...a), V(...b)];
      const way = to.clone().sub(from);
      const k = add(cyl(r2, r, way.length(), n), mat);
      k.position.copy(from).addScaledVector(way, 0.5);
      k.quaternion.setFromUnitVectors(V(0, 1, 0), way.normalize());
      return k;
    },
    /** A curved horn through `pts`, thick at the root. */
    horn(pts, r, mat, sides = 6) {
      const path = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
      const N = 12;
      const f = path.computeFrenetFrames(N);
      const at = [];
      const rim = (i, a) => {
        const w = r * Math.pow(1 - i / N, 0.75);
        return path
          .getPointAt(i / N)
          .addScaledVector(f.normals[i], Math.cos(a) * w)
          .addScaledVector(f.binormals[i], Math.sin(a) * w);
      };
      for (let i = 0; i < N; i++)
        for (let k = 0; k < sides; k++) {
          const [a, b] = [k, k + 1].map((q) => (q / sides) * P * 2);
          const [p, q, s, t] = [
            rim(i, a),
            rim(i, b),
            rim(i + 1, a),
            rim(i + 1, b),
          ];
          at.push(p, q, s, q, t, s);
        }
      const g = new THREE.BufferGeometry().setFromPoints(at);
      g.computeVertexNormals();
      return add(g, mat);
    },
    /** Cloth: `at(u, v)` is where each point hangs. */
    cloth(fn, mat, nu = 40, nv = 22) {
      const g = new THREE.PlaneGeometry(1, 1, nu, nv);
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++)
        p.setXYZ(i, ...fn(1 - uv.getX(i), 1 - uv.getY(i)));
      g.computeVertexNormals();
      const k = add(g, mat);
      k.name = "cloth";
      return k;
    },
    bolts(list, mat, r = 0.07) {
      list.forEach((at) => add(cyl(r, r, 0.1, 6), mat, at, [P / 2, 0, 0]));
    },
  };
}

const PARTS = {
  /** Brix: a salvage crane, its magnet still holding somebody's bits. */
  brix(m, t) {
    const x0 = -3.45;
    t.add(cyl(0.95, 1.1, 0.5, 10), m.plate2, [x0, 11.1, -0.2]);
    t.add(cyl(0.72, 0.8, 0.5, 10), m.armour, [x0, 11.5, -0.2]);
    t.add(ring(0.84, 0.04), m.neon, [x0, 11.34, -0.2], [P / 2, 0, 0]);
    const boom = t.group("boom", [x0, 11.7, -0.2]);
    const [elbow, tip] = [
      [-1.1, 1.9, -0.8],
      [-0.2, 2.7, 2.2],
    ];
    pair((s) => {
      boom.strut(
        [s * 0.3, 0, 0],
        [elbow[0] + s * 0.24, elbow[1], elbow[2]],
        0.15,
        m.armour,
        0.12,
        4
      );
      boom.strut(
        [elbow[0] + s * 0.24, elbow[1], elbow[2]],
        [tip[0] + s * 0.14, tip[1], tip[2]],
        0.13,
        m.armour,
        0.09,
        4
      );
    });
    // Cross-braces, a ram and a cable: how it lifts.
    [0.25, 0.5, 0.75].forEach((k) => {
      const a = V(0, 0, 0).lerp(V(...elbow), k);
      boom.add(box(0.5, 0.09, 0.16), m.plate2, a.toArray());
      const b = V(...elbow).lerp(V(...tip), k);
      boom.add(box(0.38, 0.08, 0.14), m.plate2, b.toArray());
    });
    boom.strut([0, 0.2, 0.5], [-0.5, 1.15, -0.05], 0.17, m.plate2);
    boom.strut([-0.5, 1.15, -0.05], [-0.75, 2.2, 0.5], 0.09, m.chrome);
    boom.add(cyl(0.36, 0.36, 0.75, 16), m.plate2, elbow, [0, 0, P / 2]);
    boom.add(cyl(0.26, 0.26, 0.5, 16), m.chrome, tip, [0, 0, P / 2]);
    const hang = boom.group("hang", tip);
    hang.strut([0, 0, 0], [0, -1.05, 0], 0.045, m.chrome);
    hang.add(slab(0.5, 0.36, 0.4, 0.07), m.frame, [0, -1.1, 0]);
    hang.add(
      new THREE.TorusGeometry(0.8, 0.3, 8, 20, P),
      m.armour,
      [0, -2.05, 0]
    );
    pair((s) => {
      hang.add(cyl(0.3, 0.3, 0.55, 12), m.armour, [s * 0.8, -2.3, 0]);
      hang.add(cyl(0.32, 0.32, 0.3, 12), m.white, [s * 0.8, -2.7, 0]);
    });
    // What it picked up.
    const gear = new THREE.Shape();
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * P * 2;
      const r = i % 4 < 2 ? 0.44 : 0.33;
      gear[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    const cog = new THREE.ExtrudeGeometry(gear, {
      depth: 0.12,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 1,
    });
    hang.add(cog, m.chrome, [-0.72, -3.05, 0.1], [0.9, 0.4, 0]);
    hang.strut([0.55, -2.9, 0.1], [1.15, -3.5, 0.3], 0.1, m.chrome);
    hang.add(cyl(0.2, 0.2, 0.16, 6), m.chrome, [0.52, -2.88, 0.1], [0, 0, 0.8]);
    hang.add(
      slab(0.62, 0.4, 0.1, 0.03),
      m.plate2,
      [0.86, -3.0, -0.3],
      [0.5, 0.7, 0.4]
    );
  },

  /** Rattle: horns, studs and a chain across the back. */
  rattle(m, t) {
    pair((s) => {
      // A studded band round each shoulder, and horns growing out of it.
      t.add(
        new THREE.TorusGeometry(1.36, 0.2, 5, 14, P * 1.1),
        m.plate2,
        [s * 3.5, 9.85, 0],
        [0, P / 2, 0]
      );
      [-0.95, 0, 0.95].forEach((z, row) =>
        [0, 1, 2].forEach((i) => {
          const a = 0.28 + i * 0.5;
          const len = (i === 1 ? 2.9 : 2.1) * (row === 1 ? 1.15 : 0.82);
          const root = [
            s * (3.5 + Math.sin(a) * 1.05),
            10.0 + Math.cos(a) * 0.95,
            z,
          ];
          const out = [Math.sin(a), Math.cos(a)];
          const at = (d, lift) => [
            root[0] + s * out[0] * d,
            root[1] + out[1] * d + lift,
            z * (1 + d * 0.13) - d * 0.12,
          ];
          t.horn(
            [
              at(0, 0),
              at(len * 0.4, 0.04),
              at(len * 0.75, len * 0.14),
              at(len, len * 0.36),
            ],
            0.34,
            i === 1 && row === 1 ? m.white : m.armour
          );
          t.add(cyl(0.4, 0.46, 0.24, 6), m.frame, root, [0, 0, -s * a]);
        })
      );
    });
    // Chain, slung from shoulder to shoulder.
    const path = new THREE.CatmullRomCurve3([
      V(-3.6, 10.3, -1.5),
      V(-2.2, 9.3, -2.5),
      V(0, 8.6, -2.85),
      V(2.2, 9.5, -2.5),
      V(3.6, 10.4, -1.5),
    ]);
    const N = 21;
    for (let i = 0; i <= N; i++) {
      const at = path.getPointAt(i / N);
      const k = t.add(
        new THREE.TorusGeometry(0.22, 0.075, 6, 14),
        m.chrome,
        at.toArray()
      );
      k.scale.set(1.35, 1, 1);
      k.quaternion.setFromUnitVectors(V(1, 0, 0), path.getTangentAt(i / N));
      k.rotateX(i % 2 ? P / 2 : 0);
    }
    // Something he won: a rival's plate, hung off the middle.
    const tag = t.group("hang", [0, 8.5, -2.95]);
    tag.add(
      facet(
        [
          [-0.75, 0],
          [0.75, 0],
          [0.9, -0.9],
          [0, -1.9],
          [-0.9, -0.9],
        ],
        0.26,
        0.09
      ),
      m.armour,
      [0, -0.2, 0]
    );
    tag.add(ring(0.34, 0.05), m.neon, [0, -0.95, -0.17]);
  },

  /** Okoro: long strips of weighted cloth, and a cowl behind the head. */
  okoro(m, t) {
    // A cowl of five leaves, open at the front.
    [-2, -1, 0, 1, 2].forEach((i) => {
      const a = i * 0.52;
      t.add(
        facet(
          [
            [-0.5, -0.2],
            [0.5, -0.2],
            [0.72, 1.0],
            [0.42, 1.75],
            [-0.42, 1.75],
            [-0.72, 1.0],
          ],
          0.22,
          0.08
        ),
        i % 2 ? m.plate2 : m.armour,
        [
          Math.sin(a) * 1.5,
          10.35 - Math.abs(i) * 0.12,
          0.05 - Math.cos(a) * 1.55,
        ],
        [-0.3 * Math.cos(a), P - a, 0]
      );
    });
    t.add(slab(5.6, 0.5, 0.5, 0.12), m.plate2, [0, 10.3, -2.0]);
    const strips = [
      [-4.9, 7.4, -0.9, 0.95],
      [-3.7, 8.6, -1.8, 1.15],
      [-2.3, 6.2, -2.3, 1.0],
      [-0.9, 7.9, -2.5, 1.1],
      [0.7, 5.4, -2.5, 1.0],
      [2.1, 7.2, -2.3, 1.1],
      [3.6, 8.9, -1.8, 1.2],
      [4.9, 6.6, -0.9, 0.95],
    ];
    strips.forEach(([x, len, z, w], i) => {
      const top = Math.abs(x) > 3 ? 10.5 - (Math.abs(x) - 3) * 0.35 : 10.45;
      const sway = (i % 2 ? 1 : -1) * 0.5;
      t.cloth(
        (u, v) => {
          const k = (u - 0.5) * w * (1 - v * v * 0.35);
          const fold = Math.sin(u * 9 + i) * 0.1 * (0.4 + v);
          const turn = v * sway;
          // A swallow's tail at the end of each.
          const cut =
            1 -
            0.13 * Math.abs(u - 0.5) * 2 * (i % 2) -
            0.12 * (1 - Math.abs(u - 0.5) * 2) * ((i + 1) % 2);
          return [
            x + Math.cos(turn) * k + Math.sign(x) * v * v * 0.7,
            top - v * len * (v > 0.9 ? 0.9 + (v - 0.9) * (cut * 10 - 9) : 1),
            z -
              v * 0.9 -
              Math.sin(v * 3.2 + i) * 0.35 +
              Math.sin(turn) * k +
              fold,
          ];
        },
        m.cloth,
        10,
        24
      );
      t.add(box(w * 0.8, 0.12, 0.12), m.chrome, [x, top, z]);
      t.add(box(0.09, 0.8, 0.09), m.neon, [
        x + Math.sign(x) * 0.5,
        top - len * 0.78,
        z - 0.92 - Math.sin(0.78 * 3.2 + i) * 0.35,
      ]);
    });
  },

  /** Wren: four wings, ribbed, torn at the edge, an eye on each. */
  wren(m, t) {
    t.add(slab(2.2, 2.4, 0.7, 0.2), m.plate2, [0, 9.4, -2.2]);
    pair((s) =>
      [0, 1].forEach((low) => {
        const w = t.group(
          low ? "wing-low" : "wing",
          [s * 0.8, low ? 8.8 : 9.9, -2.4],
          [0, s * 0.42, 0]
        );
        // Where each rib ends, from the leading edge round.
        const tips = low
          ? [
              [4.9, 0.2],
              [5.4, -1.5],
              [4.6, -3.1],
              [3.0, -4.1],
              [1.2, -3.6],
            ]
          : [
              [3.3, 4.5],
              [6.9, 4.6],
              [7.5, 2.4],
              [6.2, 0.4],
              [3.6, -0.5],
            ];
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.25);
        const [fx, fy] = tips[0];
        shape.quadraticCurveTo(fx * 0.35 * s, fy * 0.75 + 0.3, fx * s, fy);
        tips.slice(1).forEach(([x, y], i) => {
          const [px, py] = tips[i];
          // Scalloped, and one bite taken out.
          const k = i === 2 ? 0.72 : 0.88;
          shape.quadraticCurveTo(
            ((px + x) / 2) * k * s,
            ((py + y) / 2) * k,
            x * s,
            y
          );
        });
        shape.quadraticCurveTo(0.8 * s, -0.8, 0, -0.35);
        const skin = new THREE.ExtrudeGeometry(shape, {
          depth: 0.06,
          bevelSize: 0.05,
          bevelThickness: 0.05,
          bevelSegments: 1,
          curveSegments: 7,
        });
        w.add(skin, low ? m.plate2 : m.armour);
        tips.forEach(([x, y], i) => {
          const mid = [x * 0.5 * s, y * 0.5 + (i === 0 ? 0.35 : 0.1), 0];
          [-0.1, 0.18].forEach((z) =>
            w.horn(
              [
                [0, 0, z],
                [mid[0], mid[1], z],
                [x * 0.98 * s, y * 0.98, z],
              ],
              i ? 0.11 : 0.2,
              i ? m.chrome : m.plate2,
              5
            )
          );
        });
        const [ex, ey, r] = low ? [3.3, -1.7, 0.55] : [4.9, 2.5, 0.85];
        [-0.12, 0.18].forEach((z) => {
          w.add(ring(r, 0.06), m.neon, [ex * s, ey, z]);
          w.add(ring(r * 0.62, 0.04), m.neon, [ex * s, ey, z]);
          w.add(
            cyl(r * 0.3, r * 0.3, 0.08, 18),
            m.hot,
            [ex * s, ey, z],
            [P / 2, 0, 0]
          );
        });
        w.add(new THREE.SphereGeometry(0.5, 14, 10), m.frame, [0, 0, 0]);
      })
    );
  },

  /** Rook: the Keep's own wall on its back, and a tower on each shoulder. */
  rook(m, t) {
    // Courses of stone, each block set a little differently.
    const rows = [
      [7.0, 3, 1.3],
      [8.15, 4, 1.05],
      [9.3, 3, 1.4],
      [10.45, 4, 1.15],
      [11.6, 4, 1.15],
    ];
    rows.forEach(([y, n, w], r) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (w + 0.06);
        const out = ((i * 7 + r * 3) % 5) * 0.05;
        t.add(slab(w, 1.08, 0.8, 0.11), (i + r) % 3 ? m.armour : m.plate2, [
          x,
          y,
          -2.45 - out,
        ]);
      }
    });
    [-1.8, -0.6, 0.6, 1.8].forEach((x) =>
      t.add(slab(0.8, 1.0, 0.9, 0.11), m.armour, [x, 12.7, -2.5])
    );
    // Buttresses, arrow slits and the gate.
    pair((s) => {
      t.add(
        facet(
          [
            [-0.4, 0],
            [0.4, 0],
            [0.34, 5.6],
            [-0.34, 5.6],
          ],
          1.1,
          0.14
        ),
        m.plate2,
        [s * 2.65, 6.6, -2.45],
        [0.04, 0, 0]
      );
      t.add(box(0.13, 0.95, 0.1), m.neon, [s * 1.2, 10.6, -3.08]);
      t.add(box(0.5, 0.12, 0.1), m.neon, [s * 1.2, 10.72, -3.08]);
    });
    const arch = plate(
      [
        [-0.75, 0],
        [0.75, 0],
        [0.75, 1.5],
        [0.45, 2.1],
        [0, 2.35],
        [-0.45, 2.1],
        [-0.75, 1.5],
      ],
      0.2,
      0.03
    );
    t.add(arch, m.frame, [0, 6.5, -3.02]);
    [-0.45, -0.15, 0.15, 0.45].forEach((x) =>
      t.add(box(0.07, 2.0, 0.08), m.chrome, [x, 7.5, -3.16])
    );
    [6.9, 7.45, 8.0].forEach((y) =>
      t.add(box(1.35, 0.07, 0.08), m.chrome, [0, y, -3.18])
    );
    pair((s) => {
      const c = [s * 3.5, 0, 0];
      t.add(cyl(1.55, 1.35, 0.55, 10), m.plate2, [c[0], 11.05, 0]);
      for (let i = 0; i < 10; i++) {
        if (i % 2) continue;
        const a = (i / 10) * P * 2 + P / 10;
        t.add(
          slab(0.74, 0.85, 0.42, 0.08),
          m.armour,
          [c[0] + Math.sin(a) * 1.32, 11.7, Math.cos(a) * 1.32],
          [0, a, 0]
        );
      }
    });
  },

  /** Vane: a torn half-cape under a heavy mantle. Every finale needs one. */
  vane(m, t) {
    // The mantle: overlapping plates from shoulder to shoulder.
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 2;
      t.add(
        facet(
          [
            [-0.72, 0.5],
            [0.72, 0.5],
            [0.62, -0.55],
            [0, -0.95],
            [-0.62, -0.55],
          ],
          0.34,
          0.12
        ),
        i % 2 ? m.plate2 : m.armour,
        [
          a * 3.5,
          10.75 - a * a * 0.25,
          -1.95 + a * a * 0.75 - (i % 2 ? 0 : 0.16),
        ],
        [0.16, -a * 0.5, -a * 0.16]
      );
    }
    pair((s) => {
      // A disc of office on each shoulder, and the cord between them.
      t.add(
        cyl(0.85, 0.95, 0.3, 12),
        m.plate2,
        [s * 3.75, 10.9, -0.85],
        [P / 2 - 0.5, 0, 0]
      );
      t.add(ring(0.62, 0.06), m.neon, [s * 3.75, 11.02, -1.02], [-0.5, 0, 0]);
      // The collar, high behind the head.
      t.add(
        facet(
          mir(
            [
              [0.1, 0],
              [1.55, -0.2],
              [2.15, 1.7],
              [1.5, 2.15],
              [0.1, 1.3],
            ],
            s
          ),
          0.24,
          0.08
        ),
        m.armour,
        [0, 10.5, -1.5],
        [0.18, -s * 0.42, 0]
      );
    });
    // Torn cloth: long over one side, a rag on the other.
    const tear = (u, seed) =>
      0.5 * Math.abs(((u * 4.3 + seed) % 1) - 0.5) +
      0.3 * Math.abs(((u * 9.7 + seed) % 1) - 0.5) +
      (Math.abs(u - 0.62) < 0.05 ? 0.5 - Math.abs(u - 0.62) * 10 : 0);
    const drape = (x0, x1, len, seed) =>
      t.cloth(
        (u, v) => {
          const x = x0 + (x1 - x0) * u;
          const hem = len * (1 - tear(u, seed) * 0.62);
          const deep = v * hem;
          const fold = Math.sin(u * 15 + seed * 5 + v * 1.2) * (0.1 + v * 0.36);
          const flare = 1 + v * 0.16;
          return [
            x * flare + Math.sin(v * 2.4 + seed) * 0.32 * v,
            10.35 - (x * x) / 42 - deep,
            -2.15 + (x * x) / 24 - v * 1.15 - v * v * 0.6 + fold,
          ];
        },
        m.cloth,
        72,
        26
      );
    drape(-4.0, 0.9, 9.0, 0.2);
    drape(1.1, 4.0, 4.4, 0.65);
  },

  /** Harrow: a rail gun longer than the Walker is wide. */
  harrow(m, t) {
    const g = t.group("gun", [3.55, 12.0, 0], [-0.05, 0, 0]);
    g.add(cyl(0.55, 0.75, 0.9, 10), m.plate2, [0, -0.7, 0]);
    g.add(slab(1.15, 1.1, 3.2, 0.2), m.armour, [0, 0.1, -0.7]);
    g.add(slab(1.35, 0.5, 1.7, 0.14), m.plate2, [0, -0.15, -2.4]);
    pair((s) => {
      // Two rails, and the coils that hold them apart.
      g.add(slab(0.2, 0.46, 6.4, 0.06), m.chrome, [s * 0.3, 0.12, 3.9]);
      g.add(box(0.04, 0.07, 5.4), m.neon, [s * 0.15, 0.12, 3.6]);
      g.add(slab(0.12, 0.6, 1.5, 0.04), m.plate2, [s * 0.66, 0.25, -0.5]);
    });
    [1.4, 2.4, 3.4, 4.4, 5.4].forEach((z, i) => {
      const w = 1.05 - i * 0.07;
      g.add(slab(w, w * 0.86, 0.34, 0.1), i % 2 ? m.plate2 : m.armour, [
        0,
        0.12,
        z,
      ]);
    });
    g.add(slab(0.95, 0.9, 0.8, 0.16), m.armour, [0, 0.12, 7.0]);
    [-0.2, 0, 0.2].forEach((z) =>
      g.add(box(1.0, 0.36, 0.09), m.frame, [0, 0.12, 7.0 + z])
    );
    g.add(ring(0.22, 0.05), m.hot, [0, 0.12, 7.42]);
    // Scope, drum, and a counterweight behind.
    g.add(cyl(0.26, 0.26, 1.9, 14), m.plate2, [0, 1.05, 0], [P / 2, 0, 0]);
    g.add(cyl(0.36, 0.28, 0.4, 14), m.armour, [0, 1.05, 1.1], [P / 2, 0, 0]);
    g.add(cyl(0.22, 0.22, 0.04, 18), m.hot, [0, 1.05, 1.31], [P / 2, 0, 0]);
    pair((s) => g.add(box(0.1, 0.5, 0.2), m.frame, [0, 0.8, s * 0.5]));
    g.add(
      cyl(0.72, 0.72, 0.8, 12),
      m.plate2,
      [0.95, -0.1, -0.6],
      [0, 0, P / 2]
    );
    g.add(ring(0.5, 0.05), m.neon, [1.37, -0.1, -0.6], [0, P / 2, 0]);
    [-3.1, -3.5, -3.9].forEach((z) =>
      g.add(slab(1.2, 0.85, 0.28, 0.1), m.armour, [0, -0.05, z])
    );
    // Power, from the back pack.
    const cable = new THREE.CatmullRomCurve3([
      V(1.0, 9.6, -2.4),
      V(1.9, 10.4, -3.6),
      V(2.9, 11.4, -3.6),
      V(3.4, 11.9, -2.9),
    ]);
    [0, 0.26].forEach((o) => {
      const k = t.add(new THREE.TubeGeometry(cable, 24, 0.13, 8), m.frame);
      k.position.x = o;
    });
  },

  /** Varga: three drones off a rack on its back, rotors lit. */
  varga(m, t) {
    t.add(slab(2.6, 1.0, 0.7, 0.18), m.plate2, [0, 10.4, -2.2]);
    t.strut([0, 10.6, -2.3], [0, 12.2, -2.8], 0.16, m.chrome);
    pair((s) =>
      t.strut([s * 1.0, 10.5, -2.3], [s * 2.6, 11.5, -2.5], 0.14, m.chrome)
    );
    [
      [5.1, 12.3, -0.9, 0.92],
      [-5.1, 12.6, -0.9, 0.92],
      [0, 13.4, -3.0, 1.05],
    ].forEach(([x, y, z, k], i) => {
      const d = t.group(`drone-${i}`, [x, y, z], [0.08, -x * 0.05, -x * 0.02]);
      d.g.scale.setScalar(k);
      d.add(
        facet(
          [
            [-0.75, 0.1],
            [-0.45, 0.5],
            [0.45, 0.5],
            [0.75, 0.1],
            [0.5, -0.42],
            [-0.5, -0.42],
          ],
          1.7,
          0.2
        ),
        m.armour
      );
      d.add(slab(0.7, 0.3, 1.1, 0.08), m.plate2, [0, 0.52, -0.1]);
      d.add(new THREE.SphereGeometry(0.36, 18, 12), m.frame, [0, -0.06, 0.78]);
      d.add(ring(0.27, 0.045), m.neon, [0, -0.06, 1.04]);
      d.add(cyl(0.13, 0.13, 0.05, 16), m.hot, [0, -0.06, 1.13], [P / 2, 0, 0]);
      pair((s) =>
        [0.72, -0.72].forEach((q) => {
          const hub = [s * 1.45, 0.3, q * 1.35];
          d.strut([s * 0.5, 0.1, q * 0.6], hub, 0.11, m.chrome, 0.08);
          d.add(cyl(0.15, 0.2, 0.34, 10), m.plate2, hub);
          d.add(
            new THREE.TorusGeometry(0.66, 0.07, 6, 26),
            m.armour,
            [hub[0], 0.44, hub[2]],
            [P / 2, 0, 0]
          );
          d.add(
            ring(0.56, 0.025, 30),
            m.neon,
            [hub[0], 0.5, hub[2]],
            [P / 2, 0, 0]
          );
          const blades = d.group("rotor", [hub[0], 0.5, hub[2]], [0, q + s, 0]);
          blades.add(box(1.08, 0.03, 0.12), m.chrome);
          blades.add(box(0.12, 0.03, 1.08), m.chrome);
        })
      );
      d.add(
        cyl(0.02, 0.03, 0.9, 6),
        m.chrome,
        [0.2, 1.05, -0.5],
        [-0.25, 0, 0]
      );
    });
  },

  /** Pell: a dish, a yagi and whips on one mast. She hears everything. */
  pell(m, t) {
    t.add(slab(2.8, 1.7, 0.8, 0.2), m.plate2, [0, 9.6, -2.3]);
    [0, 1, 2, 3].forEach((i) =>
      t.add(box(0.34, 0.09, 0.06), i % 3 ? m.neon : m.hot, [
        -0.85 + i * 0.56,
        9.9,
        -2.74,
      ])
    );
    t.add(box(1.9, 0.5, 0.06), m.frame, [0, 9.3, -2.74]);
    t.strut([0, 10.3, -2.3], [0, 14.6, -2.5], 0.2, m.plate2, 0.11, 8);
    [11.4, 12.6, 13.8].forEach((y) =>
      t.add(cyl(0.27, 0.27, 0.16, 8), m.chrome, [0, y, -2.4])
    );
    // The dish: a shallow bowl of eight panels on a yoke.
    const dish = t.group("dish", [2.35, 12.9, -1.9], [0.15, 0.55, 0]);
    t.strut([0, 11.7, -2.35], [2.2, 12.6, -2.3], 0.14, m.chrome);
    const bowl = new THREE.LatheGeometry(
      [
        [0.1, 0],
        [0.9, 0.16],
        [1.6, 0.52],
        [2.0, 0.95],
        [2.04, 0.87],
        [1.6, 0.4],
        [0.9, 0.04],
        [0.1, -0.12],
      ].map((p) => new THREE.Vector2(...p)),
      12
    );
    dish.add(bowl, m.white, [0, 0, 0], [P / 2, 0, 0]);
    [0, 1, 2].forEach((i) => {
      const a = (i / 3) * P * 2 + 0.5;
      dish.strut(
        [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.5],
        [0, 0, 1.75],
        0.04,
        m.chrome
      );
    });
    dish.add(cyl(0.13, 0.2, 0.4, 10), m.plate2, [0, 0, 1.75], [P / 2, 0, 0]);
    dish.add(ring(0.18, 0.05), m.hot, [0, 0, 1.97]);
    dish.add(slab(0.8, 0.8, 0.5, 0.14), m.plate2, [0, 0, -0.35]);
    // The yagi: a spine of shorter and shorter bars.
    const yagi = t.group("yagi", [-0.2, 13.1, -2.45], [0, 0, 0.5]);
    yagi.strut([0, 0, 0], [-4.4, 0, 0.5], 0.08, m.chrome);
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      yagi.add(box(0.07, 2.7 - k * 1.6, 0.07), i === 1 ? m.neon : m.chrome, [
        -0.6 - k * 3.7,
        0,
        0.07 + k * 0.42,
      ]);
    }
    // Whips, with a light on the end of each.
    [
      [-1.1, 3.4, -0.1],
      [1.0, 5.4, 0.06],
      [0, 2.6, 0],
    ].forEach(([x, h, lean], i) => {
      const from = i === 2 ? [0, 14.5, -2.5] : [x, 10.4, -2.4];
      const to = [
        from[0] + lean * h,
        from[1] + h * (i === 2 ? 0.7 : 1),
        from[2] - h * 0.1,
      ];
      t.strut(from, to, 0.06, m.chrome, 0.02, 8);
      t.add(new THREE.SphereGeometry(0.12, 12, 8), m.hot, to);
    });
  },

  /** Kessra: a fan of war blades off a turning hub. */
  kessra(m, t) {
    const fan = t.group("fan", [0, 9.5, -2.45]);
    const blade = (len, w) => {
      const s = new THREE.Shape(
        [
          [-w * 0.35, 0.7],
          [w * 0.35, 0.7],
          [w * 0.75, len * 0.5],
          [w * 0.62, len * 0.56],
          [w, len * 0.74],
          [0, len],
          [-w * 0.55, len * 0.78],
          [-w * 0.5, len * 0.4],
        ].map((p) => new THREE.Vector2(...p))
      );
      const hole = new THREE.Path(
        [
          [-w * 0.14, len * 0.32],
          [w * 0.24, len * 0.36],
          [w * 0.26, len * 0.48],
          [-w * 0.16, len * 0.46],
        ].map((p) => new THREE.Vector2(...p))
      );
      s.holes.push(hole);
      return new THREE.ExtrudeGeometry(s, {
        depth: 0.08,
        bevelSize: 0.09,
        bevelThickness: 0.1,
        bevelSegments: 1,
      });
    };
    const N = 9;
    for (let i = 0; i < N; i++) {
      const a = (i / (N - 1) - 0.5) * 2.9;
      const isLong = i % 2 === 0;
      const len = (isLong ? 6.6 : 4.9) - Math.abs(a) * 0.55;
      const b = fan.group(
        `blade-${i}`,
        [0, 0, isLong ? -0.25 : 0.12],
        [isLong ? -0.12 : -0.05, 0, -a]
      );
      b.add(
        blade(len, isLong ? 0.72 : 0.6),
        isLong ? m.armour : m.plate2,
        [0, 0, 0]
      );
      if (isLong)
        [-0.12, 0.22].forEach((z) =>
          b.add(box(0.07, len * 0.2, 0.05), m.neon, [0.02, len * 0.66, z])
        );
      b.strut([0.3, 0.5, -0.1], [0.12, 2.0, -0.05], 0.08, m.chrome);
    }
    fan.add(cyl(1.15, 1.25, 0.5, 14), m.plate2, [0, 0, -0.3], [P / 2, 0, 0]);
    fan.add(cyl(0.75, 0.85, 0.5, 14), m.armour, [0, 0, -0.6], [P / 2, 0, 0]);
    fan.add(ring(0.95, 0.06), m.neon, [0, 0, -0.58]);
    fan.add(cyl(0.3, 0.3, 0.2, 6), m.chrome, [0, 0, -0.9], [P / 2, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * P * 2;
      fan.add(
        cyl(0.08, 0.08, 0.1, 6),
        m.chrome,
        [Math.cos(a) * 1.05, Math.sin(a) * 1.05, -0.58],
        [P / 2, 0, 0]
      );
    }
  },
};

/** Trophies that take the whole back: your own fins come off for them. */
export const ON_BACK = [
  "okoro",
  "wren",
  "rook",
  "vane",
  "varga",
  "pell",
  "kessra",
];

/** Bolts \`id\`'s part onto a Walker. \`m\` is its materials. */
export function wearTrophy(id, m, walker) {
  const part = new THREE.Group();
  part.name = `trophy-${id}`;
  PARTS[id](m, tools(part));
  walker.add(part);
  return part;
}
