// Every card mech and order, modelled for one lit picture each. A mech
// stands on y = 0 and faces +z; the camera puts +z on the right.
import * as THREE from "three";
import { mats, plate, facet } from "/models/mech.js";
const P = Math.PI;
const cyl = (a, b, h, n = 28, open = false) =>
  new THREE.CylinderGeometry(a, b, h, n, 1, open);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const ball = (r) => new THREE.SphereGeometry(r, 40, 28);
const ring = (r, t = 0.03) => new THREE.TorusGeometry(r, t, 10, 64);
/** A plate drawn in profile ([z, y] points), `w` wide across x. */
const side = (pts, w, b = 0.1) => {
  const k = plate(pts, w, b);
  k.rotateY(-P / 2);
  return k;
};
/** A faceted slab drawn in profile. */
const slab = (pts, w, b = 0.2) => {
  const k = facet(pts, w, b);
  k.rotateY(-P / 2);
  return k;
};

/** A part list on a group: `add` places one mesh, `rod` joins two points. */
function bench(m, root) {
  const add = (geo, mat, at = [0, 0, 0], rot = [0, 0, 0], on = root) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(...at);
    k.rotation.set(...rot);
    k.castShadow = k.receiveShadow = true;
    on.add(k);
    return k;
  };
  const rod = (a, b, r, mat, r2 = r, on = root) => {
    const A = new THREE.Vector3(...a);
    const d = new THREE.Vector3(...b).sub(A);
    const k = add(cyl(r2, r, d.length(), 20), mat, [0, 0, 0], [0, 0, 0], on);
    k.position.copy(A).addScaledVector(d, 0.5);
    k.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      d.clone().normalize()
    );
    return k;
  };
  /** A leg through hip, knee and foot, thick armour on both bones. */
  const leg = (hip, knee, foot, w = 0.3, o = {}) => {
    const bone = (a, b, wa, wb, mat) => {
      const A = new THREE.Vector3(...a);
      const d = new THREE.Vector3(...b).sub(A);
      const g = cyl(wb, wa, d.length() * 0.92, 6);
      g.scale(1, 1, 1.35);
      const k = add(g, mat);
      k.position.copy(A).addScaledVector(d, 0.5);
      k.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.clone().normalize()
      );
    };
    bone(hip, knee, w * 0.95, w * 1.15, m.armour);
    bone(knee, foot, w * 1.0, w * 0.6, m.plate2);
    add(cyl(w * 0.95, w * 0.95, w * 2.1), m.frame, hip, [0, 0, P / 2]);
    add(cyl(w * 0.8, w * 0.8, w * 2), m.chrome, knee, [0, 0, P / 2]);
    const out = Math.sign(hip[0]) || 1;
    rod(
      [knee[0] + out * w * 1.05, knee[1] - 0.1, knee[2]],
      [foot[0] + out * w * 0.8, foot[1] + 0.35, foot[2]],
      0.028,
      m.neon
    );
    if (o.foot !== false)
      add(
        side(
          [
            [0.75, 0],
            [0.6, 0.28],
            [0.1, 0.45],
            [-0.5, 0.3],
            [-0.55, 0],
          ],
          w * 2.4,
          0.06
        ),
        m.armour,
        [foot[0], 0, foot[2]]
      );
  };
  return { add, rod, leg };
}
const pair = (f) => [1, -1].forEach(f);

