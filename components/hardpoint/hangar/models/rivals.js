// The ten commanders' Walkers: each wears its pilot's mask, its own
// shoulders and its own back, so no two share an outline.
import * as THREE from "three";
import { buildWalker, facet, plate, rust } from "./mech.js";
import { WHO, buildHead, wardrobe } from "./people.js";

const P = Math.PI;
const STEEL = 0x343a45;
const DARK = 0x1c2027;
const mir = (pts, s) => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());
const pair = (f) => [1, -1].forEach(f);

/** Shape, back and extra parts. `scale` is [wide, tall]. */
const BUILD = {
  brix: { back: "stacks", spikes: false, scale: [1.04, 0.95] },
  rattle: { back: "stacks", spikes: true, scale: [1, 1] },
  okoro: { back: "none", spikes: false, scale: [0.9, 1.02] },
  wren: { back: "none", spikes: false, scale: [0.82, 1.04] },
  rook: { back: "none", spikes: false, scale: [1.16, 0.97] },
  vane: { back: "none", spikes: false, scale: [0.98, 1.02] },
  harrow: { back: "fins", spikes: false, scale: [0.96, 1.01] },
  varga: { back: "none", spikes: false, scale: [1.04, 1] },
  pell: {
    back: "none",
    spikes: false,
    scale: [1, 1],
    armour: 0xaeb6c2,
    second: 0x2b303a,
  },
  kessra: { back: "none", spikes: true, scale: [1.14, 1.05] },
};

