// What your pilot wears up close (0.42.0): plates, harness, gloves and the
// grapple reel. The small renders don't need it, so only the Hangar adds it.
import * as THREE from "three";
import { facet, plate } from "./mech.js";

const P = Math.PI;
const mir = (pts, s) => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());

/** Dresses a figure from `buildFigure` (about 6.9 tall, facing +z). */
export function wearGear(figure) {
  const { body, joints, m, suit } = figure.userData;
  const steel = m.armour.clone();
  steel.color.set(0x5a6370);
  steel.metalness = 0.8;
  steel.roughness = 0.42;
  steel.clearcoat = 0.4;
  const dark = m.plate2.clone();
  dark.color.set(0x22262e);
  dark.roughness = 0.55;
  const web = m.cloth.clone();
  web.color.set(0x16191f);
  suit.color.set(0x14171d);
  suit.roughness = 0.52;
  suit.clearcoat = 0.35;

  const add = (on, geo, mat, at = [0, 0, 0], rot = [0, 0, 0], size) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(...at);
    k.rotation.set(...rot);
    if (size) k.scale.set(...size);
    on.add(k);
    return k;
  };
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

  for (const s of [1, -1]) {
    // Chest: two plates over the ribs, a lit seam between.
    add(
      body,
      facet(
        mir(
          [
            [0.05, 5.32],
            [0.5, 5.42],
            [0.74, 5.12],
            [0.6, 4.72],
            [0.3, 4.52],
            [0.05, 4.56],
          ],
          s
        ),
        0.24,
        0.07
      ),
      steel,
      [0, 0, 0.56],
      [-0.06, s * 0.36, 0]
    );
    add(
      body,
      plate(
        mir(
          [
            [0.16, 5.2],
            [0.46, 5.26],
            [0.56, 5.08],
            [0.18, 5.02],
          ],
          s
        ),
        0.05,
        0.015
      ),
      dark,
      [s * 0.04, 0, 0.69],
      [-0.06, s * 0.36, 0]
    );
    // Abdomen: three overlapping bands.
    [0, 1, 2].forEach((i) =>
      add(
        body,
        plate(
          mir(
            [
              [0.03, 4.44 - i * 0.2],
              [0.44 - i * 0.03, 4.48 - i * 0.2],
              [0.4 - i * 0.03, 4.32 - i * 0.2],
              [0.03, 4.27 - i * 0.2],
            ],
            s
          ),
          0.08,
          0.025
        ),
        dark,
        [0, 0, 0.45 - i * 0.03],
        [0, s * 0.3, 0]
      )
    );
    // Harness straps, over the shoulders and down to the belt.
    add(
      body,
      box(0.09, 1.5, 0.05),
      web,
      [s * 0.5, 4.72, 0.47],
      [0.07, s * 0.3, s * 0.1]
    );
    add(
      body,
      box(0.13, 0.1, 0.05),
      m.chrome,
      [s * 0.52, 4.45, 0.47],
      [0, 0, 0]
    );
    // Shoulders: a layered cap, lit along its lower edge.
    add(
      body,
      facet(
        mir(
          [
            [0.62, 5.5],
            [1.0, 5.56],
            [1.26, 5.3],
            [1.22, 4.94],
            [0.98, 4.86],
            [0.74, 5.12],
          ],
          s
        ),
        0.62,
        0.11
      ),
      steel
    );
    add(body, box(0.3, 0.02, 0.02), m.neon, [s * 1.08, 4.98, 0.32]);
    // Belt pouches.
    [0.3, 0.52].forEach((x, i) =>
      add(
        body,
        facet(
          [
            [-0.1, -0.13],
            [0.1, -0.13],
            [0.1, 0.11],
            [-0.1, 0.11],
          ],
          0.16,
          0.03
        ),
        i ? dark : web,
        [s * x, 3.72, 0.4 - i * 0.17],
        [0, s * (0.3 + i * 0.5), 0]
      )
    );
  }
  // The chest light, as on the Walker.
  add(
    body,
    new THREE.CylinderGeometry(0.13, 0.13, 0.08, 32),
    m.frame,
    [0, 4.98, 0.68],
    [P / 2, 0, 0]
  );
  add(
    body,
    new THREE.TorusGeometry(0.085, 0.014, 10, 36),
    m.hot,
    [0, 4.98, 0.725]
  );
  // Collar and buckle.
  add(
    body,
    new THREE.TorusGeometry(0.27, 0.085, 12, 40),
    dark,
    [0, 5.52, 0],
    [P / 2, 0, 0],
    [1.1, 0.95, 1]
  );
  add(body, box(0.22, 0.16, 0.06), steel, [0, 3.75, 0.42]);
  // The grapple reel and its tank, on the back.
  add(
    body,
    facet(
      [
        [-0.42, 5.35],
        [0.42, 5.35],
        [0.5, 4.75],
        [0.34, 4.2],
        [-0.34, 4.2],
        [-0.5, 4.75],
      ],
      0.4,
      0.1
    ),
    steel,
    [0, 0, -0.56]
  );
  add(
    body,
    new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32),
    m.chrome,
    [0, 4.86, -0.8],
    [P / 2, 0, 0]
  );
  add(
    body,
    new THREE.TorusGeometry(0.2, 0.02, 10, 40),
    m.neon,
    [0, 4.86, -0.885]
  );
  for (const s of [1, -1])
    add(
      body,
      new THREE.CapsuleGeometry(0.09, 0.62, 6, 16),
      dark,
      [s * 0.4, 4.72, -0.72],
      [0, 0, s * 0.06]
    );

  for (const [leg, s] of [
    [joints.lL, -1],
    [joints.rL, 1],
  ]) {
    add(
      leg.a,
      facet(
        [
          [-0.17, -0.2],
          [0.17, -0.2],
          [0.2, -0.7],
          [0.1, -1.2],
          [-0.1, -1.2],
          [-0.2, -0.7],
        ],
        0.2,
        0.06
      ),
      steel,
      [s * 0.03, 0, 0.26],
      [0.06, s * 0.15, 0]
    );
    // A holster strap round one thigh.
    if (s > 0) {
      add(
        leg.a,
        new THREE.TorusGeometry(0.31, 0.03, 8, 40),
        web,
        [0, -0.55, 0],
        [P / 2, 0, 0]
      );
      add(leg.a, box(0.12, 0.5, 0.24), dark, [0.33, -0.62, 0], [0, 0, 0.05]);
    }
    add(
      leg.b,
      facet(
        [
          [-0.19, 0.22],
          [0.19, 0.22],
          [0.22, -0.08],
          [0, -0.36],
          [-0.22, -0.08],
        ],
        0.2,
        0.06
      ),
      steel,
      [0, 0, 0.2]
    );
    add(
      leg.b,
      facet(
        [
          [-0.13, -0.5],
          [0.13, -0.5],
          [0.17, -0.8],
          [0.1, -1.4],
          [-0.1, -1.4],
          [-0.17, -0.8],
        ],
        0.16,
        0.05
      ),
      steel,
      [0, 0, 0.2],
      [-0.03, 0, 0]
    );
    add(leg.b, box(0.02, 0.6, 0.02), m.neon, [0, -0.98, 0.295], [-0.03, 0, 0]);
    // Boots: a toe cap, a cuff and a thick sole.
    add(
      leg.b,
      facet(
        [
          [-0.19, -1.84],
          [0.19, -1.84],
          [0.17, -1.6],
          [0.09, -1.5],
          [-0.09, -1.5],
          [-0.17, -1.6],
        ],
        0.36,
        0.07
      ),
      steel,
      [0, 0, 0.42]
    );
    add(leg.b, box(0.42, 0.07, 0.94), dark, [0, -1.84, 0.16]);
    add(
      leg.b,
      new THREE.TorusGeometry(0.22, 0.045, 10, 36),
      dark,
      [0, -1.46, 0],
      [P / 2, 0, 0]
    );
  }
  for (const [arm, s] of [
    [joints.lA, -1],
    [joints.rA, 1],
  ]) {
    add(
      arm.a,
      new THREE.TorusGeometry(0.19, 0.03, 8, 36),
      dark,
      [0, -0.62, 0],
      [P / 2, 0, 0]
    );
    // A gauntlet, then a glove with a thumb and four fingers.
    add(
      arm.b,
      facet(
        [
          [-0.15, -0.1],
          [0.15, -0.1],
          [0.19, -0.4],
          [0.12, -0.92],
          [-0.12, -0.92],
          [-0.19, -0.4],
        ],
        0.14,
        0.045
      ),
      steel,
      [s * 0.15, 0, 0],
      [0, (s * P) / 2, 0]
    );
    add(arm.b, box(0.02, 0.4, 0.02), m.neon, [s * 0.235, -0.5, 0], [0, 0, 0]);
    add(
      arm.b,
      new THREE.CylinderGeometry(0.16, 0.14, 0.16, 28),
      dark,
      [0, -0.98, 0]
    );
    [0, 1, 2, 3].forEach((i) => {
      const z = 0.1 - i * 0.066;
      add(
        arm.b,
        new THREE.CapsuleGeometry(0.034, 0.15, 4, 10),
        suit,
        [-s * 0.005, -1.32, z],
        [0, 0, -s * 0.12]
      );
      add(
        arm.b,
        new THREE.CapsuleGeometry(0.031, 0.1, 4, 10),
        suit,
        [-s * 0.05, -1.46, z],
        [0, 0, -s * 0.55]
      );
    });
    add(
      arm.b,
      new THREE.CapsuleGeometry(0.036, 0.15, 4, 10),
      suit,
      [-s * 0.07, -1.22, 0.14],
      [-0.35, 0, -s * 0.4]
    );
  }

  // At ease: weight on one leg, arms loose, looking past you.
  joints.lL.a.rotation.set(-0.05, 0, -0.12);
  joints.rL.a.rotation.set(0.04, 0, 0.09);
  joints.lA.a.rotation.set(0.08, 0, -0.17);
  joints.rA.a.rotation.set(-0.04, 0, 0.17);
  joints.lA.b.rotation.x = -0.3;
  joints.rA.b.rotation.x = -0.22;
  return figure;
}
