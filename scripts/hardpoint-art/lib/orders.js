// The orders: each one lit moment, no mech portrait.
import * as THREE from "three";
import { buildUnit } from "/lib/units.js";
import { facet, mats, plate } from "/models/mech.js";

const P = Math.PI;
const pair = (f) => [1, -1].forEach(f);
const V = (...a) => new THREE.Vector3(...a);

/** Lights that add up: beams, sparks, shock rings. */
const glow = (col, k = 1, o = {}) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(col).multiplyScalar(k),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
    ...o,
  });

/** A fade along a beam's length, bright at `from` (0 bottom, 1 top). */
function fade(from) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, from ? 0 : 256, 0, from ? 256 : 0);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.5, "#555");
  g.addColorStop(1, "#000");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}

/** A bubble of light: clear in the middle, bright at its edge. */
function bubble(col, k) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 70, 128, 128, 126);
  g.addColorStop(0, "#000");
  g.addColorStop(0.8, "#3a3a3a");
  g.addColorStop(1, "#fff");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.MeshMatcapMaterial({
    matcap: new THREE.CanvasTexture(c),
    color: new THREE.Color(col).multiplyScalar(k),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

function bolt(add, a, b, mat, r, rnd, sway = 0.5) {
  const pts = [];
  for (let i = 0; i <= 9; i++) {
    const p = a.clone().lerp(b, i / 9);
    if (i && i < 9)
      p.add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(sway));
    pts.push(p);
  }
  for (let i = 0; i < 9; i++) {
    const d = pts[i + 1].clone().sub(pts[i]);
    const k = add(new THREE.CylinderGeometry(r, r, d.length(), 6), mat);
    k.position.copy(pts[i]).addScaledVector(d, 0.5);
    k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  }
}

export const ORDER_SCENE = {
  /** Ranging Shot: one shell down, and the sight closing on what it found. */
  rangingShot({ add, m, hot, neon, n, unit, rnd }) {
    const u = unit("brawler", true);
    u.scale.setScalar(0.85);
    [2.6, 3.7].forEach((r, i) =>
      add(
        new THREE.TorusGeometry(r, i ? 0.05 : 0.09, 10, 120),
        i ? neon : hot,
        [0, 3.0, 2.6]
      )
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * P) / 2;
      add(
        new THREE.BoxGeometry(0.1, 1.9, 0.06),
        hot,
        [Math.sin(a) * 3.1, 3.0 + Math.cos(a) * 3.1, 2.6],
        [0, 0, -a]
      );
    }
    for (let i = 0; i < 48; i++) {
      const a = (i * P) / 24;
      add(
        new THREE.BoxGeometry(0.03, i % 4 ? 0.16 : 0.34, 0.03),
        neon,
        [Math.sin(a) * 3.95, 3.0 + Math.cos(a) * 3.95, 2.6],
        [0, 0, -a]
      );
    }
    for (let i = 0; i < 40; i++) {
      const a = rnd() * 6.3;
      const r = 1 + rnd() * 2.4;
      add(
        new THREE.BoxGeometry(0.07, 0.07, 0.4 + rnd() * 0.7),
        i % 3 ? neon : hot,
        [Math.cos(a) * r, rnd() * 1.6, Math.sin(a) * r],
        [-0.9, -a, 0]
      );
    }
    add(
      new THREE.CylinderGeometry(0.14, 0.5, 9, 24, 1, true),
      glow(n, 0.35, { map: fade(0) }),
      [-2.2, 4.8, -1.4],
      [0, 0, 0.5]
    );
  },
  /** Rigged: charges strapped to a mech that looks like any other. */
  rigged({ add, m, hot, neon, n, unit, rnd }) {
    const u = unit("militia");
    u.position.set(0, 0, 0);
    const line = (a, b, r, mat) => {
      const d = V(...b).sub(V(...a));
      const k = add(new THREE.CylinderGeometry(r, r, d.length(), 8), mat);
      k.position.copy(V(...a)).addScaledVector(d, 0.5);
      k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    };
    const at = [
      [0.1, 3.3, 1.9],
      [1.45, 3.9, 0.9],
      [-1.35, 2.6, 1.2],
      [0.9, 1.6, 1.3],
    ];
    at.forEach(([x, y, z], i) => {
      const g = new THREE.Group();
      const part = (geo, mat, p, rot = [0, 0, 0]) => {
        const k = new THREE.Mesh(geo, mat);
        k.position.set(...p);
        k.rotation.set(...rot);
        g.add(k);
      };
      [-0.3, 0, 0.3].forEach((dx) =>
        part(new THREE.CylinderGeometry(0.17, 0.17, 1.1, 20), m.plate2, [
          dx,
          0,
          0,
        ])
      );
      part(new THREE.BoxGeometry(1.05, 0.2, 0.42), m.armour, [0, 0.25, 0]);
      part(new THREE.BoxGeometry(1.05, 0.12, 0.42), m.armour, [0, -0.3, 0]);
      part(new THREE.BoxGeometry(0.5, 0.36, 0.12), m.frame, [0, 0, 0.22]);
      part(new THREE.SphereGeometry(0.13, 20, 16), hot, [0, 0.02, 0.31]);
      g.position.set(x, y, z);
      g.rotation.set(0.1, x * 0.35, (i - 1.5) * 0.22);
      add.group(g);
      add(new THREE.SphereGeometry(0.62, 24, 18), glow(n, 0.1), [
        x,
        y,
        z + 0.2,
      ]);
    });
    at.slice(1).forEach((p) =>
      bolt(add, V(...at[0]), V(...p), neon, 0.035, rnd, 0.5)
    );
    line([0.1, 3.9, 1.9], [0.5, 6.6, 0.4], 0.03, m.chrome);
    add(new THREE.SphereGeometry(0.1, 16, 12), hot, [0.5, 6.65, 0.4]);
    [1.6, 2.6].forEach((r, i) =>
      add(
        new THREE.TorusGeometry(r, 0.03, 8, 100),
        i ? neon : hot,
        [0, 0.06, 0],
        [P / 2, 0, 0]
      )
    );
  },
  /** Turncoat: a puppet on strings of light, its gun swung the wrong way. */
  turncoat({ add, m, hot, neon, n, unit, rnd }) {
    const u = unit("brawler", true);
    u.scale.setScalar(0.92);
    u.rotation.y += 0.35;
    const hand = V(0, 9.6, 0.6);
    const bar = (rot) =>
      add(
        new THREE.BoxGeometry(5.2, 0.2, 0.28),
        m.armour,
        [0, 9.4, 0.6],
        [0, rot, 0]
      );
    bar(0.35);
    bar(0.35 + P / 2);
    add(new THREE.SphereGeometry(0.3, 24, 18), hot, [0, 9.6, 0.6]);
    [
      [2.4, 4.6, -0.4],
      [-2.4, 4.6, 0.9],
      [0.6, 5.6, 2.2],
      [-0.5, 5.4, -1.2],
      [1.6, 3.2, 2.2],
      [-1.9, 2.9, 2.0],
    ].forEach((p, i) => {
      const top = hand
        .clone()
        .add(
          V(
            Math.cos(i * 1.57 + 0.35) * 2.4,
            -0.2,
            -Math.sin(i * 1.57 + 0.35) * 2.4
          )
        );
      bolt(add, top, V(...p), i % 2 ? neon : hot, 0.03, rnd, 0.12);
      add(new THREE.SphereGeometry(0.12, 16, 12), hot, p);
    });
    add(
      new THREE.ConeGeometry(3.4, 9.4, 48, 1, true),
      glow(n, 0.16, { map: fade(1) }),
      [0, 4.7, 0.4]
    );
    [2.4, 3.3].forEach((r) =>
      add(
        new THREE.TorusGeometry(r, 0.035, 8, 100),
        neon,
        [0, 0.06, 0],
        [P / 2, 0, 0]
      )
    );
  },
  /** Tripwire: two posts, one line of light, and a boot about to find it. */
  tripwire({ add, m, hot, neon, n, unit, rnd }) {
    const u = unit("scout", true);
    u.position.set(0, 0, -2.4);
    u.scale.setScalar(0.95);
    pair((s) => {
      const x = s * 3.3;
      add(new THREE.CylinderGeometry(0.34, 0.6, 0.5, 6), m.armour, [
        x,
        0.25,
        1.6,
      ]);
      add(new THREE.CylinderGeometry(0.2, 0.28, 2.6, 6), m.plate2, [
        x,
        1.6,
        1.6,
      ]);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 6), m.armour, [
        x,
        3.0,
        1.6,
      ]);
      add(new THREE.SphereGeometry(0.2, 24, 18), hot, [x, 3.4, 1.6]);
      [1.1, 1.7, 2.3].forEach((y) =>
        add(
          new THREE.TorusGeometry(0.3, 0.035, 8, 40),
          neon,
          [x, y, 1.6],
          [P / 2, 0, 0]
        )
      );
    });
    [1.1, 1.7, 2.3].forEach((y, i) => {
      add(new THREE.BoxGeometry(6.4, 0.05, 0.05), i === 1 ? hot : neon, [
        0,
        y,
        1.6,
      ]);
      add(new THREE.PlaneGeometry(6.4, 0.7), glow(n, i === 1 ? 0.14 : 0.07), [
        0,
        y,
        1.6,
      ]);
    });
    for (let i = 0; i < 22; i++)
      add(
        new THREE.BoxGeometry(0.04, 0.04, 0.5 + rnd() * 0.8),
        i % 3 ? neon : hot,
        [(rnd() - 0.5) * 1.6, 1.7 + (rnd() - 0.5) * 1.4, 1.6 + rnd() * 1.2],
        [(rnd() - 0.5) * 2, (rnd() - 0.5) * 2, 0]
      );
    add(new THREE.BoxGeometry(7.4, 0.02, 1.2), glow(n, 0.14), [0, 0.04, 1.6]);
  },
  /** Rerun: the same order card, three times over, down a line of light. */
  rerun({ add, m, hot, neon, n }) {
    [0, 1, 2].forEach((i) => {
      const g = new THREE.Group();
      const part = (geo, mat, p = [0, 0, 0], rot = [0, 0, 0]) => {
        const k = new THREE.Mesh(geo, mat);
        k.position.set(...p);
        k.rotation.set(...rot);
        g.add(k);
      };
      part(new THREE.BoxGeometry(3.3, 4.6, 0.22), m.armour);
      part(new THREE.BoxGeometry(2.8, 4.1, 0.08), m.plate2, [0, 0, 0.12]);
      pair((s) => {
        part(new THREE.BoxGeometry(0.06, 4.5, 0.06), neon, [s * 1.6, 0, 0.14]);
        part(new THREE.BoxGeometry(3.2, 0.06, 0.06), neon, [0, s * 2.25, 0.14]);
      });
      // a loop with an arrow's head
      part(
        new THREE.TorusGeometry(0.85, 0.11, 12, 80, 5.1),
        i === 2 ? hot : neon,
        [0, 0.1, 0.22],
        [0, 0, 0.9]
      );
      part(
        new THREE.ConeGeometry(0.34, 0.62, 3),
        i === 2 ? hot : neon,
        [0.62, 0.78, 0.22],
        [0, 0, -2.3]
      );
      g.position.set(-1.9 + i * 1.5, 2.9 + i * 0.35, -2.4 + i * 2.2);
      g.rotation.set(-0.08, 0.25, 0.1 - i * 0.07);
      add.group(g);
    });
    [2.2, 3.4, 4.8].forEach((r, i) =>
      add(
        new THREE.TorusGeometry(r, 0.03, 8, 120),
        i ? neon : hot,
        [0, 0.06, 0],
        [P / 2, 0, 0]
      )
    );
    add(
      new THREE.CylinderGeometry(0.5, 2.6, 9, 48, 1, true),
      glow(n, 0.14, { map: fade(0) }),
      [0, 4.5, -0.6]
    );
  },
  scan({ add, neon, hot, n, env, unit }) {
    const u = unit("stalker");
    u.scale.setScalar(0.8);
    [1.4, 2.6, 3.9, 5.3].forEach((r, i) =>
      add(
        new THREE.TorusGeometry(r, i === 2 ? 0.05 : 0.02, 8, 120),
        i === 2 ? hot : neon,
        [0, 0.06, 0],
        [P / 2, 0, 0]
      )
    );
    add(
      new THREE.RingGeometry(0.2, 5.3, 64, 1, 0.2, 0.9),
      glow(n, 0.28),
      [0, 0.07, 0],
      [-P / 2, 0, 0]
    );
    for (let i = 0; i < 24; i++)
      add(
        new THREE.BoxGeometry(0.02, 0.02, i % 6 ? 0.3 : 0.7),
        neon,
        [Math.sin((i * P) / 12) * 5.6, 0.06, Math.cos((i * P) / 12) * 5.6],
        [0, (i * P) / 12, 0]
      );
    add(
      new THREE.CylinderGeometry(2.9, 2.9, 5, 64, 1, true),
      glow(n, 0.3, { map: fade(0) }),
      [0, 2.5, 0]
    );
    add(
      new THREE.BoxGeometry(6.4, 0.03, 0.03),
      hot,
      [0, 2.3, 2.4],
      [0, 0.75, 0]
    );
  },
  emp({ add, hot, n, unit, rnd }) {
    unit("bulwark", true);
    add(new THREE.SphereGeometry(4.1, 64, 48), bubble(n, 0.7), [0, 2.8, 0]);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39;
      const y = 1 - (2 * (i + 0.5)) / 11;
      const r = Math.sqrt(1 - y * y);
      bolt(
        add,
        V(Math.cos(a) * r * 1.4, 2.9 + y * 2.2, Math.sin(a) * r * 1.4 + 0.6),
        V(Math.cos(a) * r * 4.2, 2.8 + y * 3.2, Math.sin(a) * r * 4.2),
        hot,
        0.028,
        rnd,
        1.1
      );
    }
    [4.1, 4.9].forEach((r) =>
      add(
        new THREE.TorusGeometry(r, 0.03, 8, 100),
        hot,
        [0, 2.8, 0],
        [P / 2 - 0.5, 0, 0.3]
      )
    );
  },
  fieldRepair({ add, m, neon, hot, rnd }) {
    add(
      facet(
        [
          [-4.5, -0.5],
          [3, -0.5],
          [3.6, 0.6],
          [2.8, 2.6],
          [-4.5, 3],
        ],
        1.2,
        0.3
      ),
      m.armour,
      [0, 0.8, -0.4]
    );
    add(
      plate(
        [
          [-2, 0],
          [2.2, 0],
          [1.8, 1.7],
          [-2, 1.9],
        ],
        0.3,
        0.08
      ),
      m.plate2,
      [-0.6, 1, 0.5]
    );
    const rod = (a, b, r, mat) => {
      const d = V(...b).sub(V(...a));
      const k = add(new THREE.CylinderGeometry(r, r, d.length(), 20), mat);
      k.position.copy(V(...a)).addScaledVector(d, 0.5);
      k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    };
    rod([-4.5, 7.6, 1.6], [-2.6, 6.2, 1.6], 0.5, m.armour);
    rod([-2.6, 6.2, 1.6], [1.6, 5.8, 1.6], 0.34, m.plate2);
    rod([-2.4, 5.7, 1.6], [1.4, 5.4, 1.6], 0.1, m.chrome);
    rod([1.6, 5.8, 1.6], [1.0, 3.0, 1.2], 0.26, m.chrome);
    pair((s) =>
      add(
        new THREE.CylinderGeometry(0.6, 0.6, 1.2, 32),
        m.armour,
        [s > 0 ? 1.6 : -2.6, s > 0 ? 5.8 : 6.2, 1.6],
        [P / 2, 0, 0]
      )
    );
    pair((s) =>
      add(new THREE.TorusGeometry(0.4, 0.04, 8, 40), neon, [
        s > 0 ? 1.6 : -2.6,
        s > 0 ? 5.8 : 6.2,
        2.22,
      ])
    );
    add(new THREE.SphereGeometry(0.24, 24, 16), hot, [1, 2.5, 1.1]);
    add(
      new THREE.BoxGeometry(2.6, 0.06, 0.06),
      hot,
      [-0.3, 2.35, 0.75],
      [0, 0, 0.05]
    );
    for (let i = 0; i < 70; i++) {
      const a = rnd() * P * 2;
      const l = 0.6 + rnd() * 3;
      const k = add(
        new THREE.BoxGeometry(0.022, 0.14 + rnd() * 0.45, 0.022),
        hot
      );
      const d = V(Math.cos(a), Math.sin(a) * 0.8 + 0.25, rnd() * 0.9);
      k.position.copy(V(1, 2.5, 1.2)).addScaledVector(d, l);
      k.position.y -= l * l * 0.12;
      k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    }
  },
  overcharge({ add, m, neon, hot, n, rnd }) {
    add(new THREE.CylinderGeometry(1.5, 1.7, 0.9, 8), m.armour, [0, 0.45, 0]);
    add(new THREE.CylinderGeometry(1.7, 1.5, 0.9, 8), m.armour, [0, 6.4, 0]);
    add(new THREE.CylinderGeometry(0.75, 0.75, 5, 48), hot, [0, 3.4, 0]);
    add(
      new THREE.CylinderGeometry(1.15, 1.15, 5, 48, 1, true),
      glow(n, 0.3),
      [0, 3.4, 0]
    );
    for (let i = 0; i < 7; i++)
      add(
        new THREE.TorusGeometry(1.35, 0.11, 12, 56),
        i % 2 ? m.chrome : m.plate2,
        [0, 1.3 + i * 0.7, 0],
        [P / 2, 0, 0]
      );
    for (let i = 0; i < 4; i++)
      add(new THREE.BoxGeometry(0.26, 5.4, 0.26), m.armour, [
        Math.sin((i * P) / 2 + 0.4) * 1.65,
        3.4,
        Math.cos((i * P) / 2 + 0.4) * 1.65,
      ]);
    for (let i = 0; i < 6; i++)
      bolt(
        add,
        V(Math.sin(i) * 1.2, 1.4 + i * 0.75, Math.cos(i) * 1.2),
        V(Math.sin(i * 1.1 + 0.3) * 3.6, 1 + i * 1.05, Math.cos(i * 1.1) * 3),
        i % 2 ? hot : neon,
        0.03,
        rnd,
        1
      );
  },
  barrage({ add, m, hot, neon, n, rnd }) {
    const d = V(0.42, -1, 0.1).normalize();
    [
      [-3.4, 6.4, 0],
      [-0.6, 7.6, -1.4],
      [1.6, 5.4, 1],
      [-1.8, 3.6, 1.8],
      [3.2, 8, -0.6],
    ].forEach(([x, y, z]) => {
      const g = new THREE.Group();
      const part = (geo, mat, py) => {
        const k = new THREE.Mesh(geo, mat);
        k.position.y = py;
        g.add(k);
      };
      part(new THREE.CylinderGeometry(0.36, 0.36, 1.1, 24), m.plate2, 0);
      part(new THREE.ConeGeometry(0.36, 0.9, 24), m.chrome, 1);
      part(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 24), neon, 0.4);
      part(
        new THREE.CylinderGeometry(0.26, 0.02, 4.6, 24, 1, true),
        glow(n, 0.55),
        -2.8
      );
      part(new THREE.CylinderGeometry(0.1, 0.01, 2.6, 12), hot, -1.8);
      g.position.set(x, y, z);
      g.quaternion.setFromUnitVectors(V(0, 1, 0), d);
      add.group(g);
    });
    [
      [2.9, 0],
      [-1.2, 1.6],
    ].forEach(([x, z], i) => {
      add(
        new THREE.SphereGeometry(0.9 - i * 0.25, 32, 20),
        hot,
        [x, 0.1, z],
        [0, 0, 0]
      ).scale.y = 0.6;
      for (let j = 0; j < 22; j++) {
        const a = rnd() * 6.3;
        const k = add(
          new THREE.BoxGeometry(0.05, 0.4 + rnd() * 1.5, 0.05),
          j % 3 ? neon : hot
        );
        const v = V(
          Math.cos(a) * 0.9,
          0.5 + rnd(),
          Math.sin(a) * 0.9
        ).normalize();
        k.position.set(x, 0.2, z).addScaledVector(v, 1 + rnd() * 1.5);
        k.quaternion.setFromUnitVectors(V(0, 1, 0), v);
      }
    });
  },
  flare({ add, hot, n, rnd, smoke, unit }) {
    const u = unit("scout", true);
    u.scale.setScalar(0.62);
    u.position.set(-1.4, 0, -0.4);
    add(new THREE.SphereGeometry(0.4, 32, 20), hot, [1.8, 7.2, 1]);
    add(
      new THREE.ConeGeometry(3.9, 7.1, 48, 1, true),
      glow("#cfd8ea", 0.22, { map: fade(1) }),
      [1.0, 3.6, 0.6],
      [0, 0, -0.1]
    );
    for (let i = 0; i < 16; i++)
      smoke(
        "#b8c4d8",
        0.1 - i * 0.004,
        1.8 + Math.sin(i * 0.7) * 0.25 + i * 0.1,
        7.6 + i * 0.34,
        0.9,
        0.7 + i * 0.13,
        0.7 + i * 0.13
      );
    for (let i = 0; i < 40; i++) {
      const v = V(rnd() - 0.5, -rnd() * 0.9 + 0.2, rnd() - 0.5).normalize();
      const k = add(new THREE.BoxGeometry(0.02, 0.12 + rnd() * 0.5, 0.02), hot);
      k.position.set(1.8, 7.2, 1).addScaledVector(v, 0.5 + rnd() * 1.7);
      k.quaternion.setFromUnitVectors(V(0, 1, 0), v);
    }
  },
  holdTheLine({ add, m, neon, hot }) {
    [-3.1, 0, 3.1].forEach((x, i) => {
      const g = new THREE.Group();
      const part = (geo, mat, at = [0, 0, 0], rot = [0, 0, 0]) => {
        const k = new THREE.Mesh(geo, mat);
        k.position.set(...at);
        k.rotation.set(...rot);
        k.castShadow = true;
        g.add(k);
      };
      part(
        facet(
          [
            [-1.55, 5],
            [0, 5.3],
            [1.55, 5],
            [1.7, 3.2],
            [1.3, 1],
            [0, 0],
            [-1.3, 1],
            [-1.7, 3.2],
          ],
          0.7,
          0.24
        ),
        m.armour
      );
      part(
        facet(
          [
            [-1, 4.4],
            [0, 4.6],
            [1, 4.4],
            [1.1, 3.1],
            [0.85, 1.4],
            [0, 0.7],
            [-0.85, 1.4],
            [-1.1, 3.1],
          ],
          0.3,
          0.1
        ),
        m.plate2,
        [0, 0, 0.34]
      );
      part(new THREE.BoxGeometry(0.07, 2.1, 0.05), neon, [0, 1.95, 0.52]);
      pair((s) =>
        [0, 0.45].forEach((d) =>
          part(
            new THREE.BoxGeometry(0.95, 0.06, 0.05),
            neon,
            [s * 0.42, 3.75 - d, 0.52],
            [0, 0, s * 0.5]
          )
        )
      );
      g.position.set(x, 0.1, Math.abs(i - 1) * -0.9);
      g.rotation.y = -x * 0.07;
      add.group(g);
    });
    add(new THREE.BoxGeometry(9.5, 0.06, 0.06), hot, [0, 0.06, 1.1]);
  },
  allIn({ add, m, hot, neon, n, rnd }) {
    [
      [-0.4, 1.4, 2.0],
      [0.5, 2.9, 0.6],
      [-0.3, 4.4, -0.8],
      [0.6, 5.9, -2.2],
      [0.2, 0.2, 3.4],
    ].forEach(([z, y, x]) => {
      const g = new THREE.Group();
      const part = (geo, mat, at, rot = [P / 2, 0, 0]) => {
        const k = new THREE.Mesh(geo, mat);
        k.position.set(...at);
        k.rotation.set(...rot);
        g.add(k);
      };
      part(
        new THREE.CylinderGeometry(0.42, 0.5, 2.6, 24),
        m.armour,
        [0, 0, -2.6]
      );
      part(
        new THREE.CylinderGeometry(0.24, 0.28, 2.8, 24),
        m.chrome,
        [0, 0, -0.2]
      );
      part(
        new THREE.CylinderGeometry(0.36, 0.36, 0.5, 24),
        m.plate2,
        [0, 0, 1.2]
      );
      part(
        new THREE.TorusGeometry(0.36, 0.04, 8, 32),
        neon,
        [0, 0, 0.9],
        [0, 0, 0]
      );
      part(
        new THREE.SphereGeometry(0.34, 24, 16),
        hot,
        [0, 0, 1.75],
        [0, 0, 0]
      );
      part(
        new THREE.ConeGeometry(0.6, 2.6, 24, 1, true),
        glow(n, 1.6, { map: fade(1) }),
        [0, 0, 2.7],
        [-P / 2, 0, 0]
      );
      for (let i = 0; i < 9; i++) {
        const a = rnd() * 6.3;
        part(
          new THREE.BoxGeometry(0.03, 0.03, 0.6 + rnd() * 1.4),
          hot,
          [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 2.2 + rnd() * 1.6],
          [Math.sin(a) * -0.3, Math.cos(a) * 0.3, 0]
        );
      }
      g.position.set(x, y + 0.6, z);
      add.group(g);
    });
  },
  blackout({ add, hot, n, unit, smoke }) {
    [-2.6, 2.6, 0].forEach((z, i) => {
      const u = unit(["scout", "brawler", "lancer"][i], true);
      u.scale.setScalar(0.5);
      u.position.set(z * 0.9, 0, 1.8 + Math.abs(z) * 0.2);
    });
    const face = [0, -0.78, 0];
    add(
      new THREE.CircleGeometry(2.7, 96),
      new THREE.MeshBasicMaterial({ color: 0x000000 }),
      [1.5, 6.1, -2],
      face
    );
    add(
      new THREE.TorusGeometry(2.75, 0.045, 12, 140),
      hot,
      [1.5, 6.1, -2],
      face
    );
    smoke(n, 0.5, 5.5, 4.9, -5.9, 12, 12);
  },
  /** Lifted out from under them: a Scout on the hook, tyres still smoking. */
  getaway({ add, m, hot, neon, n, unit, rnd }) {
    const u = unit("scout");
    u.scale.setScalar(1.35);
    u.position.set(0, 1.5, 0);
    u.rotation.set(-0.28, 0, 0.1);
    const line = (a, b, r, mat) => {
      const d = V(...b).sub(V(...a));
      const k = add(new THREE.CylinderGeometry(r, r, d.length(), 10), mat);
      k.position.copy(V(...a)).addScaledVector(d, 0.5);
      k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    };
    pair((s) => line([s * 0.8, 7.4, 0.9], [0, 9.2, 1.1], 0.05, m.chrome));
    line([0, 9.2, 1.1], [0, 10.6, 1.3], 0.08, m.chrome);
    add(new THREE.TorusGeometry(0.3, 0.09, 10, 32), hot, [0, 9.3, 1.1]);
    add(
      new THREE.ConeGeometry(3.0, 10, 48, 1, true),
      glow(n, 0.2, { map: fade(1) }),
      [0, 5.2, 0.6]
    );
    [1.3, 2.1, 3.0].forEach((r, i) =>
      add(
        new THREE.TorusGeometry(r, 0.06 - i * 0.012, 8, 100),
        i ? neon : hot,
        [0, 0.08, 0],
        [P / 2, 0, 0]
      )
    );
    for (let i = 0; i < 46; i++) {
      const a = rnd() * 6.3;
      const r = 0.8 + rnd() * 2.1;
      add(
        new THREE.BoxGeometry(0.04, 0.5 + rnd() * 1.9, 0.04),
        i % 3 ? neon : hot,
        [Math.cos(a) * r, 0.5 + rnd() * 3.2, Math.sin(a) * r]
      );
    }
  },
  orbitalLance({ add, hot, neon, n, rnd }) {
    add(new THREE.CylinderGeometry(0.28, 0.34, 16, 32), hot, [0, 8, 0]);
    add(
      new THREE.CylinderGeometry(0.75, 1.0, 16, 40, 1, true),
      glow(n, 0.5),
      [0, 8, 0]
    );
    add(
      new THREE.CylinderGeometry(1.5, 2.2, 16, 40, 1, true),
      glow(n, 0.3, { map: fade(0) }),
      [0, 8, 0]
    );
    [1.2, 2.1, 3.3, 4.8].forEach((r, i) =>
      add(
        new THREE.TorusGeometry(r, 0.07 - i * 0.013, 10, 100),
        i < 2 ? hot : neon,
        [0, 0.1, 0],
        [P / 2, 0, 0]
      )
    );
    [3.6, 5.2, 6.8].forEach((y, i) =>
      add(
        new THREE.TorusGeometry(1.5 + i * 0.2, 0.025, 8, 80),
        neon,
        [0, y, 0],
        [P / 2, 0, 0]
      )
    );
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 6.3;
      const v = V(Math.cos(a), 0.25 + rnd() * 1.1, Math.sin(a)).normalize();
      const k = add(
        new THREE.BoxGeometry(0.045, 0.25 + rnd() * 1.2, 0.045),
        i % 2 ? hot : neon
      );
      k.position.copy(v).multiplyScalar(1.2 + rnd() * 2.6);
      k.quaternion.setFromUnitVectors(V(0, 1, 0), v);
    }
  },
};

/** Builds one order's scene into `st.s`; returns what to frame. */
export function buildOrder(id, st, { neon, rim }, env) {
  const root = new THREE.Group();
  st.s.add(root);
  const m = mats({
    neon,
    env,
    gain: 2.2,
    isWorn: true,
    armour: 0x3d4450,
    second: 0x272c36,
    rough: 0.5,
    coat: 0.6,
    metal: 0.7,
  });
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (geo, mat, at = [0, 0, 0], rot = [0, 0, 0]) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(...at);
    k.rotation.set(...rot);
    root.add(k);
    return k;
  };
  add.group = (g) => root.add(g);
  const unit = (u, isDark = false) => {
    const g = buildUnit(u, { neon }, env);
    if (isDark)
      g.traverse((k) => {
        if (!k.isMesh) return;
        if (k.material.isMeshBasicMaterial) k.visible = false;
      });
    root.add(g);
    return g;
  };
  ORDER_SCENE[id]({
    add,
    m,
    neon: m.neon,
    hot: m.hot,
    n: neon,
    rim,
    env,
    unit,
    rnd,
    smoke: st.smoke,
  });
  return root;
}
export const ORDER_IDS = Object.keys(ORDER_SCENE);