const EXTRA = {
  brix(m, add) {
    // A magnet arm and a hook: he builds them out of what's lying round.
    add(
      new THREE.CylinderGeometry(0.12, 0.12, 3.6, 12),
      m.chrome,
      [-2.2, 12, -1.2],
      [0, 0, 0.5]
    );
    add(
      new THREE.TorusGeometry(0.5, 0.13, 12, 32, P * 1.4),
      m.chrome,
      [-3.2, 13.7, -1.2],
      [0, 0, 2.6]
    );
  },
  rattle(m, add) {
    pair((s) =>
      [0, 1, 2].forEach((i) =>
        add(
          new THREE.ConeGeometry(0.2, 1.6, 5),
          m.chrome,
          [s * (4.6 + i * 0.16), 10.4 - i * 0.7, 0],
          [0, 0, -s * (1.0 + i * 0.25)]
        )
      )
    );
  },
  okoro(m, add) {
    pair((s) => {
      add(
        plate(
          mir(
            [
              [1.2, 10.8],
              [5.0, 10.4],
              [5.5, 8.8],
              [4.8, 5.2],
              [4.2, 4.2],
              [4.3, 8.6],
              [2.4, 9.8],
            ],
            s
          ),
          0.2,
          0.05
        ),
        m.armour,
        [0, 0, -1.5],
        [0, -s * 0.2, 0]
      );
      add(
        new THREE.BoxGeometry(0.04, 4.6, 0.04),
        m.neon,
        [s * 4.75, 7.0, -0.75],
        [0, 0, s * 0.12]
      );
    });
  },
  wren(m, add) {
    pair((s) =>
      [0, 1].forEach((i) =>
        add(
          plate(
            mir(
              [
                [0.9, 9.8],
                [2.6 + i, 11.6 - i * 1.4],
                [5.8 - i * 0.6, 12.6 - i * 3.6],
                [3.6 + i * 0.4, 10.4 - i * 1.6],
                [1.4, 8.8],
              ],
              s
            ),
            0.14,
            0.04
          ),
          m.armour,
          [0, 0, -1.7 - i * 0.3],
          [0, -s * 0.3, 0]
        )
      )
    );
  },
  rook(m, add) {
    const stone = m.plate2.clone();
    stone.clearcoat = 0;
    stone.roughness = 0.75;
    pair((s) =>
      [0, 1, 2].forEach((i) =>
        add(
          facet(
            [
              [-0.4, 0],
              [0.4, 0],
              [0.4, 0.95],
              [-0.4, 0.95],
            ],
            1.9,
            0.12
          ),
          stone,
          [s * (2.75 + i * 0.95), 10.75, 0]
        )
      )
    );
    pair((s) =>
      add(
        facet(
          mir(
            [
              [1.5, 9.6],
              [2.5, 12.2],
              [1.4, 13.0],
              [0.9, 12.2],
              [0.8, 9.6],
            ],
            s
          ),
          0.7,
          0.14
        ),
        stone,
        [0, 0, -1.5]
      )
    );
  },
  vane(m, add) {
    const cape = m.cloth.clone();
    cape.side = THREE.DoubleSide;
    add(
      new THREE.CylinderGeometry(3.4, 5.4, 9.6, 64, 1, true, P - 1.25, 2.5),
      cape,
      [0, 5.6, 0.2]
    );
    pair((s) =>
      add(
        new THREE.BoxGeometry(0.05, 9.6, 0.05),
        m.neon,
        [s * 4.15, 5.6, -1.1],
        [0, 0, s * 0.2]
      )
    );
    pair((s) =>
      add(
        new THREE.CylinderGeometry(1.5, 1.75, 0.3, 48),
        m.plate2,
        [s * 3.5, 11.1, 0],
        [0, 0, -s * 0.16]
      )
    );
    pair((s) =>
      add(
        new THREE.TorusGeometry(1.62, 0.035, 8, 64),
        m.neon,
        [s * 3.5, 11.0, 0],
        [P / 2, s * 0.16, 0]
      )
    );
  },
  harrow(m, add) {
    add(
      new THREE.CylinderGeometry(0.22, 0.28, 6.4, 24),
      m.chrome,
      [3.9, 12.0, 0.6],
      [P / 2 - 0.12, 0, 0]
    );
    add(new THREE.TorusGeometry(0.28, 0.05, 8, 32), m.hot, [3.9, 12.4, 3.82]);
    add(
      facet(
        [
          [-0.7, -0.5],
          [0.7, -0.5],
          [0.6, 0.6],
          [-0.6, 0.6],
        ],
        2.4,
        0.2
      ),
      m.armour,
      [3.9, 11.7, -0.6]
    );
  },
  varga(m, add) {
    pair((s) =>
      [
        [4.2, 13.2, 0.6],
        [6.4, 11.6, -0.8],
      ].forEach(([x, y, z]) => {
        add(new THREE.SphereGeometry(0.55, 32, 20), m.armour, [s * x, y, z]);
        add(
          new THREE.TorusGeometry(0.75, 0.04, 8, 48),
          m.neon,
          [s * x, y, z],
          [P / 2, 0, 0]
        );
        add(new THREE.SphereGeometry(0.14, 16, 12), m.hot, [
          s * x,
          y - 0.05,
          z + 0.52,
        ]);
      })
    );
  },
  pell(m, add) {
    [0, 1, 2, 3, 4].forEach((i) => {
      const x = (i - 2) * 1.15;
      const h = 3.4 - Math.abs(i - 2) * 0.7;
      add(new THREE.CylinderGeometry(0.05, 0.05, h, 8), m.chrome, [
        x,
        11 + h / 2,
        -1.5,
      ]);
      add(new THREE.SphereGeometry(0.2, 20, 14), m.frame, [x, 11.1 + h, -1.5]);
      add(new THREE.TorusGeometry(0.15, 0.04, 8, 28), m.hot, [
        x,
        11.1 + h,
        -1.32,
      ]);
    });
  },
  kessra(m, add) {
    pair((s) =>
      [0, 1, 2].forEach((i) => {
        const a = s * (0.35 + i * 0.36);
        const len = 5.6 - i * 0.9;
        add(
          plate(
            [
              [-0.3, 0],
              [0.3, 0],
              [0.42, len * 0.6],
              [0, len],
            ],
            0.22,
            0.06
          ),
          m.armour,
          [Math.sin(a) * 1.6, 9.8 + Math.cos(a) * 0.4, -1.5],
          [0, 0, -a]
        );
        add(
          new THREE.BoxGeometry(0.045, len * 0.8, 0.045),
          m.neon,
          [
            Math.sin(a) * (1.7 + len / 2),
            9.9 + Math.cos(a) * (0.4 + len / 2),
            -1.3,
          ],
          [0, 0, -a]
        );
      })
    );
  },
};

