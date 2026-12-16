// The ten commanders' Walkers: each wears its pilot's mask, its own
// shoulders and its own back, so no two share an outline.
import * as THREE from "three";
import { buildWalker, facet, plate, rust } from "./mech.js";
import { WHO, buildHead, wardrobe } from "./people.js";
import { ON_BACK, wearTrophy } from "./trophies.js";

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
  wearTrophy(id, all, walker);
  walker.scale.set(b.scale[0], b.scale[1], b.scale[0]);
  walker.userData = {
    ...walker.userData,
    mats: [walker.userData.m, m],
  };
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
    wearTrophy(trophy, { ...m, cloth, white }, walker);
  }
  walker.userData = {
    ...walker.userData,
    mats: [m],
    head,
    trim: b.isCrowned ? "#7d5414" : null,
  };
  return walker;
}

/** Kills the lights and slumps it: nobody is home yet. */
export function powerDown(walker) {
  for (const m of walker.userData.mats) {
    m.neon.color.multiplyScalar(0.02);
    m.hot.color.multiplyScalar(0.015);
  }
  walker.scale.y *= 0.965;
  walker.rotation.x = 0.05;
}