const UNIT = {
  /** Brass: a wrecking hammer on a broad back, its head the size of a door. */
  breacher(m, { add, rod, leg }) {
    pair((s) => {
      leg([s * 1.1, 2.7, -0.6], [s * 1.5, 1.7, 0.2], [s * 1.5, 0.3, -0.7], 0.5);
      add(ball(0.75), m.armour, [s * 1.6, 4.4, -0.4]);
    });
    add(
      slab(
        [
          [1.0, 3.0],
          [0.9, 4.5],
          [0.1, 5.2],
          [-1.5, 4.9],
          [-1.6, 3.2],
          [-0.7, 2.4],
        ],
        2.5,
        0.34
      ),
      m.armour
    );
    add(box(0.8, 0.1, 0.06), m.hot, [0, 4.5, 0.98], [-0.2, 0, 0]);
    pair((s) =>
      add(box(0.06, 1.0, 0.05), m.neon, [s * 0.7, 3.6, 1.06], [0, 0, s * 0.25])
    );
    // the ram: two arms driving one square, studded head
    pair((s) => {
      rod([s * 1.6, 4.3, -0.2], [s * 1.35, 3.2, 1.6], 0.32, m.plate2, 0.28);
      rod([s * 1.35, 3.2, 1.6], [s * 0.6, 3.1, 3.1], 0.24, m.chrome, 0.2);
    });
    add(cyl(0.5, 0.5, 2.6), m.plate2, [0, 3.1, 2.2], [P / 2, 0, 0]);
    [1.5, 2.1, 2.7].forEach((z) => add(ring(0.53, 0.04), m.neon, [0, 3.1, z]));
    add(
      slab(
        [
          [4.5, 1.9],
          [4.6, 4.3],
          [3.7, 4.6],
          [3.3, 3.9],
          [3.3, 2.3],
          [3.7, 1.6],
        ],
        2.5,
        0.24
      ),
      m.armour
    );
    [-0.75, 0, 0.75].forEach((x) =>
      [2.4, 3.1, 3.8].forEach((y) =>
        add(
          new THREE.ConeGeometry(0.24, 0.6, 4),
          m.chrome,
          [x, y, 4.85],
          [P / 2, 0, 0]
        )
      )
    );
    pair((s) =>
      add(box(0.05, 2.0, 0.06), m.hot, [s * 1.28, 3.1, 4.2], [0, 0, 0])
    );
  },
  /** Brass: a squat ammunition carrier, its crane holding the next shell. */
  loader(m, b) {
    const { add, rod } = b;
    tracks(m, b, 1.9);
    add(
      slab(
        [
          [1.4, 1.6],
          [1.2, 2.6],
          [-1.5, 2.8],
          [-1.9, 1.7],
        ],
        2.5,
        0.26
      ),
      m.armour
    );
    add(box(0.9, 0.09, 0.06), m.hot, [0, 2.25, 1.42]);
    // the rack: shells stood in rows
    [-0.75, 0, 0.75].forEach((x) =>
      [-1.4, -0.65].forEach((z) => {
        add(cyl(0.3, 0.3, 1.5), m.plate2, [x, 3.5, z]);
        add(new THREE.ConeGeometry(0.3, 0.75, 28), m.chrome, [x, 4.6, z]);
        add(ring(0.31, 0.03), m.neon, [x, 4.15, z], [P / 2, 0, 0]);
      })
    );
    add(box(2.3, 0.16, 1.7), m.plate2, [0, 3.5, -1.0]);
    // the crane
    rod([0.95, 2.6, 0.5], [0.95, 5.9, -0.1], 0.3, m.armour, 0.22);
    add(ball(0.36), m.chrome, [0.95, 5.95, -0.1]);
    rod([0.95, 5.95, -0.1], [0.1, 6.6, 2.9], 0.22, m.armour, 0.16);
    rod([0.75, 6.35, 0.2], [0.0, 6.85, 2.7], 0.04, m.neon);
    rod([0.1, 6.5, 2.9], [0.1, 5.0, 2.9], 0.05, m.chrome);
    pair((s) =>
      rod([0.1, 5.0, 2.9], [0.1 + s * 0.5, 4.3, 2.9], 0.07, m.chrome, 0.05)
    );
    add(cyl(0.46, 0.46, 1.9), m.plate2, [0.1, 3.9, 2.9], [P / 2, 0, 0]);
    add(
      new THREE.ConeGeometry(0.46, 1.1, 32),
      m.chrome,
      [0.1, 3.9, 4.4],
      [P / 2, 0, 0]
    );
    [2.2, 3.6].forEach((z) => add(ring(0.48, 0.045), m.hot, [0.1, 3.9, z]));
  },
  /** Brass: a furnace on legs, caged and glowing hotter for every dent. */
  grudge(m, { add, rod, leg }) {
    pair((s) => {
      leg(
        [s * 1.3, 3.0, -0.6],
        [s * 1.9, 1.9, 0.2],
        [s * 1.9, 0.3, -0.7],
        0.56
      );
      add(
        slab(
          [
            [0.9, 4.2],
            [0.5, 5.8],
            [-1.0, 6.0],
            [-1.5, 4.6],
            [-0.6, 3.8],
          ],
          1.1,
          0.28
        ),
        m.armour,
        [s * 2.0, 0, 0]
      );
    });
    add(
      slab(
        [
          [0.5, 2.9],
          [0.4, 5.3],
          [-0.4, 6.0],
          [-1.9, 5.6],
          [-2.0, 3.4],
          [-0.9, 2.5],
        ],
        2.9,
        0.36
      ),
      m.armour
    );
    // the furnace door: a round grate with the fire behind it
    add(cyl(1.25, 1.35, 0.8, 40), m.plate2, [0, 4.1, 0.8], [P / 2, 0, 0]);
    add(cyl(1.0, 1.0, 0.05, 40), m.hot, [0, 4.1, 1.2], [P / 2, 0, 0]);
    [-0.66, -0.33, 0, 0.33, 0.66].forEach((x) =>
      add(box(0.15, 2.1, 0.16), m.frame, [x, 4.1, 1.28])
    );
    add(ring(1.15, 0.07), m.neon, [0, 4.1, 1.24]);
    add(box(0.75, 0.1, 0.06), m.hot, [0, 5.62, 0.42], [-0.4, 0, 0]);
    // chimneys, uneven, as if patched again and again
    [
      [-0.8, 7.5, -1.2, 0.3],
      [0.1, 8.3, -1.4, 0.36],
      [0.9, 7.1, -1.1, 0.26],
    ].forEach(([x, top, z, r]) => {
      rod([x, 5.4, z], [x * 1.15, top, z - 0.3], r, m.plate2, r * 1.12);
      add(ring(r, 0.05), m.hot, [x * 1.15, top, z - 0.3], [P / 2, 0, 0]);
    });
    // two fists
    pair((s) => {
      rod([s * 2.1, 4.4, 0.1], [s * 2.3, 2.9, 1.2], 0.34, m.plate2, 0.3);
      rod([s * 2.3, 2.9, 1.2], [s * 1.9, 2.7, 2.6], 0.32, m.armour, 0.4);
      add(box(0.95, 0.95, 0.8), m.armour, [s * 1.85, 2.65, 2.9]);
      add(box(0.75, 0.07, 0.05), m.neon, [s * 1.85, 2.95, 3.32]);
      [-0.27, 0, 0.27].forEach((x) =>
        add(box(0.18, 0.4, 0.3), m.chrome, [s * 1.85 + x, 2.45, 3.4])
      );
    });
  },
  /** Quiet: folded over its own long gun, hooded, one eye barely open. */
  sleeper(m, { add, rod }) {
    const cloak = (y, r1, r2, h, z = -0.4) => {
      const g = cyl(r1, r2, h, 6);
      g.scale(1.05, 1, 1.15);
      return add(g, m.armour, [0, y, z], [0.12, 0.4, 0]);
    };
    cloak(0.8, 1.6, 2.2, 1.5);
    cloak(2.1, 1.05, 1.75, 1.5, -0.3);
    pair((s) =>
      add(
        slab(
          [
            [1.0, 2.3],
            [0.7, 3.5],
            [-0.9, 3.7],
            [-1.4, 2.4],
            [-0.4, 1.6],
          ],
          0.6,
          0.18
        ),
        m.plate2,
        [s * 1.15, 0, 0]
      )
    );
    const hood = new THREE.ConeGeometry(0.95, 2.5, 6);
    hood.scale(0.95, 1, 1.2);
    add(hood, m.plate2, [0, 4.1, 0.1], [0.6, 0, 0]);
    add(box(0.6, 0.06, 0.06), m.hot, [0, 3.35, 1.12], [0.3, 0, 0]);
    // the gun lies across its knees, wound and waiting
    rod([-0.5, 2.1, -1.6], [-0.3, 2.3, 5.2], 0.2, m.chrome, 0.13);
    add(box(0.6, 0.7, 2.0), m.plate2, [-0.42, 2.12, 0.6]);
    [1.9, 2.35, 2.8, 3.25, 3.7].forEach((z, i) =>
      add(ring(0.34 - i * 0.025, 0.045), i > 2 ? m.hot : m.neon, [
        -0.37,
        2.22,
        z,
      ])
    );
    add(ring(0.16, 0.04), m.hot, [-0.3, 2.3, 5.2]);
    rod([1.1, 2.9, 0.6], [-0.1, 2.3, 1.4], 0.2, m.plate2, 0.14);
    // breath rings over it: still running, just
    [0, 1, 2].forEach((i) =>
      add(
        ring(0.28 + i * 0.2, 0.025),
        m.neon,
        [0.5 + i * 0.25, 5.5 + i * 0.75, -0.6 - i * 0.2],
        [P / 2 - 0.35, 0, 0]
      )
    );
  },
  /** Quiet: a thin runner, all blade. */
  knife(m, { add, rod, leg }) {
    leg([0.5, 3.1, -0.4], [0.9, 2.3, 1.1], [0.7, 0.3, 0.9], 0.26);
    leg([-0.5, 3.1, -0.4], [-0.8, 1.8, -1.0], [-0.7, 0.4, -2.2], 0.26);
    add(
      slab(
        [
          [1.5, 4.3],
          [0.9, 5.2],
          [-0.5, 5.0],
          [-1.1, 3.5],
          [-0.3, 2.9],
          [0.5, 3.4],
        ],
        1.1,
        0.26
      ),
      m.armour
    );
    const hood = new THREE.ConeGeometry(0.5, 1.9, 5);
    hood.scale(0.9, 1, 1.3);
    add(hood, m.plate2, [0, 5.6, 0.7], [1.15, 0, 0]);
    add(box(0.42, 0.07, 0.06), m.hot, [0, 5.35, 1.35], [0.5, 0, 0]);
    const blades = new THREE.Group();
    const blade = (at, rot, k) => {
      const g = new THREE.Group();
      blades.add(g);
      g.position.set(...at);
      g.rotation.set(...rot);
      g.scale.setScalar(k);
      add(
        side(
          [
            [0, -0.32],
            [0.3, 0.34],
            [3.4, 0.5],
            [5.0, 0.05],
            [3.0, -0.3],
          ],
          0.1,
          0.05
        ),
        m.chrome,
        [0, 0, 0],
        [0, 0, 0],
        g
      );
      pair((s) =>
        add(box(0.02, 0.07, 4.0), m.hot, [s * 0.1, -0.22, 2.1], [0, 0, 0], g)
      );
      add(cyl(0.3, 0.3, 0.5), m.plate2, [0, 0, -0.1], [P / 2, 0, 0], g);
    };
    rod([0.7, 4.7, 0.2], [1.5, 3.9, 1.0], 0.2, m.plate2, 0.15);
    rod([-0.7, 4.7, 0.2], [-1.4, 5.5, -0.6], 0.2, m.plate2, 0.15);
    blade([1.5, 3.9, 1.0], [-0.12, -0.12, 0], 0.95);
    blade([-1.4, 5.5, -0.6], [-0.75, 0.1, 0], 0.9);
    add(
      side(
        [
          [-0.6, 4.9],
          [-2.6, 4.4],
          [-3.6, 3.2],
          [-2.2, 3.7],
          [-0.8, 3.7],
        ],
        0.1,
        0.04
      ),
      m.plate2
    );
    add(box(0.04, 0.05, 2.4), m.neon, [0.08, 4.35, -1.9], [-0.35, 0, 0]);
    return blades;
  },
  /** Overwatch: a command turret under a great dish, its laser on the target. */
  fireControl(m, { add, rod, leg }) {
    pair((s) =>
      leg([s * 0.9, 2.8, -0.5], [s * 1.3, 1.9, 0.5], [s * 1.3, 0.3, -0.4], 0.38)
    );
    add(
      slab(
        [
          [1.3, 3.1],
          [1.0, 4.3],
          [-1.0, 4.6],
          [-1.7, 3.6],
          [-0.9, 2.5],
          [0.7, 2.6],
        ],
        2.1,
        0.3
      ),
      m.armour
    );
    add(box(1.1, 0.1, 0.06), m.hot, [0, 3.85, 1.28], [-0.25, 0, 0]);
    add(cyl(0.4, 0.6, 1.0), m.plate2, [0, 4.9, -0.4]);
    const d = new THREE.Group();
    d.position.set(0, 6.5, 0);
    d.rotation.x = -0.18;
    const dish = new THREE.SphereGeometry(2.3, 48, 20, 0, 6.3, 0, 0.95);
    const shell = m.armour.clone();
    shell.side = THREE.DoubleSide;
    add(dish, shell, [0, 0, 1.6], [-P / 2, 0, 0], d);
    add(ring(1.87, 0.07), m.neon, [0, 0, 0.26], [0, 0, 0], d);
    add(ring(1.2, 0.03), m.neon, [0, 0, -0.3], [0, 0, 0], d);
    [0.5, 2.6, 4.7].forEach((a) =>
      rod(
        [Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0.2],
        [0, 0, 1.9],
        0.05,
        m.chrome,
        0.05,
        d
      )
    );
    add(ball(0.3), m.hot, [0, 0, 1.95], [0, 0, 0], d);
    pair((s) => {
      add(box(0.6, 0.9, 1.7), m.plate2, [s * 1.45, 3.9, 0.1]);
      add(cyl(0.24, 0.24, 0.1), m.hot, [s * 1.45, 4.0, 1.0], [P / 2, 0, 0]);
      add(box(0.04, 0.05, 1.3), m.neon, [s * 1.77, 4.2, 0.1]);
    });
    rod([-1.45, 4.0, 1.0], [-1.45, 4.0, 6.0], 0.02, m.hot);
    return d;
  },
  /** Overwatch: two rails as long as a street, and a man-sized sight. */
  railGun(m, { add, rod, leg }) {
    pair((s) => {
      leg(
        [s * 0.9, 2.7, -0.8],
        [s * 1.5, 1.8, 0.2],
        [s * 1.6, 0.3, -0.5],
        0.42
      );
      rod([s * 0.8, 2.6, -1.4], [s * 1.6, 0.1, -3.2], 0.16, m.plate2, 0.1);
    });
    add(
      slab(
        [
          [1.0, 2.9],
          [0.8, 4.2],
          [-1.4, 4.5],
          [-2.2, 3.6],
          [-1.5, 2.5],
          [0.5, 2.4],
        ],
        1.9,
        0.3
      ),
      m.armour
    );
    add(box(0.7, 0.09, 0.06), m.hot, [0, 3.7, 1.0], [-0.1, 0, 0]);
    const g = new THREE.Group();
    g.position.set(0, 5.1, -0.6);
    pair((s) => {
      add(
        side(
          [
            [-2.6, -0.4],
            [-2.3, 0.42],
            [5.4, 0.3],
            [6.0, 0],
            [5.4, -0.26],
          ],
          0.34,
          0.07
        ),
        m.armour,
        [s * 0.48, 0, 0],
        [0, 0, 0],
        g
      );
      add(box(0.05, 0.12, 6.6), m.hot, [s * 0.27, 0, 2.0], [0, 0, 0], g);
      add(box(0.03, 0.05, 6.2), m.neon, [s * 0.7, 0.12, 1.8], [0, 0, 0], g);
    });
    [-1.8, -0.4, 1.0, 2.4, 3.8].forEach((z) => {
      add(box(1.5, 0.95, 0.26), m.plate2, [0, 0, z], [0, 0, 0], g);
      add(box(1.0, 0.05, 0.06), m.neon, [0, 0.5, z + 0.12], [0, 0, 0], g);
    });
    add(cyl(0.34, 0.34, 1.9), m.plate2, [0, 1.05, -0.3], [P / 2, 0, 0], g);
    add(cyl(0.27, 0.27, 0.04), m.hot, [0, 1.05, 0.67], [P / 2, 0, 0], g);
    add(ring(0.35, 0.04), m.neon, [0, 1.05, 0.66], [0, 0, 0], g);
    add(box(0.2, 0.5, 0.5), m.frame, [0, 0.65, -0.3], [0, 0, 0], g);
    g.rotation.x = -0.08;
    add(cyl(0.45, 0.6, 0.9), m.plate2, [0, 4.5, -0.5]);
    return g;
  },
  /** Chicken-walker: a wedge cockpit, reverse knees, two guns. */
  scout(m, { add, rod, leg }) {
    add(
      slab(
        [
          [1.9, 3.5],
          [1.2, 4.35],
          [-0.7, 4.6],
          [-1.5, 4.1],
          [-1.0, 3.2],
          [0.9, 3.0],
        ],
        1.9,
        0.3
      ),
      m.armour
    );
    add(box(1.0, 0.09, 0.08), m.hot, [0, 3.92, 1.6], [0.6, 0, 0]);
    pair((s) => {
      leg(
        [s * 1.05, 3.6, -0.3],
        [s * 1.2, 2.0, -1.5],
        [s * 1.2, 0.3, 0.1],
        0.3
      );
      rod([s * 0.95, 3.35, 0.6], [s * 0.95, 3.3, 3.0], 0.13, m.chrome, 0.1);
      add(cyl(0.19, 0.19, 0.4), m.frame, [s * 0.95, 3.3, 2.9], [P / 2, 0, 0]);
      add(box(0.04, 0.05, 1.9), m.neon, [s * 0.98, 4.1, -0.2], [0.08, 0, 0]);
      rod([s * 0.5, 4.3, -1.1], [s * 0.6, 5.3, -1.9], 0.13, m.chrome);
    });
    rod([0.35, 4.4, -0.4], [0.35, 5.9, -0.7], 0.025, m.chrome);
  },
  /** All legs: a small hot-rod body caught mid-stride, big raked stacks. */
  strider(m, { add, rod, leg }) {
    add(
      slab(
        [
          [1.5, 5.1],
          [0.8, 5.7],
          [-1.0, 5.7],
          [-1.4, 5.1],
          [-0.8, 4.6],
          [1.0, 4.5],
        ],
        1.5,
        0.24
      ),
      m.armour
    );
    add(box(0.8, 0.08, 0.08), m.hot, [0, 5.35, 1.25], [0.6, 0, 0]);
    leg([0.8, 4.9, 0], [1.0, 3.4, 1.9], [1.0, 0.3, 2.3], 0.27);
    leg([-0.8, 4.9, 0], [-1.0, 2.9, -0.7], [-1.0, 0.5, -2.8], 0.27);
    pair((s) =>
      [0, 1].forEach((i) =>
        rod(
          [s * (0.35 + i * 0.35), 5.5, -0.6 - i * 0.25],
          [s * (0.45 + i * 0.45), 6.9 - i * 0.35, -1.9 - i * 0.25],
          0.15,
          m.chrome,
          0.19
        )
      )
    );
    pair((s) =>
      [0, 1].forEach((i) =>
        add(
          ring(0.17, 0.03),
          m.neon,
          [s * (0.45 + i * 0.45), 6.92 - i * 0.35, -1.92 - i * 0.25],
          [P / 2 - 0.75, 0, 0]
        )
      )
    );
    rod([-0.7, 4.8, 0.8], [-0.7, 4.75, 2.5], 0.12, m.chrome, 0.1);
    rod([0.7, 4.8, 0.8], [0.7, 4.75, 2.5], 0.12, m.chrome, 0.1);
  },
  /** Hunched under a rail lance longer than it is. */
  lancer(m, { add, rod, leg }) {
    pair((s) => {
      leg(
        [s * 0.95, 2.6, -0.5],
        [s * 1.35, 1.7, 0.5],
        [s * 1.35, 0.3, -0.5],
        0.4
      );
      add(ball(0.62), m.armour, [s * 1.4, 4.0, -0.3]);
    });
    add(
      slab(
        [
          [1.1, 3.6],
          [0.5, 4.7],
          [-0.9, 4.9],
          [-1.6, 4.0],
          [-1.1, 2.6],
          [0.6, 2.5],
        ],
        2.1,
        0.34
      ),
      m.armour
    );
    add(
      facet(
        [
          [-0.4, 0],
          [0.4, 0],
          [0.45, 0.55],
          [-0.45, 0.55],
        ],
        0.8,
        0.14
      ),
      m.plate2,
      [0, 4.3, 0.7]
    );
    add(box(0.62, 0.08, 0.06), m.hot, [0, 4.62, 1.13]);
    // the lance, carried on the near side
    const z0 = -1.6;
    add(
      slab(
        [
          [0.8, -0.4],
          [1.0, 0.1],
          [0.4, 0.45],
          [-1.6, 0.45],
          [-1.9, 0],
          [-1.4, -0.45],
        ],
        0.75,
        0.14
      ),
      m.plate2,
      [-1.45, 3.1, 0.2]
    );
    pair((s) => {
      add(box(0.14, 0.2, 5.4), m.chrome, [-1.45 + s * 0.24, 3.15, 3.2]);
      add(box(0.06, 0.07, 5.0), m.neon, [-1.45 + s * 0.14, 3.15, 3.2]);
    });
    [1.4, 2.6, 3.8, 5.0].forEach((z) =>
      add(box(0.8, 0.42, 0.16), m.armour, [-1.45, 3.15, z])
    );
    add(cyl(0.4, 0.4, 0.9), m.frame, [0.5, 4.6, z0 + 0.4], [P / 2, 0, 0]);
    add(ring(0.3, 0.035), m.neon, [0.5, 4.6, z0 - 0.06]);
  },
  /** A demolition walker swinging a ball on a crane. */
  wrecker(m, { add, rod, leg }) {
    pair((s) => {
      leg(
        [s * 1.2, 3.1, -0.4],
        [s * 1.75, 2.1, 0.6],
        [s * 1.7, 0.3, -0.3],
        0.5
      );
      [0, 1, 2].forEach((i) => {
        rod(
          [s * 0.95, 4.6, -0.7 - i * 0.42],
          [s * 1.5, 6.6 - i * 0.4, -1.5 - i * 0.5],
          0.17,
          m.chrome,
          0.21
        );
        add(
          ring(0.17, 0.045),
          m.hot,
          [s * 1.5, 6.62 - i * 0.4, -1.52 - i * 0.5],
          [P / 2 - 0.4, 0, 0]
        );
      });
    });
    add(
      slab(
        [
          [1.5, 3.6],
          [0.9, 4.8],
          [-1.2, 5.0],
          [-1.9, 4.1],
          [-1.4, 2.9],
          [0.9, 2.7],
        ],
        2.7,
        0.4
      ),
      m.armour
    );
    add(box(1.2, 0.1, 0.06), m.hot, [0, 4.25, 1.32], [0.5, 0, 0]);
    pair((s) =>
      add(
        facet(
          [
            [0, -0.6],
            [0.6, -0.4],
            [0.7, 0.5],
            [0, 0.7],
          ].map(([x, y]) => [x * s, y]),
          1.8,
          0.16
        ),
        m.plate2,
        [s * 1.4, 3.9, -0.2]
      )
    );
    const tip = [0, 6.6, 4.1];
    pair((s) =>
      rod([s * 0.5, 4.7, 0.2], [s * 0.12, tip[1], tip[2]], 0.13, m.chrome)
    );
    [0.25, 0.5, 0.75].forEach((t) =>
      rod(
        [-0.5 + t * 0.4, 4.7 + t * 1.9, 0.2 + t * 3.9],
        [0.5 - t * 0.4, 4.7 + t * 1.9, 0.2 + t * 3.9],
        0.06,
        m.chrome
      )
    );
    rod(tip, [0, 3.2, 4.3], 0.05, m.neon);
    add(ball(0.95), m.plate2, [0, 2.4, 4.3]);
    for (let i = 0; i < 26; i++) {
      const a = Math.acos(1 - (2 * (i + 0.5)) / 26);
      const b = i * 2.4;
      const d = new THREE.Vector3(
        Math.sin(a) * Math.cos(b),
        Math.cos(a),
        Math.sin(a) * Math.sin(b)
      );
      const c = add(new THREE.ConeGeometry(0.15, 0.42, 5), m.chrome);
      c.position.set(0, 2.4, 4.3).addScaledVector(d, 1.08);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    }
  },
  /** Six spinning barrels with a drum of shells, and legs to carry them. */
  chainGun(m, { add, rod, leg }) {
    pair((s) => {
      leg(
        [s * 1.05, 3.0, -0.8],
        [s * 1.6, 2.0, 0.2],
        [s * 1.6, 0.3, -0.9],
        0.44
      );
      add(ball(0.6), m.armour, [s * 1.35, 4.3, -0.7]);
    });
    add(
      slab(
        [
          [0.9, 3.5],
          [0.6, 4.7],
          [-1.1, 5.0],
          [-1.9, 4.1],
          [-1.4, 2.8],
          [0.5, 2.6],
        ],
        2.1,
        0.34
      ),
      m.armour
    );
    add(box(0.7, 0.09, 0.06), m.hot, [0, 4.55, 0.78], [0.2, 0, 0]);
    // the gun: a barrel cluster as long as the mech is tall
    const g = new THREE.Group();
    g.position.set(-1.0, 3.0, 1.0);
    add(cyl(0.95, 0.95, 1.3, 12), m.armour, [0, 0, 0], [P / 2, 0, 0], g);
    add(ring(0.96, 0.05), m.neon, [0, 0, 0.5], [0, 0, 0], g);
    add(cyl(0.2, 0.2, 4.2), m.frame, [0, 0, 2.4], [P / 2, 0, 0], g);
    for (let i = 0; i < 6; i++) {
      const a = (i * P) / 3 + 0.25;
      const x = Math.cos(a) * 0.52;
      const y = Math.sin(a) * 0.52;
      add(cyl(0.18, 0.2, 4.4, 18), m.chrome, [x, y, 2.6], [P / 2, 0, 0], g);
      add(cyl(0.13, 0.13, 0.03, 18), m.hot, [x, y, 4.82], [P / 2, 0, 0], g);
    }
    [1.5, 3.0, 4.4].forEach((z) =>
      add(cyl(0.82, 0.82, 0.2, 24), m.plate2, [0, 0, z], [P / 2, 0, 0], g)
    );
    add(ring(0.83, 0.035), m.neon, [0, 0, 4.52], [0, 0, 0], g);
    // the drum on its back, and the belt over its shoulder
    add(cyl(1.05, 1.05, 1.5, 28), m.plate2, [0.2, 4.6, -1.9], [0, 0, P / 2]);
    pair((s) =>
      add(ring(0.8, 0.045), m.neon, [0.2 + s * 0.77, 4.6, -1.9], [0, P / 2, 0])
    );
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      add(
        box(0.5, 0.2, 0.17),
        i % 2 ? m.chrome : m.armour,
        [
          -0.2 - t * 0.8,
          5.45 + Math.sin(t * P) * 0.5 - t * 1.6,
          -1.3 + t * 2.1,
        ],
        [0.3 + t * 1.1, 0, 0]
      );
    }
    rod([0.9, 4.9, -0.9], [1.0, 6.4, -1.3], 0.03, m.chrome);
    return g;
  },
  /** A bent little picker: one great claw, one lamp, a back full of scrap. */
  scavenger(m, { add, rod, leg }) {
    pair((s) =>
      leg(
        [s * 0.8, 2.7, -0.6],
        [s * 1.25, 1.9, -1.7],
        [s * 1.1, 0.3, -0.4],
        0.3
      )
    );
    add(
      slab(
        [
          [1.4, 3.3],
          [0.7, 4.1],
          [-1.0, 3.9],
          [-1.5, 3.0],
          [-0.8, 2.3],
          [0.9, 2.5],
        ],
        1.7,
        0.3
      ),
      m.armour
    );
    // one round lamp for a face
    add(cyl(0.6, 0.64, 0.45, 24), m.plate2, [-0.2, 3.4, 1.5], [P / 2, 0, 0]);
    add(cyl(0.36, 0.36, 0.04, 24), m.hot, [-0.2, 3.4, 1.74], [P / 2, 0, 0]);
    add(ring(0.55, 0.045), m.neon, [-0.2, 3.4, 1.73]);
    // the claw: shoulder, elbow, wrist, three fingers
    const el = [1.5, 5.4, 1.6];
    const wr = [0.9, 3.9, 3.9];
    add(ball(0.5), m.armour, [1.0, 3.8, -0.1]);
    rod([1.0, 3.8, -0.1], el, 0.26, m.plate2, 0.22);
    add(cyl(0.34, 0.34, 0.75, 20), m.chrome, el, [0, 0, P / 2]);
    rod(el, wr, 0.22, m.armour, 0.28);
    rod([1.18, 5.4, 1.7], [0.6, 4.0, 3.8], 0.05, m.neon);
    add(ball(0.42), m.frame, wr);
    [0, 1, 2].forEach((i) => {
      const a = (i * 2 * P) / 3 + 0.5;
      const k = [
        wr[0] + Math.cos(a) * 0.85,
        wr[1] - 0.55 + Math.sin(a) * 0.5,
        wr[2] + 0.75,
      ];
      const t = [wr[0] + Math.cos(a) * 0.25, wr[1] - 1.5, wr[2] + 1.15];
      rod(wr, k, 0.17, m.chrome, 0.14);
      rod(k, t, 0.15, m.armour, 0.03);
    });
    // a cage of other people's parts
    pair((s) => {
      rod([s * 0.95, 3.4, -0.6], [s * 1.2, 5.6, -1.5], 0.07, m.chrome);
      rod([s * 0.9, 3.0, -1.6], [s * 1.2, 5.3, -2.9], 0.07, m.chrome);
      rod([s * 1.2, 5.6, -1.5], [s * 1.2, 5.3, -2.9], 0.07, m.chrome);
    });
    rod([-1.2, 5.6, -1.5], [1.2, 5.6, -1.5], 0.07, m.chrome);
    add(box(1.3, 1.0, 1.1), m.armour, [0.3, 4.6, -1.9], [0.4, 0.5, 0.3]);
    add(cyl(0.36, 0.36, 1.7, 20), m.armour, [-0.5, 5.2, -2.0], [0.5, 0.3, 0.9]);
    add(ring(0.37, 0.04), m.neon, [-1.15, 5.65, -1.75], [0.5, P / 2, 0]);
    add(cyl(0.85, 0.85, 0.28, 8), m.chrome, [0.6, 5.5, -2.1], [0.9, 0, 0.5]);
    rod([0.2, 5.0, -2.0], [0.9, 6.7, -2.3], 0.12, m.chrome, 0.1);
    add(box(0.12, 1.3, 0.5), m.armour, [-0.1, 6.0, -2.3], [0.3, 0.6, -0.5]);
  },
  /** Two saws as tall as a man, held out in front, and a furnace between. */
  ripsaw(m, { add, rod, leg }) {
    pair((s) =>
      leg([s * 1.1, 3.1, -0.8], [s * 1.7, 2.1, 0.1], [s * 1.7, 0.3, -1.0], 0.48)
    );
    add(
      slab(
        [
          [1.2, 3.6],
          [0.7, 4.9],
          [-1.3, 5.3],
          [-2.0, 4.2],
          [-1.4, 2.8],
          [0.8, 2.7],
        ],
        2.4,
        0.4
      ),
      m.armour
    );
    add(box(0.95, 0.1, 0.06), m.hot, [0, 4.45, 1.12], [0.4, 0, 0]);
    [0, 1, 2].forEach((i) =>
      add(box(0.9 - i * 0.16, 0.07, 0.05), m.neon, [0, 3.75 - i * 0.24, 1.22])
    );
    const saw = (at, r) => {
      const g = new THREE.Group();
      g.position.set(...at);
      const teeth = 18;
      const sh = new THREE.Shape();
      for (let i = 0; i < teeth; i++) {
        const a = (i * 2 * P) / teeth;
        const b = ((i + 0.78) * 2 * P) / teeth;
        const p = (q, k) => [Math.cos(q) * r * k, Math.sin(q) * r * k];
        if (i === 0) sh.moveTo(...p(a, 0.86));
        else sh.lineTo(...p(a, 0.86));
        sh.lineTo(...p(b, 1.04));
      }
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 1,
      });
      geo.translate(0, 0, -0.05);
      geo.rotateY(P / 2);
      add(geo, m.chrome, [0, 0, 0], [0, 0, 0], g);
      pair((s) => {
        const on = (q, mat) => add(q, mat, [s * 0.12, 0, 0], [0, P / 2, 0], g);
        on(ring(r * 0.8, 0.05), m.hot);
        on(ring(r * 0.5, 0.03), m.neon);
        add(
          cyl(r * 0.26, r * 0.26, 0.2, 10),
          m.armour,
          [s * 0.14, 0, 0],
          [0, 0, P / 2],
          g
        );
      });
      b.push(g);
    };
    const b = [];
    saw([-1.35, 3.1, 3.4], 1.75);
    saw([1.35, 4.6, 3.0], 1.5);
    const far = [
      [-1.35, 3.1, 3.4],
      [1.35, 4.6, 3.0],
    ];
    [-1, 1].forEach((s, i) => {
      add(ball(0.66), m.armour, [s * 1.5, 4.6, -0.4]);
      const out = s * 1.8;
      const [, y, z] = far[i];
      rod([out, 4.6, -0.3], [out, (4.6 + y) / 2 + 0.5, 1.5], 0.3, m.plate2);
      rod([out, (4.6 + y) / 2 + 0.5, 1.5], [out, y, z], 0.24, m.armour);
      add(cyl(0.36, 0.36, 0.5, 18), m.chrome, [out, y, z], [0, 0, P / 2]);
      rod([s * 0.7, 5.0, -1.0], [s * 1.0, 6.7, -1.9], 0.2, m.chrome, 0.25);
      add(ring(0.22, 0.05), m.hot, [s * 1.0, 6.72, -1.92], [P / 2 - 0.5, 0, 0]);
    });
    const both = new THREE.Group();
    both.add(...b);
    return both;
  },
  /** A wall on legs: one tower shield and not much behind it. */
  bulwark(m, { add, leg }) {
    pair((s) => {
      leg([s * 0.95, 2.4, -0.6], [s * 1.2, 1.4, 0], [s * 1.2, 0.3, -0.7], 0.5);
      add(ball(0.8), m.armour, [s * 1.7, 4.2, -0.5]);
    });
    add(
      slab(
        [
          [0.7, 2.4],
          [0.9, 4.2],
          [0.3, 5.0],
          [-1.3, 4.9],
          [-1.5, 3.2],
          [-0.9, 2.2],
        ],
        2.6,
        0.34
      ),
      m.armour,
      [0, 0, -0.3]
    );
    add(
      facet(
        [
          [-0.45, 0],
          [0.45, 0],
          [0.5, 0.75],
          [-0.5, 0.75],
        ],
        0.9,
        0.16
      ),
      m.plate2,
      [0, 5.0, -0.2]
    );
    add(box(0.66, 0.08, 0.06), m.hot, [0, 5.42, 0.28]);
    const S = new THREE.Group();
    S.position.set(0, 0.2, 1.5);
    add(
      facet(
        [
          [-1.75, 4.9],
          [0, 5.2],
          [1.75, 4.9],
          [1.9, 3.2],
          [1.45, 1.0],
          [0, 0],
          [-1.45, 1.0],
          [-1.9, 3.2],
        ].reverse(),
        0.7,
        0.24
      ),
      m.armour,
      [0, 0, 0],
      [0, 0, 0],
      S
    );
    add(
      facet(
        [
          [-1.15, 4.3],
          [0, 4.5],
          [1.15, 4.3],
          [1.25, 3.1],
          [0.95, 1.4],
          [0, 0.7],
          [-0.95, 1.4],
          [-1.25, 3.1],
        ].reverse(),
        0.3,
        0.1
      ),
      m.plate2,
      [0, 0, 0.34],
      [0, 0, 0],
      S
    );
    add(box(0.06, 2.1, 0.05), m.neon, [0, 1.95, 0.52], [0, 0, 0], S);
    pair((s) =>
      [0, 0.45].forEach((d) =>
        add(
          box(0.95, 0.055, 0.05),
          m.neon,
          [s * 0.5, 3.75 - d, 0.52],
          [0, 0, s * 0.5],
          S
        )
      )
    );
    return S;
  },
  /** Two fat tubes on a squat tracked hull. */
  mortar(m, b) {
    tracks(m, b, 2.0);
    const t = new THREE.Group();
    t.position.set(0, 2.0, -0.3);
    b.add(
      slab(
        [
          [1.2, -0.3],
          [0.9, 0.8],
          [-0.9, 0.9],
          [-1.2, -0.3],
        ],
        2.3,
        0.26
      ),
      m.armour,
      [0, 0, 0],
      [0, 0, 0],
      t
    );
    b.add(box(0.8, 0.09, 0.06), m.hot, [0, 0.35, 1.16], [0, 0, 0], t);
    const g = new THREE.Group();
    g.position.set(0, 0.6, 0);
    g.rotation.x = 0.55;
    t.add(g);
    pair((s) => {
      b.add(cyl(0.46, 0.52, 2.6), m.plate2, [s * 0.6, 1.2, 0], [0, 0, 0], g);
      b.add(cyl(0.58, 0.58, 0.5), m.armour, [s * 0.6, 2.4, 0], [0, 0, 0], g);
      b.add(cyl(0.36, 0.36, 0.02), m.frame, [s * 0.6, 2.66, 0], [0, 0, 0], g);
      b.add(ring(0.47, 0.035), m.neon, [s * 0.6, 2.66, 0], [P / 2, 0, 0], g);
      b.add(ring(0.53, 0.025), m.neon, [s * 0.6, 1.4, 0], [P / 2, 0, 0], g);
    });
    return t;
  },
  /** Siege: four braced legs under two long barrels. */
  artillery(m, b) {
    const { add, leg } = b;
    pair((s) => {
      leg([s * 1.1, 2.0, 0.8], [s * 2.1, 2.1, 1.7], [s * 2.3, 0.3, 2.4], 0.4);
      leg(
        [s * 1.1, 2.0, -1.0],
        [s * 2.1, 2.1, -1.9],
        [s * 2.3, 0.3, -2.5],
        0.4
      );
    });
    add(
      slab(
        [
          [1.6, 1.8],
          [1.2, 2.6],
          [-1.3, 2.7],
          [-1.8, 1.9],
          [-1.2, 1.4],
          [1.1, 1.4],
        ],
        2.2,
        0.28
      ),
      m.plate2
    );
    const t = new THREE.Group();
    t.position.set(0, 2.9, -0.4);
    add(
      slab(
        [
          [1.3, -0.3],
          [1.1, 0.8],
          [-1.2, 1.2],
          [-2.0, 0.6],
          [-1.6, -0.3],
        ],
        2.0,
        0.32
      ),
      m.armour,
      [0, 0, 0],
      [0, 0, 0],
      t
    );
    add(box(0.8, 0.1, 0.06), m.hot, [0, 0.35, 1.3], [0, 0, 0], t);
    pair((s) =>
      add(box(0.05, 0.06, 2.0), m.neon, [s * 1.02, 0.45, -0.4], [0.1, 0, 0], t)
    );
    const g = new THREE.Group();
    g.position.set(0, 0.6, 0.8);
    g.rotation.x = 1.12;
    t.add(g);
    pair((s) => {
      add(cyl(0.2, 0.3, 4.6), m.chrome, [s * 0.5, 2.2, 0], [0, 0, 0], g);
      add(cyl(0.36, 0.4, 1.3), m.plate2, [s * 0.5, 0.6, 0], [0, 0, 0], g);
      add(cyl(0.34, 0.34, 0.7), m.armour, [s * 0.5, 4.5, 0], [0, 0, 0], g);
      add(ring(0.345, 0.03), m.neon, [s * 0.5, 4.4, 0], [P / 2, 0, 0], g);
      add(ring(0.345, 0.03), m.neon, [s * 0.5, 4.62, 0], [P / 2, 0, 0], g);
    });
    return t;
  },
  /** A walking fortress-church: spire, buttresses, lit windows, six legs. */
  cathedral(m, { add, rod, leg }) {
    pair((s) =>
      [2.0, 0, -2.0].forEach((z) =>
        leg(
          [s * 1.3, 2.2, z * 0.8],
          [s * 2.4, 2.6, z],
          [s * 2.5, 0.3, z * 1.15],
          0.42
        )
      )
    );
    add(
      slab(
        [
          [2.4, 2.0],
          [2.4, 4.6],
          [1.6, 5.2],
          [-2.2, 5.2],
          [-2.6, 4.6],
          [-2.6, 2.0],
          [-1.6, 1.5],
          [1.6, 1.5],
        ],
        2.6,
        0.3
      ),
      m.armour
    );
    const roof = (z, h, r, y) =>
      add(
        new THREE.ConeGeometry(r, h, 4),
        m.armour,
        [0, y + h / 2, z],
        [0, P / 4, 0]
      );
    add(box(1.7, 2.6, 1.7), m.plate2, [0, 6.2, 0.9]);
    roof(0.9, 4.2, 1.35, 7.4);
    pair((s) =>
      [2.1, -0.4, -2.1].forEach((z) => {
        add(box(0.45, 2.4, 0.45), m.plate2, [s * 1.5, 5.2, z]);
        add(
          new THREE.ConeGeometry(0.36, 1.5, 4),
          m.armour,
          [s * 1.5, 7.1, z],
          [0, P / 4, 0]
        );
        rod([s * 1.5, 6.1, z], [s * 0.7, 7.2, z * 0.4 + 0.5], 0.1, m.chrome);
      })
    );
    const lancet = (x, y, z, w, h, ry) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w, 0);
      sh.lineTo(-w, h * 0.6);
      sh.quadraticCurveTo(-w, h * 0.85, 0, h);
      sh.quadraticCurveTo(w, h * 0.85, w, h * 0.6);
      sh.lineTo(w, 0);
      add(new THREE.ShapeGeometry(sh), m.neon, [x, y, z], [0, ry, 0]);
    };
    pair((s) =>
      [1.5, 0.5, -0.5, -1.5].forEach((z) =>
        lancet(s * 1.33, 2.6, z, 0.17, 1.7, (s * P) / 2)
      )
    );
    pair((s) => lancet(s * 0.87, 5.6, 0.9, 0.2, 1.5, (s * P) / 2));
    add(ring(0.62, 0.05), m.hot, [0, 3.6, 2.43]);
    add(ring(0.3, 0.04), m.neon, [0, 3.6, 2.43]);
    for (let i = 0; i < 8; i++)
      add(
        box(0.03, 0.34, 0.03),
        m.neon,
        [
          Math.sin((i * P) / 4) * 0.46,
          3.6 + Math.cos((i * P) / 4) * 0.46,
          2.44,
        ],
        [0, 0, (-i * P) / 4]
      );
    lancet(0, 5.5, 1.77, 0.24, 1.6, 0);
  },
  /** A blade-legged crouch with a needle for a gun. */
  stalker(m, b) {
    prowler(m, b);
  },
  /** The same shape, made of light. */
  decoy(m, b, root) {
    prowler(m, b);
    const line = new THREE.LineBasicMaterial({
      color: m.neon.color,
      transparent: true,
      opacity: 0.75,
      toneMapped: false,
    });
    const skin = new THREE.MeshBasicMaterial({
      color: m.neon.color.clone().multiplyScalar(0.05),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    [...root.children].forEach((k) => {
      if (!k.isMesh) return;
      k.add(
        new THREE.LineSegments(new THREE.EdgesGeometry(k.geometry, 24), line)
      );
      k.material = skin;
      k.castShadow = false;
    });
    [1.5, 1.15, 0.8].forEach((r, i) =>
      b.add(
        ring(r, 0.025),
        i ? m.neon : m.hot,
        [0, 0.12 + i * 0.12, 0],
        [P / 2, 0, 0]
      )
    );
    b.add(cyl(0.8, 1.0, 0.18), m.frame, [0, 0.08, 0]);
  },
  /** Tall and thin, skirts to the ground, its head swept back. */
  shade(m, { add, rod }) {
    const skirt = (y, r1, r2, h) => {
      const g = cyl(r1, r2, h, 7);
      g.scale(0.85, 1, 1);
      return add(g, m.armour, [0, y, -0.2]);
    };
    skirt(1.3, 0.85, 1.35, 2.4);
    skirt(3.2, 0.7, 1.0, 1.8);
    add(
      slab(
        [
          [0.8, 4.1],
          [0.6, 5.2],
          [-0.5, 5.5],
          [-1.1, 4.8],
          [-0.8, 3.8],
        ],
        1.9,
        0.28
      ),
      m.armour
    );
    // A low helmet swept back like a stealth plane, and two long ears.
    add(
      slab(
        [
          [1.15, 5.72],
          [0.75, 6.35],
          [-0.2, 6.62],
          [-1.9, 6.5],
          [-1.2, 5.75],
          [0.2, 5.35],
        ],
        1.15,
        0.22
      ),
      m.plate2
    );
    pair((s) =>
      rod([s * 0.5, 6.2, -0.5], [s * 0.85, 7.7, -2.3], 0.1, m.armour, 0.02)
    );
    add(box(0.6, 0.09, 0.08), m.hot, [0, 5.92, 1.02], [-0.5, 0, 0]);
    pair((s) => {
      add(
        slab(
          [
            [0.5, 5.0],
            [0.1, 5.6],
            [-0.6, 5.3],
            [-0.5, 3.6],
            [0.1, 3.2],
          ],
          0.4,
          0.12
        ),
        m.plate2,
        [s * 1.2, 0, 0]
      );
      add(
        box(0.05, 3.4, 0.05),
        m.neon,
        [s * 0.72, 2.0, 0.95],
        [-0.16, 0, s * 0.1]
      );
      rod([s * 1.2, 3.6, 0.2], [s * 1.1, 3.3, 2.7], 0.16, m.chrome, 0.11);
    });
    add(ring(0.16, 0.03), m.neon, [-1.1, 3.28, 2.72]);
  },
  /** A shroud with one cold eye and one long blade. Nothing below. */
  wraith(m, { add, rod }) {
    const rag = new THREE.CylinderGeometry(0.7, 1.7, 4.4, 60, 24, true);
    const p = rag.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const u = (2.2 - y) / 4.4;
      const f = 1 + 0.2 * u * Math.sin(a * 9) + 0.1 * u * Math.sin(a * 23 + 1);
      p.setXYZ(
        i,
        p.getX(i) * f * 0.85,
        y + u * u * (0.55 * Math.sin(a * 7) + 0.4 * Math.sin(a * 13)),
        p.getZ(i) * f - u * u * 1.9
      );
    }
    rag.computeVertexNormals();
    const cloth = m.armour.clone();
    cloth.side = THREE.DoubleSide;
    cloth.roughness = 0.5;
    add(rag, cloth, [0, 3.2, 0]);
    const hood = new THREE.SphereGeometry(
      1.0,
      48,
      32,
      P / 2 + 0.6,
      2 * P - 1.2,
      0,
      2.2
    );
    hood.scale(0.85, 1.25, 1.1);
    add(hood, cloth, [0, 5.7, 0.25], [0.35, 0, 0]);
    add(
      ball(0.62),
      new THREE.MeshBasicMaterial({ color: 0x010102 }),
      [0, 5.65, 0.4]
    );
    add(ball(0.11), m.hot, [0, 5.75, 1.06]);
    add(ring(0.2, 0.02), m.neon, [0, 5.75, 1.0], [0.1, 0, 0]);
    rod([-0.8, 4.8, 0.2], [-1.2, 3.9, 1.5], 0.16, m.plate2, 0.12);
    add(
      side(
        [
          [0, 0.16],
          [4.2, 0.9],
          [4.6, 1.1],
          [3.2, 0.2],
          [0, -0.22],
        ],
        0.1,
        0.03
      ),
      m.chrome,
      [-1.2, 3.9, 1.3],
      [0.12, 0, 0]
    );
    rod([-1.2, 4.02, 1.4], [-1.2, 4.4, 5.8], 0.028, m.neon);
    [0, 1, 2].forEach((i) =>
      add(
        ring(0.5 + i * 0.35, 0.012),
        m.neon,
        [0, 0.3 - i * 0.02, -1.4],
        [P / 2, 0, 0]
      )
    );
  },
  /** A slim walker that is mostly dish. */
  spotter(m, { add, rod, leg }) {
    pair((s) =>
      leg([s * 0.7, 2.7, 0], [s * 0.95, 1.6, -0.9], [s * 0.95, 0.3, 0], 0.26)
    );
    add(
      slab(
        [
          [0.9, 2.5],
          [0.7, 3.4],
          [-0.7, 3.6],
          [-1.0, 2.8],
          [-0.6, 2.2],
        ],
        1.5,
        0.24
      ),
      m.armour
    );
    rod([0, 3.4, -0.1], [0, 4.9, -0.2], 0.17, m.chrome);
    const d = new THREE.Group();
    d.position.set(0, 5.4, 0.1);
    d.rotation.x = -0.35;
    const bowl = new THREE.SphereGeometry(2.6, 64, 24, 0, P * 2, 0, 0.8);
    const shell = m.plate2.clone();
    shell.side = THREE.DoubleSide;
    add(bowl, shell, [0, 0, 2.2], [-P / 2, 0, 0], d);
    add(ring(1.865, 0.045), m.neon, [0, 0, 0.39], [0, 0, 0], d);
    add(ring(1.1, 0.018), m.neon, [0, 0, -0.13], [0, 0, 0], d);
    pair((s) => rod([s * 1.5, 0, 0.1], [0, 0, 1.7], 0.035, m.chrome, 0.035, d));
    rod([0, -1.5, 0.1], [0, 0, 1.7], 0.035, m.chrome, 0.035, d);
    add(ball(0.18), m.hot, [0, 0, 1.75], [0, 0, 0], d);
    add(cyl(0.3, 0.3, 0.3), m.frame, [0, 3.0, 0.95], [P / 2, 0, 0]);
    add(ring(0.2, 0.035), m.hot, [0, 3.0, 1.12]);
    return d;
  },
  /** A sentry post: a mast on three thin legs and a very long rifle. */
  picket(m, { add, rod }) {
    [0.2, 2.3, 4.4].forEach((a) => {
      rod(
        [0, 3.2, 0],
        [Math.sin(a) * 1.6, 0.1, Math.cos(a) * 1.6],
        0.14,
        m.armour,
        0.07
      );
      add(cyl(0.22, 0.3, 0.14), m.plate2, [
        Math.sin(a) * 1.6,
        0.07,
        Math.cos(a) * 1.6,
      ]);
    });
    add(cyl(0.36, 0.5, 1.2), m.armour, [0, 3.4, 0]);
    add(
      slab(
        [
          [0.9, 4.0],
          [0.7, 4.9],
          [-0.9, 5.0],
          [-1.4, 4.4],
          [-0.9, 3.8],
        ],
        1.3,
        0.22
      ),
      m.armour
    );
    rod([0, 4.55, 0.6], [0, 4.55, 5.4], 0.14, m.chrome, 0.08);
    add(
      slab(
        [
          [0.9, -0.18],
          [0.9, 0.2],
          [-0.9, 0.26],
          [-0.9, -0.2],
        ],
        0.4,
        0.07
      ),
      m.plate2,
      [0, 4.55, 1.6]
    );
    add(cyl(0.16, 0.16, 0.5), m.frame, [0, 4.55, 5.3], [P / 2, 0, 0]);
    add(cyl(0.17, 0.17, 1.3), m.plate2, [0, 5.1, 1.0], [P / 2, 0, 0]);
    add(ring(0.13, 0.03), m.hot, [0, 5.1, 1.68]);
    pair((s) =>
      add(box(0.05, 0.05, 1.7), m.neon, [s * 0.67, 4.55, -0.2], [0.05, 0, 0])
    );
    rod([0, 4.9, -0.7], [0, 7.2, -0.8], 0.06, m.chrome);
    add(ball(0.13), m.neon, [0, 7.25, -0.8]);
    [0, 1, 2].forEach((i) =>
      rod(
        [-0.35 + i * 0.05, 6 + i * 0.4, -0.75],
        [0.35 - i * 0.05, 6 + i * 0.4, -0.75],
        0.025,
        m.chrome
      )
    );
  },
  /** A hangar on legs, its bay lit, three drones already out. */
  dronebay(m, { add, rod, leg }) {
    pair((s) => {
      leg([s * 1.2, 2.2, 0.9], [s * 1.9, 1.5, 1.4], [s * 1.9, 0.3, 1.0], 0.42);
      leg(
        [s * 1.2, 2.2, -1.3],
        [s * 1.9, 1.5, -1.9],
        [s * 1.9, 0.3, -1.5],
        0.42
      );
    });
    add(
      slab(
        [
          [1.5, 2.0],
          [1.9, 2.5],
          [1.2, 2.6],
          [-2.1, 2.6],
          [-2.5, 2.2],
          [-1.8, 1.6],
          [1.2, 1.6],
        ],
        3.0,
        0.18
      ),
      m.armour
    );
    add(
      slab(
        [
          [1.9, 4.5],
          [1.5, 5.1],
          [-1.9, 5.2],
          [-2.5, 4.6],
          [-2.2, 4.3],
          [1.4, 4.3],
        ],
        3.2,
        0.2
      ),
      m.armour
    );
    pair((s) =>
      add(
        slab(
          [
            [1.5, 2.5],
            [1.5, 4.4],
            [-2.3, 4.4],
            [-2.4, 2.5],
          ],
          0.5,
          0.12
        ),
        m.plate2,
        [s * 1.3, 0, 0]
      )
    );
    add(box(2.2, 1.8, 0.2), m.frame, [0, 3.5, -2.2]);
    [0, 1, 2].forEach((i) =>
      pair((s) =>
        add(box(0.05, 1.7, 0.05), m.neon, [s * 1.02, 3.45, 1.4 - i * 1.0])
      )
    );
    add(box(2.0, 0.05, 0.05), m.hot, [0, 4.3, 1.5]);
    add(box(0.07, 0.04, 2.8), m.neon, [0.4, 2.62, 0.3]);
    add(box(0.07, 0.04, 2.8), m.neon, [-0.4, 2.62, 0.3]);
    const drone = (x, y, z, k = 1) => {
      add(
        slab(
          [
            [0.7, 0],
            [0.2, 0.22],
            [-0.5, 0.16],
            [-0.6, -0.1],
            [0.2, -0.16],
          ].map(([a, b]) => [a * k, b * k]),
          0.6 * k,
          0.07
        ),
        m.armour,
        [x, y, z]
      );
      pair((s) =>
        add(
          ring(0.36 * k, 0.035),
          m.neon,
          [x + s * 0.62 * k, y + 0.05, z - 0.1],
          [P / 2, 0, 0]
        )
      );
      add(ball(0.09 * k), m.hot, [x, y + 0.02, z + 0.68 * k]);
    };
    drone(0, 3.5, 0.8, 1.05);
    drone(-1.2, 5.0, 3.5, 1.15);
    drone(0.9, 6.3, 2.2, 1.0);
    rod([1.1, 5.1, -1.6], [1.1, 6.5, -1.8], 0.04, m.chrome);
  },
  /** A gunship with no legs: one huge lens over one long rail. */
  hunterKiller(m, { add, rod }) {
    add(
      slab(
        [
          [2.0, 4.3],
          [1.4, 5.1],
          [-1.0, 5.4],
          [-3.0, 4.9],
          [-2.4, 4.1],
          [0.8, 3.6],
        ],
        1.7,
        0.34
      ),
      m.armour
    );
    add(cyl(0.95, 1.05, 0.9, 48), m.plate2, [0, 4.4, 1.7], [P / 2, 0, 0]);
    add(cyl(0.78, 0.78, 0.1, 48), m.frame, [0, 4.4, 2.15], [P / 2, 0, 0]);
    add(ring(0.8, 0.045), m.neon, [0, 4.4, 2.2]);
    add(ring(0.46, 0.035), m.hot, [0, 4.4, 2.22]);
    add(ball(0.17), m.hot, [0, 4.4, 2.2]);
    pair((s) => {
      add(
        facet(
          [
            [0, 0.25],
            [2.5, -0.35],
            [2.6, -0.65],
            [0, -0.35],
          ].map(([x, y]) => [x * s, y]),
          1.5,
          0.12
        ),
        m.armour,
        [s * 0.7, 4.7, -0.8]
      );
      add(cyl(0.6, 0.5, 1.3, 36), m.plate2, [s * 3.1, 4.2, -0.8]);
      add(ring(0.5, 0.06), m.hot, [s * 3.1, 3.5, -0.8], [P / 2, 0, 0]);
      const wash = new THREE.MeshBasicMaterial({
        color: m.neon.color.clone().multiplyScalar(0.16),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      add(new THREE.CylinderGeometry(0.46, 0.12, 2.4, 36, 1, true), wash, [
        s * 3.1,
        2.25,
        -0.8,
      ]).castShadow = false;
      add(
        side(
          [
            [-2.4, 5.2],
            [-3.4, 6.3],
            [-3.7, 6.2],
            [-3.1, 4.9],
          ],
          0.12,
          0.04
        ),
        m.armour,
        [s * 0.7, 0, 0]
      );
    });
    rod([0, 3.3, -1.2], [0, 3.3, 4.6], 0.17, m.chrome, 0.12);
    add(box(0.5, 0.4, 2.0), m.plate2, [0, 3.35, -0.2]);
    add(box(0.06, 0.06, 3.0), m.neon, [0, 3.5, 2.6]);
  },
  /** A foot soldier of a mech: plain plate, one rifle. */
  militia(m, b) {
    trooper(m, b, 0.82, false);
  },
  /** All shoulders and fists. */
  brawler(m, b) {
    trooper(m, b, 1.25, true);
  },
};

function tracks(m, { add }, w) {
  pair((s) => {
    add(
      slab(
        [
          [2.1, 0.75],
          [1.6, 0],
          [-1.7, 0],
          [-2.3, 0.75],
          [-1.8, 1.4],
          [1.6, 1.4],
        ],
        0.95,
        0.18
      ),
      m.armour,
      [s * (w - 0.5), 0, 0]
    );
    [-1.4, -0.5, 0.4, 1.3].forEach((z) =>
      add(
        cyl(0.36, 0.36, 0.14),
        m.chrome,
        [s * (w + 0.02), 0.6, z],
        [0, 0, P / 2]
      )
    );
    add(box(0.05, 0.06, 3.0), m.neon, [s * (w + 0.0), 1.18, -0.1]);
  });
  add(
    slab(
      [
        [1.7, 0.9],
        [1.0, 1.9],
        [-1.5, 2.0],
        [-2.0, 1.2],
        [-1.6, 0.6],
        [1.4, 0.5],
      ],
      2.2,
      0.26
    ),
    m.plate2
  );
}
function prowler(m, { add, rod }) {
  const blade = (hip, knee, foot) => {
    rod(hip, knee, 0.16, m.plate2, 0.22);
    rod(foot, knee, 0.03, m.armour, 0.24);
    rod(
      [knee[0] * 1.04, knee[1], knee[2]],
      [foot[0] * 1.02, foot[1] + 0.7, foot[2]],
      0.025,
      m.neon
    );
  };
  pair((s) => {
    blade([s * 0.6, 2.2, 0.7], [s * 1.9, 3.5, 1.5], [s * 2.1, 0, 2.6]);
    blade([s * 0.6, 2.2, -0.8], [s * 1.9, 3.7, -1.7], [s * 2.1, 0, -2.6]);
  });
  add(
    slab(
      [
        [2.1, 2.1],
        [1.0, 2.9],
        [-0.9, 3.2],
        [-2.4, 2.7],
        [-1.2, 1.8],
        [0.9, 1.6],
      ],
      1.4,
      0.32
    ),
    m.armour
  );
  add(
    slab(
      [
        [0.9, 3.0],
        [0, 3.7],
        [-1.8, 3.9],
        [-1.4, 3.1],
      ],
      0.5,
      0.12
    ),
    m.plate2
  );
  add(box(0.5, 0.08, 0.07), m.hot, [0, 2.42, 1.72], [0.6, 0, 0]);
  rod([0, 1.85, 0.6], [0, 1.85, 4.9], 0.11, m.chrome, 0.045);
  add(box(0.04, 0.04, 2.4), m.neon, [0, 2.0, 2.6]);
}
/** An upright mech `k` wide; a fighter has fists, a soldier a rifle. */
function trooper(m, { add, rod, leg }, k, isFighter) {
  const w = k;
  pair((s) =>
    leg(
      [s * 0.62 * w, 2.6, 0],
      [s * 0.85 * w, 1.5, 0.35],
      [s * 0.9 * w, 0.3, -0.1],
      0.38 * w
    )
  );
  add(
    slab(
      [
        [0.7, 4.7],
        [0.9, 4.0],
        [0.5, 2.7],
        [-0.6, 2.6],
        [-1.0, 3.8],
        [-0.8, 4.8],
      ],
      2.0 * w,
      0.3
    ),
    m.armour
  );
  add(
    facet(
      [
        [-0.55, 0.55],
        [0.55, 0.55],
        [0.4, -0.5],
        [-0.4, -0.5],
      ].reverse(),
      0.3,
      0.1
    ),
    m.plate2,
    [0, 3.95, 0.82],
    [-0.1, 0, 0]
  );
  add(ring(0.15, 0.03), m.neon, [0, 4.0, 1.0]);
  add(
    slab(
      [
        [0.5, -0.3],
        [0.6, 0.2],
        [0.2, 0.55],
        [-0.5, 0.45],
        [-0.5, -0.3],
      ],
      0.8,
      0.16
    ),
    m.armour,
    [0, 5.1, 0.1]
  );
  add(box(0.6, 0.1, 0.06), m.hot, [0, 5.18, 0.68]);
  pair((s) => {
    add(
      slab(
        [
          [0.8, 4.5],
          [0.6, 5.2],
          [-0.6, 5.3],
          [-0.9, 4.5],
          [-0.5, 3.9],
          [0.5, 3.9],
        ],
        0.95 * w,
        0.24
      ),
      m.armour,
      [s * 1.55 * w, 0, 0]
    );
    add(box(0.5 * w, 0.06, 0.05), m.neon, [s * 1.6 * w, 4.3, 0.86]);
  });
  if (isFighter) {
    pair((s) => {
      const f = s < 0 ? 1.7 : 1.1;
      const y = s < 0 ? 3.1 : 2.5;
      rod([s * 1.65 * w, 4.2, 0], [s * 1.85 * w, y, f - 0.9], 0.28, m.frame);
      add(
        slab(
          [
            [0.9, -0.5],
            [0.95, 0.4],
            [0.3, 0.65],
            [-0.9, 0.5],
            [-0.9, -0.5],
          ],
          1.25,
          0.26
        ),
        m.armour,
        [s * 1.85 * w, y, f]
      );
      [-0.36, 0, 0.36].forEach((x) =>
        add(box(0.28, 0.75, 0.4), m.chrome, [
          s * 1.85 * w + x,
          y - 0.05,
          f + 1.0,
        ])
      );
      add(box(0.9, 0.06, 0.05), m.neon, [s * 1.85 * w, y + 0.62, f + 0.35]);
    });
    pair((s) =>
      rod([s * 0.5, 4.6, -0.9], [s * 0.75, 6.1, -1.3], 0.2, m.chrome, 0.24)
    );
  } else {
    rod([-1.35, 4.2, 0], [-1.3, 3.3, 1.0], 0.2, m.plate2);
    rod([1.35, 4.2, 0], [0.2, 3.2, 1.9], 0.2, m.plate2);
    add(
      slab(
        [
          [1.3, 0],
          [1.2, 0.3],
          [-1.2, 0.36],
          [-1.5, -0.3],
          [-0.4, -0.2],
        ],
        0.42,
        0.08
      ),
      m.plate2,
      [-1.15, 3.3, 1.3]
    );
    rod([-1.15, 3.42, 2.2], [-1.15, 3.42, 4.2], 0.1, m.chrome);
    add(box(0.05, 0.05, 1.6), m.neon, [-1.37, 3.42, 1.2]);
  }
}

/** One mech. `look`: neon, and the armour tones (a paint). */
export function buildUnit(id, { neon, armour, second }, env) {
  const g = new THREE.Group();
  const m = mats({
    neon,
    env,
    gain: 2.2,
    isWorn: true,
    armour: armour ?? 0x3d4450,
    second: second ?? 0x272c36,
  });
  const part = UNIT[id](m, bench(m, g), g);
  if (part) g.add(part);
  return g;
}
export const UNIT_IDS = Object.keys(UNIT);