/** A commander's Walker, about 14 tall on y = 0, facing +z. */
export function buildRival(id, env) {
  const b = BUILD[id];
  const m = wardrobe(id, env);
  const walker = buildWalker({
    neon: WHO[id].neon,
    env,
    kind: "rival",
    isWorn: true,
    armour: b.armour ?? STEEL,
    second: b.second ?? DARK,
    rough: 0.5,
    coat: 0.7,
    back: b.back,
    spikes: b.spikes,
    head(g) {
      g.scale.setScalar(id === "kessra" || id === "rook" ? 0.92 : 0.84);
      g.position.y += 0.45;
      g.position.z += 0.1;
      buildHead(id, m, g);
    },
  });
  const all = { ...m, ...walker.userData.m, cloth: m.cloth, white: m.white };
  EXTRA[id](all, (geo, mat, at = [0, 0, 0], rot = [0, 0, 0]) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(...at);
    k.rotation.set(...rot);
    k.castShadow = k.receiveShadow = true;
    walker.add(k);
  });
  walker.scale.set(b.scale[0], b.scale[1], b.scale[0]);
  walker.userData = { mats: [walker.userData.m, m] };
  return walker;
}

/**
 * How far your Walker is rebuilt (0.27.0): `wreck` in training, `standing`
 * as a Recruit, `armoured` from Corporal, `armed` from Captain, `warlord`.
 */
const REBUILD = {
  wreck: { missing: 1, armour: 0x5b3019, second: 0x2e1d15, isRust: true },
  standing: { armour: 0x5b3019, second: 0x33221a, isRust: true },
  armoured: {},
  armed: { hasGuns: true },
  warlord: {
    hasGuns: true,
    isCrowned: true,
    armour: 0x101216,
    second: 0x8a6512,
  },
};

/**
 * Parts that are bigger on you than on their owner: yours carries guns on
 * both shoulders, and the owner's size gets lost behind them.
 */
const WORN = {
  brix(m, add) {
    // A crane on the missile pod's shoulder, its magnet out in front.
    add(
      new THREE.CylinderGeometry(0.8, 0.95, 0.7, 32),
      m.armour,
      [-3.4, 11.2, 0]
    );
    const limb = (from, to, r, mat) => {
      const a = new THREE.Vector3(...from);
      const way = new THREE.Vector3(...to).sub(a);
      const turn = new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          way.clone().normalize()
        )
      );
      add(
        new THREE.CylinderGeometry(r * 0.85, r, way.length(), 20),
        mat,
        a.addScaledVector(way, 0.5).toArray(),
        [turn.x, turn.y, turn.z]
      );
    };
    limb([-3.4, 11.4, 0], [-4.5, 13.0, -0.5], 0.36, m.armour);
    limb([-3.0, 11.5, -0.3], [-4.1, 13.1, -0.8], 0.12, m.chrome);
    limb([-4.5, 13.0, -0.5], [-3.5, 13.6, 2.0], 0.28, m.armour);
    add(new THREE.SphereGeometry(0.46, 24, 16), m.plate2, [-4.5, 13.0, -0.5]);
    add(new THREE.SphereGeometry(0.34, 24, 16), m.plate2, [-3.5, 13.6, 2.0]);
    // The horseshoe, hanging where everyone can see it.
    const [x, y, z] = [-3.5, 12.2, 2.0];
    add(new THREE.TorusGeometry(0.8, 0.28, 16, 40, P), m.plate2, [x, y, z]);
    pair((s) => {
      add(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 20), m.plate2, [
        x + s * 0.8,
        y - 0.25,
        z,
      ]);
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.26, 20), m.neon, [
        x + s * 0.8,
        y - 0.62,
        z,
      ]);
    });
  },
  rattle(m, add) {
    pair((s) =>
      [0.7, -0.7].forEach((z, row) =>
        [0, 1, 2, 3].forEach((i) => {
          const a = 0.55 + i * 0.42 + row * 0.2;
          const len = 2.7 - i * 0.3;
          const at = (d) => [
            s * (4.1 + Math.sin(a) * (0.6 + d)),
            9.7 + Math.cos(a) * (0.6 + d),
            z,
          ];
          add(new THREE.ConeGeometry(0.34, len, 6), m.plate2, at(len / 2), [
            0,
            0,
            -s * a,
          ]);
          add(
            new THREE.ConeGeometry(0.1, len * 0.3, 6),
            m.neon,
            at(len * 0.87),
            [0, 0, -s * a]
          );
        })
      )
    );
  },
  wren(m, add) {
    pair((s) =>
      [0, 1].forEach((i) => {
        const edge = i
          ? [
              [1.2, 9.4],
              [4.4, 9.6],
              [6.9, 8.4],
              [6.0, 6.2],
              [3.6, 6.4],
              [1.4, 8.0],
            ]
          : [
              [0.9, 10.2],
              [3.4, 13.4],
              [7.6, 15.2],
              [7.2, 11.8],
              [5.0, 9.9],
              [1.4, 9.0],
            ];
        const z = -1.8 - i * 0.3;
        const turn = [0, -s * 0.22, 0];
        add(plate(mir(edge, s), 0.14, 0.04), m.armour, [0, 0, z], turn);
        // Its leading edge, lit, and an eye on each wing.
        edge.slice(0, i ? 4 : 3).forEach(([x, y], k, all) => {
          if (k === all.length - 1) return;
          const [x2, y2] = all[k + 1];
          const mid = s * ((x + x2) / 2);
          add(
            new THREE.BoxGeometry(Math.hypot(x2 - x, y2 - y), 0.07, 0.07),
            m.neon,
            [
              mid * Math.cos(0.22),
              (y + y2) / 2,
              z + 0.16 + Math.abs(mid) * 0.218,
            ],
            [0, -s * 0.22, s * Math.atan2(y2 - y, x2 - x)]
          );
        });
        const [ex, ey] = i ? [4.9, 8.0] : [5.5, 12.4];
        add(
          new THREE.TorusGeometry(i ? 0.5 : 0.75, 0.05, 8, 40),
          m.neon,
          [s * ex * Math.cos(0.22), ey, z + 0.18 + ex * 0.218],
          turn
        );
      })
    );
  },
};

/** Trophies worn on the back: your own fins and blades come off for them. */
const ON_BACK = ["okoro", "wren", "rook", "vane", "pell", "kessra"];

/**
 * Your Walker, in your faction's light. `trophy` (0.43.0) is the commander
 * whose signature part it wears, if any.
 */
export function buildYours(
  neon,
  env,
  stage = "armoured",
  trophy = /** @type {string | null} */ (null)
) {
  const b = REBUILD[stage];
  const isBackTaken = ON_BACK.includes(trophy);
  const walker = buildWalker({
    neon,
    env,
    kind: "you",
    isWorn: true,
    missing: b.missing,
    armour: b.armour ?? STEEL,
    second: b.second ?? DARK,
    rough: b.isRust ? 1 : 0.5,
    metal: b.isRust ? 0.35 : undefined,
    coat: b.isRust ? 0 : 0.7,
    back: b.isCrowned || isBackTaken ? "none" : undefined,
  });
  const { m, head } = walker.userData;
  const add = (geo, mat, at = [0, 0, 0], rot = [0, 0, 0], on = walker) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(...at);
    k.rotation.set(...rot);
    k.castShadow = k.receiveShadow = true;
    on.add(k);
    return k;
  };
  if (b.isRust) {
    // Bare struts and patches where plates should be; most lines are dead.
    m.plate2.clearcoat = 0;
    for (const k of [m.armour, m.plate2]) {
      k.map = rust();
      k.color.set(k === m.armour ? 0xffffff : 0x9a8f8a);
      k.metalness = 0.4;
    }
    m.neon.color.multiplyScalar(stage === "wreck" ? 0.05 : 0.3);
    pair((s) =>
      add(
        facet(
          mir(
            [
              [0.4, 9.9],
              [1.5, 10.1],
              [1.7, 9.4],
              [0.7, 9.2],
            ],
            s
          ),
          0.24,
          0.06
        ),
        s > 0 ? m.frame : m.chrome,
        [s * 0.1, 0, 1.5],
        [-0.16, s * 0.4, 0.08]
      )
    );
  }
  if (stage === "wreck") {
    head.rotation.set(0.35, 0.2, 0.3);
    m.hot.color.multiplyScalar(0.5);
    walker.rotation.z = -0.07;
    // What's left of the shoulder: a socket and torn cables.
    add(new THREE.SphereGeometry(0.62, 24, 16), m.frame, [2.55, 9.5, 0]);
    [0, 1, 2].forEach((i) =>
      add(
        new THREE.CylinderGeometry(0.05, 0.05, 1.5 - i * 0.3, 8),
        m.chrome,
        [2.9 + i * 0.16, 8.8 + i * 0.1, i * 0.25 - 0.2],
        [0.2 * i, 0, 0.5 + i * 0.3]
      )
    );
  }
  // Harrow's long gun takes the cannon's shoulder.
  if (b.hasGuns && trophy !== "harrow") {
    const G = new THREE.Group();
    G.position.set(3.3, 11.7, -0.2);
    G.rotation.x = -0.08;
    walker.add(G);
    add(
      facet(
        [
          [-0.7, -0.6],
          [0.7, -0.6],
          [0.65, 0.6],
          [-0.65, 0.6],
        ],
        2.6,
        0.2
      ),
      m.armour,
      [0, 0, -0.4],
      [0, 0, 0],
      G
    );
    pair((s) => {
      add(
        new THREE.CylinderGeometry(0.2, 0.25, 4.4, 24),
        m.chrome,
        [s * 0.3, 0.05, 2.6],
        [P / 2, 0, 0],
        G
      );
      add(
        new THREE.TorusGeometry(0.22, 0.045, 8, 32),
        m.hot,
        [s * 0.3, 0.05, 4.8],
        [0, 0, 0],
        G
      );
    });
  }
  // Brix's crane takes the missile pod's.
  if (b.hasGuns && trophy !== "brix") {
    const pod = new THREE.Group();
    pod.position.set(-3.4, 11.75, 0.1);
    pod.rotation.set(-0.2, 0, 0.06);
    walker.add(pod);
    add(
      facet(
        [
          [-1.1, -0.75],
          [1.1, -0.75],
          [1.1, 0.8],
          [-1.1, 0.8],
        ],
        1.8,
        0.16
      ),
      m.armour,
      [0, 0, 0],
      [0, 0, 0],
      pod
    );
    [-0.66, 0, 0.66].forEach((x) =>
      pair((s) => {
        add(
          new THREE.CylinderGeometry(0.26, 0.26, 0.12, 24),
          m.frame,
          [x, s * 0.34, 0.9],
          [P / 2, 0, 0],
          pod
        );
        add(
          new THREE.TorusGeometry(0.25, 0.03, 8, 28),
          m.neon,
          [x, s * 0.34, 0.97],
          [0, 0, 0],
          pod
        );
      })
    );
  }
  if (b.isCrowned) {
    pair((s) => {
      // Horns: three plates, each narrower and more upright.
      [
        [
          [0.45, 0.1],
          [0.9, 0.5],
          [1.6, 1.0],
          [1.3, 1.25],
          [0.55, 0.75],
        ],
        [
          [1.25, 0.85],
          [1.65, 1.0],
          [2.05, 2.0],
          [1.75, 1.95],
        ],
        [
          [1.72, 1.8],
          [2.08, 1.9],
          [2.0, 3.2],
        ],
      ].forEach((h) =>
        add(
          plate(mir(h, s), 0.34, 0.08),
          m.plate2,
          [0, 0.1, 0],
          [0, 0, 0],
          head
        )
      );
      if (isBackTaken) return;
      [0, 1, 2].forEach((i) => {
        const a = s * (0.45 + i * 0.4);
        const len = 6.2 - i * 0.9;
        add(
          plate(
            [
              [-0.3, 0],
              [0.3, 0],
              [0.4, len * 0.6],
              [0, len],
            ],
            0.22,
            0.06
          ),
          i % 2 ? m.plate2 : m.armour,
          [Math.sin(a) * 1.6, 9.8, -1.6],
          [0, 0, -a]
        );
        add(
          new THREE.BoxGeometry(0.05, len * 0.8, 0.05),
          m.neon,
          [Math.sin(a) * (1.6 + len / 2), 9.8 + (Math.cos(a) * len) / 2, -1.4],
          [0, 0, -a]
        );
      });
    });
  }
  if (trophy) {
    const { cloth, white } = wardrobe("you", env, { neon, rim: neon });
    (WORN[trophy] ?? EXTRA[trophy])(
      { ...m, cloth, white },
      (geo, mat, at, rot) => add(geo, mat, at, rot)
    );
  }
  walker.userData = { mats: [m], head };
  return walker;
}

/** Kills the lights and slumps it: nobody is home yet. */
export function powerDown(walker) {
  for (const m of walker.userData.mats) {
    m.neon.color.multiplyScalar(0.02);
    m.hot.color.multiplyScalar(0.015);
    for (const k of Object.values(m))
      if ("envMapIntensity" in k)
        k.envMapIntensity *= k === m.chrome ? 0.07 : 0.22;
  }
  walker.scale.y *= 0.965;
  walker.rotation.x = 0.05;
}
