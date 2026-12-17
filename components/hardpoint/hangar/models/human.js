// People: a sculpted body in a pilot's kit (flight jacket, trousers,
// harness, gloves, boots), jointed so it can stand, run and breathe. About
// 6.75 tall on y = 0, facing +z. `s` is 1 for the body's left side (+x).
import * as THREE from "three";
import {
  ball,
  blob,
  block,
  bump,
  carve,
  cut,
  egg,
  limb,
  smax,
  smin,
  step,
} from "./sculpt.js";

const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
const pair = (f) => [1, -1].flatMap(f);

/* ---------- Bones ---------- */

/**
 * Every joint, where it sits when the body is at rest, limbs along -y.
 * `soft` (0.63.0): 1 for a woman's frame, narrower in the shoulder.
 */
function skeleton(soft = 0) {
  const bone = (parent, at, rot = [0, 0, 0]) => {
    const b = new THREE.Bone();
    b.position.set(...at);
    b.rotation.set(...rot);
    parent?.add(b);
    return b;
  };
  const hips = bone(null, [0, 3.62, 0]);
  const waist = bone(hips, [0, 0.5, 0]);
  const chest = bone(waist, [0, 0.5, 0]);
  const neck = bone(chest, [0, 0.96, -0.05]);
  const head = bone(neck, [0, 0.32, 0.05]);
  const arm = (s) => {
    const clavicle = bone(chest, [s * 0.16, 0.7, 0]);
    const a = bone(
      clavicle,
      [s * (0.55 - 0.18 * soft), -0.04, -0.03],
      [0, 0, s * 0.36]
    );
    const b = bone(a, [0, -1.14, 0], [-0.16, 0, -s * 0.1]);
    const c = bone(b, [0, -0.98, 0], [-0.04, 0, -s * 0.04]);
    return { clavicle, a, b, c };
  };
  const leg = (s) => {
    const a = bone(
      hips,
      [s * (0.31 + 0.02 * soft), -0.08, 0],
      [0, 0, s * (0.05 + 0.02 * soft)]
    );
    const b = bone(a, [0, -1.62, 0.03], [0.03, 0, -s * 0.02]);
    const c = bone(b, [0, -1.55, -0.02], [-0.03, 0, -s * 0.03]);
    return { a, b, c };
  };
  const j = { lA: arm(-1), rA: arm(1), lL: leg(-1), rL: leg(1) };
  return { hips, waist, chest, neck, head, ...j };
}

/** Turns a point beside a bone, at rest, into one in the world. */
const from = (bone, p) =>
  new THREE.Vector3(...p).applyMatrix4(bone.matrixWorld).toArray();
const turnOf = (bone) => {
  const e = new THREE.Euler().setFromRotationMatrix(
    new THREE.Matrix4().extractRotation(bone.matrixWorld)
  );
  return [e.x, e.y, e.z];
};

/* ---------- The body under the clothes ---------- */

/** `b`: how broad (1) or slim (-1) the build is; `f`: how womanly. */
function anatomy(J, b, f = 0) {
  const wide = (1 + b * 0.05) * (1 - 0.22 * f);
  const thin = 1 - 0.16 * f;
  const torso = [
    egg([0, 4.78, -0.04], [0.55 * wide, 0.74, 0.39 - 0.03 * f], 0.1),
    egg(
      [0, 4.12, 0.0],
      [(0.43 + b * 0.025) * (1 - 0.32 * f), 0.6, 0.31 - 0.04 * f],
      0.25
    ),
    egg(
      [0, 3.68, -0.03],
      [0.53 - b * 0.015 + 0.1 * f, 0.38, 0.36 + 0.04 * f],
      0.2
    ),
    ...(f
      ? pair((s) => [
          egg([s * 0.18, 4.72, 0.22], [0.18, 0.17, 0.18], 0.14, [
            0.2,
            s * 0.2,
            0,
          ]),
        ])
      : []),
    ...pair((s) => [
      // Shoulder blades, back, chest, seat.
      egg([s * 0.36, 4.72, -0.14], [0.26, 0.56, 0.24], 0.16, [0, 0, s * 0.2]),
      egg([s * 0.25, 4.94, 0.2], [0.29, 0.24, 0.19], 0.14, [0.1, s * 0.3, 0]),
      egg([s * 0.23, 3.5, -0.18], [0.27, 0.3, 0.27], 0.12),
      limb([0, 5.72, -0.1], [s * 0.55, 5.36, -0.06], 0.15, 0.16, 0.16),
      limb([s * 0.12, 5.36, 0.08], [s * 0.58, 5.36, 0], 0.15, 0.17, 0.12),
    ]),
  ];
  const arm = (s) => {
    const { a, b: f } = s > 0 ? J.rA : J.lA;
    const A = turnOf(a);
    const F = turnOf(f);
    return [
      egg(from(a, [s * 0.0, -0.1, 0]), [0.24, 0.34, 0.25], 0.16, A),
      limb(
        from(a, [0, -0.1, 0]),
        from(a, [0, -1.12, 0]),
        0.19 * thin,
        0.145 * thin,
        0.12
      ),
      egg(
        from(a, [0, -0.56, 0.07]),
        [0.145 * thin, 0.34, 0.14 * thin],
        0.08,
        A
      ),
      egg(from(a, [0, -0.5, -0.08]), [0.15 * thin, 0.38, 0.13 * thin], 0.08, A),
      limb(
        from(f, [0, 0, 0]),
        from(f, [0, -0.96, 0]),
        0.145 * thin,
        0.095 * thin,
        0.08
      ),
      egg(
        from(f, [s * 0.03, -0.27, 0.02]),
        [0.17 * thin, 0.34, 0.16 * thin],
        0.1,
        F
      ),
    ];
  };
  const leg = (s) => {
    const { a, b: f } = s > 0 ? J.rL : J.lL;
    const A = turnOf(a);
    const F = turnOf(f);
    return [
      limb(from(a, [0, -0.1, 0]), from(a, [0, -1.6, 0.02]), 0.31, 0.2, 0.14),
      egg(from(a, [s * 0.05, -0.68, 0.1]), [0.22, 0.6, 0.2], 0.12, A),
      egg(from(a, [0, -0.72, -0.12]), [0.2, 0.56, 0.17], 0.12, A),
      egg(from(f, [0, 0.02, 0.06]), [0.17, 0.2, 0.17], 0.1, F),
      limb(from(f, [0, 0, 0]), from(f, [0, -1.5, -0.02]), 0.18, 0.115, 0.1),
      egg(from(f, [s * 0.02, -0.46, -0.09]), [0.17, 0.42, 0.16], 0.1, F),
    ];
  };
  return { torso, arm, leg };
}

/* ---------- Cloth ---------- */

/** Where cloth bunches, and how: `rows` folds a unit, `lean` of them. */
function creases(J) {
  const all = [];
  const add = (bone, at, wide, deep, rows, lean, face = 0) => {
    const inv = bone.matrixWorld.clone().invert().elements;
    all.push({ c: from(bone, at), at, inv, wide, deep, rows, lean, face });
  };
  pair((s) => {
    const { a, b } = s > 0 ? J.rA : J.lA;
    add(a, [s * -0.1, -0.3, 0], 0.36, 0.03, 9, 1.5 * s);
    add(a, [0, -0.84, 0.04], 0.36, 0.03, 8, -1.3 * s, 1);
    add(b, [0, -0.08, 0.04], 0.3, 0.045, 11, 0.8 * s, 1);
    add(b, [0, -0.76, 0], 0.26, 0.026, 15, 0.7 * s);
    const { a: t, b: k } = s > 0 ? J.rL : J.lL;
    add(t, [s * -0.06, -0.12, 0.1], 0.42, 0.034, 9, 0.9 * s);
    add(t, [0, -0.86, 0], 0.5, 0.022, 5, 1.6 * s);
    add(k, [0, 0.06, -0.04], 0.34, 0.045, 10, 0.8 * s, -1);
    add(k, [0, -0.62, 0], 0.36, 0.04, 10, 1.1 * s);
    return [];
  });
  add(J.waist, [0, 0.06, 0], 0.62, 0.032, 10, 0.15);
  pair((s) => {
    add(J.chest, [s * 0.5, 0.26, 0.1], 0.46, 0.03, 8, -1.4 * s);
    return [];
  });
  return all;
}

/** How far the cloth stands out at each point of a ball of space. */
const foldsNear = (all) => (cx, cy, cz, r) => {
  const near = all.filter(
    ({ c, wide }) => hypot(c[0] - cx, c[1] - cy, c[2] - cz) < wide * 2.2 + r
  );
  return (x, y, z) => {
    let d = 0;
    for (const { at, inv: m, wide, deep, rows, lean, face } of near) {
      const X = m[0] * x + m[4] * y + m[8] * z + m[12] - at[0];
      const Y = m[1] * x + m[5] * y + m[9] * z + m[13] - at[1];
      const Z = m[2] * x + m[6] * y + m[10] * z + m[14] - at[2];
      const q = (X * X + Y * Y * 1.4 + Z * Z) / (wide * wide);
      if (q > 4.5) continue;
      const warp =
        sin(X * 7.3 + Y * 4.1 + at[1] * 9) + sin(Z * 6.7 - Y * 5.3 + rows);
      const s = rows * (Y + lean * X) + warp * 0.75 + abs(X) * 1.2;
      // Folds gather on the inside of a bend.
      const side = face ? 0.55 + 0.45 * step(-0.15, 0.15, Z * face) : 1;
      d += deep * Math.exp(-q) * (abs(sin(s)) - 0.62) * 1.7 * side;
    }
    return d;
  };
};

/* ---------- What they wear ---------- */

const HEM = 3.86;

/** Each piece of kit as `{ role, shape, from, to, cell, bones }`. */
function kit(J, b, f = 0) {
  const { torso, arm, leg } = anatomy(J, b, f);
  // Her jacket is cut in at the waist (0.63.0).
  const her = f;
  const folds = foldsNear(creases(J));
  const trunk = blob(torso);
  const top = blob([...torso, ...arm(1), ...arm(-1)]);
  const legs = blob([...torso.slice(1), ...leg(1), ...leg(-1)]);
  const parts = [];
  const add = (role, shape, o) => parts.push({ role, shape, ...o });
  const wrist = { 1: from(J.rA.b, [0, -0.9, 0]), [-1]: [0, 0, 0] };
  wrist[-1] = from(J.lA.b, [0, -0.9, 0]);
  const alongArm = { 1: J.rA.b, [-1]: J.lA.b };
  const down = {};
  for (const s of [1, -1])
    down[s] = new THREE.Vector3(0, -1, 0).transformDirection(
      alongArm[s].matrixWorld
    );
  const pastWrist = (x, y, z) => {
    const s = x > 0 ? 1 : -1;
    const [w, v] = [wrist[s], down[s]];
    return (x - w[0]) * v.x + (y - w[1]) * v.y + (z - w[2]) * v.z;
  };

  // The jacket: boxy, short, gathered at the hem.
  const jacketBase = (cx, cy, cz, r) => {
    const t = top(cx, cy, cz, r);
    return (x, y, z) => {
      const body = 1 - step(0.62, 0.95, abs(x));
      const puff =
        0.055 * (1 - 0.3 * her) +
        0.02 * body * (1 - 0.5 * her) +
        0.06 * bump(y, 4.12, 0.2) * body * (1 - 0.9 * her) +
        0.045 * bump(pastWrist(x, y, z), -0.2, 0.16) * (1 - body);
      // Hers is taken in at the waist (0.63.0).
      const cinch = 0.085 * her * bump(y, 4.2, 0.32) * body;
      return t(x, y, z) - puff + cinch;
    };
  };
  const jacket = (cx, cy, cz, r) => {
    const t = jacketBase(cx, cy, cz, r);
    const f = folds(cx, cy, cz, r);
    return (x, y, z) => {
      let d = t(x, y, z) - f(x, y, z);
      // The zip, and a yoke seam across the chest and back.
      if (z > 0 && y < 5.4)
        d += 0.025 * bump(x, 0, 0.022) - 0.012 * bump(x, 0, 0.07);
      d +=
        0.016 * bump(y - 4.92 - abs(x) * 0.42, 0, 0.016) * step(1, 0.7, abs(x));
      if (abs(x) < 0.94) d = smax(d, HEM + 0.05 - y, 0.05);
      d = smax(d, pastWrist(x, y, z) - 0.02, 0.05);
      // Open at the neck.
      const neck = hypot(x * 0.95, z - 0.02 - (y - 5.5) * 0.2) - 0.265;
      return smax(d, -max(neck, 5.42 - y), 0.05);
    };
  };
  add("jacket", jacket, {
    from: [-1.75, 3.05, -0.75],
    to: [1.75, 5.95, 0.75],
    cell: 0.032,
  });

  // Ribbed hem, cuffs and a standing collar.
  const ribs = (cx, cy, cz, r) => {
    const t = top(cx, cy, cz, r);
    return (x, y, z) => {
      const a = atan2(x, z);
      const hem = max(
        t(x, y, z) - 0.085 - 0.012 * sin(a * 64),
        abs(y - HEM) - 0.09
      );
      const s = x > 0 ? 1 : -1;
      const p = pastWrist(x, y, z);
      const around = atan2(x - wrist[s][0], z - wrist[s][2]);
      const cuff = max(
        t(x, y, z) - 0.06 - 0.008 * sin(around * 22),
        abs(p - 0.05) - 0.075
      );
      // The collar leans forward and stands open at the throat.
      const c = y - 5.62;
      const [u, v] = [x * 0.97, z + 0.015 - c * 0.22];
      const open = 0.05 + max(0, c + 0.06) * 0.42;
      const ring = abs(hypot(u, v * 1.02) - 0.315 - c * 0.12) - 0.042;
      let collar = smax(
        ring - 0.006 * sin(y * 70),
        abs(c - 0.02 + 0.1 * step(-0.1, 0.35, v)) - 0.17,
        0.05
      );
      collar = smax(collar, v > 0 ? open - abs(x) : -1, 0.04);
      return min(y < 4.2 && abs(x) < 0.9 ? hem : 9, cuff, collar);
    };
  };
  add("trim", ribs, {
    from: [-1.75, 2.9, -0.75],
    to: [1.75, 5.95, 0.75],
    cell: 0.03,
  });

  // Trousers: pockets on the thighs, bloused over the boots.
  const shin = (s) => from(s > 0 ? J.rL.b : J.lL.b, [0, -0.72, 0]);
  const pocket = (s) => {
    const bone = s > 0 ? J.rL.a : J.lL.a;
    const rot = turnOf(bone);
    return [
      block(
        from(bone, [s * 0.3, -0.98, 0.02]),
        [0.09, 0.27, 0.2],
        0.05,
        0.05,
        rot
      ),
      block(
        from(bone, [s * 0.315, -0.76, 0.02]),
        [0.1, 0.07, 0.215],
        0.03,
        0.02,
        rot
      ),
    ];
  };
  const pockets = blob(pocket(-1));
  const cuffY = shin(1)[1];
  const trousers = (cx, cy, cz, r) => {
    const t = legs(cx, cy, cz, r);
    const f = folds(cx, cy, cz, r);
    const k = pockets(cx, cy, cz, r);
    return (x, y, z) => {
      const puff = 0.052 + 0.09 * bump(y, cuffY + 0.04, 0.17);
      let d = t(x, y, z) - puff - f(x, y, z);
      d = smin(d, k(x, y, z) - f(x, y, z) * 0.5, 0.05);
      d = smax(d, y - 4.0, 0.03);
      return smax(d, cuffY - 0.17 - y, 0.07);
    };
  };
  add("trousers", trousers, {
    from: [-0.95, 0.75, -0.75],
    to: [0.95, 4.05, 0.65],
    cell: 0.036,
  });

  // The harness: webbing that lies on the cloth and takes the chute's pull.
  const webbing = (cx, cy, cz, r) => {
    const t = trunk(cx, cy, cz, r);
    const l = legs(cx, cy, cz, r);
    return (x, y, z) => {
      const d = t(x, y, z) - 0.1 - 0.07 * bump(y, 4.12, 0.2);
      const shell = abs(d - 0.006) - 0.019;
      const ax = abs(x);
      const lean = ax - 0.3 - (z > 0 ? 0.1 : 0.04) * step(4.5, 5.4, y);
      const over = max(abs(lean) - 0.08, 4.02 - y);
      const across = max(abs(y - 4.72) - 0.06, ax - 0.36, -z);
      const belt = abs(y - 4.02 - z * 0.06) - 0.085;
      const e = abs(l(x, y, z) - 0.082) - 0.02;
      const lift = y - 2.72 - (x - 0.33) * 0.12;
      const loop = max(min(abs(lift - 0.2), abs(lift + 0.2)) - 0.045, 0.05 - x);
      return min(
        smax(shell, min(over, across, belt), 0.025),
        smax(e, loop, 0.025)
      );
    };
  };
  add("web", webbing, {
    from: [-0.85, 2.6, -0.75],
    to: [0.85, 5.8, 0.75],
    cell: 0.02,
  });

  // Buckles, the release box on the chest, pouches, the chute on the back.
  const hard = blob([
    block([0, 4.72, 0.52], [0.13, 0.13, 0.06], 0.03, 0.01, [-0.1, 0, 0]),
    ...pair((s) => [
      block([s * 0.31, 4.72, 0.475], [0.085, 0.07, 0.035], 0.015, 0.01, [
        -0.05,
        s * 0.45,
        0,
      ]),
      block([s * 0.34, 5.16, 0.45], [0.085, 0.05, 0.03], 0.012, 0.01, [
        -0.5,
        s * 0.35,
        0,
      ]),
      block([s * 0.4, 4.0, 0.37], [0.12, 0.14, 0.075], 0.03, 0.01, [
        0,
        s * 0.75,
        0,
      ]),
    ]),
    block([0, 4.05, 0.43], [0.1, 0.085, 0.03], 0.02, 0.01),
  ]);
  const thigh = turnOf(J.rL.a);
  const holster = blob([
    block(
      from(J.rL.a, [0.36, -0.86, 0.0]),
      [0.07, 0.33, 0.13],
      0.04,
      0.01,
      thigh
    ),
    block(
      from(J.rL.a, [0.37, -0.5, -0.03]),
      [0.045, 0.14, 0.07],
      0.03,
      0.02,
      [-0.25, 0, 0]
    ),
  ]);
  add("holster", holster, {
    from: [0.45, 2.1, -0.4],
    to: [0.95, 3.35, 0.4],
    cell: 0.024,
  });
  add("buckle", hard, {
    from: [-0.7, 3.8, 0.15],
    to: [0.7, 5.35, 0.75],
    cell: 0.022,
  });
  const pack = blob([
    block([0, 4.84, -0.62], [0.4, 0.5, 0.2], 0.13, 0.05, [0.04, 0, 0]),
    block([0, 4.16, -0.55], [0.33, 0.16, 0.17], 0.1, 0.06),
    block([0, 5.2, -0.66], [0.42, 0.09, 0.2], 0.07, 0.03, [0.04, 0, 0]),
  ]);
  const sewn = (cx, cy, cz, r) => {
    const p = pack(cx, cy, cz, r);
    return (x, y, z) =>
      p(x, y, z) -
      0.012 * (abs(sin(y * 13 + sin(x * 5) * 0.7)) - 0.5) +
      0.02 * bump(abs(x) - 0.2, 0, 0.02);
  };
  // Not on her: her hair falls down her back where it would be.
  if (!her)
    add("pack", sewn, {
      from: [-0.6, 3.85, -1],
      to: [0.6, 5.5, -0.2],
      cell: 0.036,
    });

  // One armoured shoulder, two plates deep, strapped to the jacket. Knees
  // and the other forearm match it.
  const plates = (cx, cy, cz, r) => {
    const t = top(cx, cy, cz, r);
    const l = legs(cx, cy, cz, r);
    const a = J.lA.a.matrixWorld.clone().invert().elements;
    const f = J.rA.b.matrixWorld.clone().invert().elements;
    const k = [J.rL.b, J.lL.b].map(
      (q) => q.matrixWorld.clone().invert().elements
    );
    const put = (m, x, y, z) => [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
    ];
    return (x, y, z) => {
      let d = 9;
      if (x < -0.4 && y > 4) {
        const [X, Y, Z] = put(a, x, y, z);
        const q = t(x, y, z);
        const face = max(X - 0.1, abs(Z) - 0.29 + max(0, -Y - 0.2) * 0.25);
        const one = smax(
          abs(q - 0.15) - 0.035,
          max(face, abs(Y - 0.0) - 0.25),
          0.03
        );
        const two = smax(
          abs(q - 0.115) - 0.03,
          max(face + 0.03, abs(Y + 0.36) - 0.2),
          0.03
        );
        d = min(one, two);
      }
      if (x > 0.8) {
        const [X, Y, Z] = put(f, x, y, z);
        const q = t(x, y, z);
        const face = max(-X - 0.03, abs(Z) - 0.17 - Y * 0.06);
        d = min(
          d,
          smax(abs(q - 0.125) - 0.035, max(face, abs(Y + 0.5) - 0.3), 0.03)
        );
      }
      if (y < 2.6 && abs(x) < 0.9) {
        const [X, Y, Z] = put(k[x > 0 ? 0 : 1], x, y, z);
        const q = l(x, y, z);
        const shape = max(
          -Z,
          abs(X) - 0.19 + max(0, -Y) * 0.25,
          abs(Y + 0.02) - 0.25
        );
        d = min(d, smax(abs(q - 0.13) - 0.04, shape, 0.035));
      }
      return d;
    };
  };
  add("plate", plates, {
    from: [-1.75, 1.3, -0.75],
    to: [1.75, 5.9, 0.75],
    cell: 0.03,
  });

  // Lines of light: the yoke, the forearm, the spine of the chute.
  const piping = (cx, cy, cz, r) => {
    const t = jacketBase(cx, cy, cz, r);
    const p = pack(cx, cy, cz, r);
    return (x, y, z) => {
      const d = t(x, y, z) - 0.012;
      const yoke = max(
        hypot(d, y - 4.92 - abs(x) * 0.42) - 0.014,
        abs(x) - 0.7,
        0.05 - abs(x)
      );
      const back = max(
        hypot(p(x, y, z) - 0.005, abs(x) - 0.2) - 0.016,
        z + 0.6,
        abs(y - 4.75) - 0.3
      );
      // No pack on her, so no chute's spine to light.
      return her ? yoke : min(yoke, back);
    };
  };
  add("neon", piping, {
    from: [-0.85, 4.35, -0.95],
    to: [0.85, 5.45, 0.65],
    cell: 0.02,
  });

  for (const s of [1, -1]) {
    add("glove", glove(s > 0 ? J.rA.c : J.lA.c, s), {
      cell: 0.02,
      near: [s > 0 ? J.rA.c : J.lA.c, [0, -0.3, 0.03], 0.6],
    });
    const foot = s > 0 ? J.rL.c : J.lL.c;
    const [upper, sole] = boot(foot, s);
    add("boot", upper, { cell: 0.028, near: [foot, [0, 0.35, 0.2], 1.0] });
    add("sole", sole, { cell: 0.028, near: [foot, [0, -0.3, 0.22], 0.75] });
  }
  return parts;
}

/** A gloved hand, half closed, the way hands hang. */
function glove(bone, s) {
  const at = (p) => from(bone, p);
  const rot = turnOf(bone);
  const parts = [
    // Cuff, palm, the heel of the hand.
    limb(at([0, 0.2, 0]), at([0, -0.02, 0]), 0.155, 0.12, 0.03),
    egg(at([0, -0.2, 0.01]), [0.078, 0.2, 0.165], 0.06, rot),
    block(at([s * 0.065, -0.2, 0.01]), [0.02, 0.1, 0.11], 0.02, 0.02, rot),
  ];
  // Fingers: three bones each, curling towards the thigh.
  [0.128, 0.045, -0.038, -0.115].forEach((z, i) => {
    const long = [0.95, 1.06, 1, 0.82][i];
    const curl = 0.17 + i * 0.07;
    let p = [0, -0.35 + abs(i - 1) * 0.012, z];
    let a = 0.1;
    [0.17, 0.125, 0.09].forEach((l, n) => {
      a += curl * (n ? 1.5 : 0.8);
      const q = [
        p[0] - s * sin(a) * l * long,
        p[1] - cos(a) * l * long,
        p[2] * (n ? 0.985 : 1),
      ];
      parts.push(
        limb(
          at(p),
          at(q),
          0.051 - n * 0.004,
          0.048 - n * 0.005,
          n ? 0.015 : 0.035
        )
      );
      p = q;
    });
  });
  // Thumb: across the front, relaxed.
  parts.push(
    limb(at([0, -0.1, 0.1]), at([-s * 0.035, -0.23, 0.2]), 0.062, 0.052, 0.06),
    limb(
      at([-s * 0.035, -0.23, 0.2]),
      at([-s * 0.07, -0.36, 0.215]),
      0.05,
      0.04,
      0.015
    )
  );
  return blob(parts);
}

/** A laced boot: the upper and its sole. */
function boot(bone, s) {
  const at = (p) => from(bone, p);
  const floor = -at([0, 0, 0])[1];
  const inv = bone.matrixWorld.clone().invert().elements;
  const shape = blob([
    limb(at([0, 0.86, -0.04]), at([0, 0.1, -0.04]), 0.235, 0.175, 0.1),
    egg(at([0, 0.5, -0.1]), [0.2, 0.3, 0.2], 0.1),
    limb(
      at([0, floor + 0.2, -0.1]),
      at([s * 0.02, floor + 0.17, 0.42]),
      0.19,
      0.17,
      0.14
    ),
    egg(at([s * 0.025, floor + 0.15, 0.46]), [0.19, 0.17, 0.26], 0.08),
    egg(at([0, floor + 0.16, -0.16]), [0.175, 0.2, 0.2], 0.08),
  ]);
  const local = (x, y, z) => [
    inv[0] * x + inv[4] * y + inv[8] * z + inv[12],
    inv[1] * x + inv[5] * y + inv[9] * z + inv[13],
    inv[2] * x + inv[6] * y + inv[10] * z + inv[14],
  ];
  const upper = (cx, cy, cz, r) => {
    const d = shape(cx, cy, cz, r);
    return (x, y, z) => {
      const [X, Y, Z] = local(x, y, z);
      let q = d(x, y, z);
      // Laces up the front, a toe cap, a padded cuff, a strap.
      const up = Y * 0.75 - Z * 0.55;
      if (Z > 0.02 && abs(X) < 0.13 && Z < 0.36)
        q -=
          0.02 *
          step(0.13, 0.09, abs(X)) *
          step(0.36, 0.3, Z) *
          abs(sin(up * 24 + abs(X) * 5));
      q -= 0.018 * step(0.4, 0.42, Z - abs(X) * 0.3);
      q -= 0.028 * bump(Y, 0.76, 0.07);
      q -= 0.022 * step(0.06, 0.045, abs(Y - 0.22 + Z * 0.2));
      q = smax(q, Y - 0.84, 0.05);
      return max(q, 0.075 - y);
    };
  };
  const sole = (cx, cy, cz, r) => {
    const d = shape(cx, cy, cz, r);
    return (x, y, z) => {
      const [, , Z] = local(x, y, z);
      const lift = 0.035 * step(0.45, 0.75, Z);
      const tread = 0.03 * step(-0.2, 0.2, sin(Z * 26));
      const heel = Z < 0.06 && Z > -0.02 ? 0.05 : 0;
      return smax(
        d(x, 0.17, z) - 0.028,
        max(y - 0.115 - lift, lift + heel * 0.8 + tread * 0.6 - y + 0.004),
        0.02
      );
    };
  };
  return [upper, sole];
}

/* ---------- The head ---------- */

/** Where the middle of the head is, from the head joint. */
const HEAD = [0, 0.4, 0.06];

/**
 * A face under an open helmet with a lit visor, or bare-headed with hair.
 * `j`: how square the jaw is, 1 to -1.
 */
function headParts(J, { b, hair, soft = 0 }) {
  const O = from(J.head, HEAD);
  const at = (p) => [O[0] + p[0], O[1] + p[1], O[2] + p[2]];
  const jaw = 0.02 * b - 0.03 * soft;
  // An oval that narrows to a small chin, with some cheek on it: a person
  // you'd share a cockpit with, not a statue's jaw.
  const face = [
    egg(at([0, 0.1, -0.06]), [0.315, 0.35, 0.39], 0.1),
    egg(at([0, -0.06, 0.1]), [0.245 + jaw * 0.5, 0.3, 0.262], 0.12),
    // The jaw slopes in to the chin, and the chin is round and short.
    ...pair((s) => [
      limb(
        at([s * (0.172 + jaw), -0.185, 0.0]),
        at([s * 0.042, -0.328, 0.224]),
        0.062,
        0.052,
        0.1
      ),
      // Cheeks: round, highest under the eyes, and never hollow.
      egg(at([s * 0.15, -0.085, 0.225]), [0.085, 0.07, 0.085], 0.12),
      egg(at([s * 0.115, -0.2, 0.19]), [0.085, 0.1, 0.09], 0.12),
    ]),
    egg(at([0, -0.318, 0.255]), [0.058 + jaw, 0.052, 0.052], 0.12),
    limb(
      at([-0.13, 0.085, 0.265]),
      at([0.13, 0.085, 0.265]),
      0.045,
      0.045,
      0.1
    ),
    ...pair((s) => [
      cut(egg(at([s * 0.118, 0.01, 0.36]), [0.07, 0.042, 0.055], 0.06)),
    ]),
    // Nose.
    limb(at([0, 0.05, 0.318]), at([0, -0.092, 0.385]), 0.021, 0.026, 0.045),
    ball(at([0, -0.106, 0.386]), 0.032, 0.03),
    ...pair((s) => [
      egg(at([s * 0.035, -0.116, 0.355]), [0.023, 0.02, 0.03], 0.02),
      cut(egg(at([s * 0.017, -0.141, 0.372]), [0.009, 0.008, 0.014], 0.012)),
    ]),
    // What the lips lie on, the dip under them, and the line between them,
    // turned up a little at the ends.
    egg(at([0, -0.21, 0.262]), [0.14, 0.075, 0.068], 0.1),
    egg(at([0, -0.199, 0.318]), [0.078, 0.015, 0.017], 0.025),
    egg(at([0, -0.235, 0.312]), [0.062, 0.018, 0.021], 0.025),
    cut(egg(at([0, -0.28, 0.356]), [0.05, 0.014, 0.02], 0.05)),
  ];
  const smile = (X) => -0.217 + X * X * 1.7;
  /** Below zero on the lips, seen from the front. */
  const lips = (X, Y) => {
    const w = max(0, 1 - (X / 0.104) ** 2);
    const up = 0.021 * Math.sqrt(w) * (1 - 0.28 * bump(X, 0, 0.014));
    const low = 0.027 * w;
    const q = Y - smile(X);
    return q > 0 ? q - up : -q - low;
  };
  face.push(
    // Neck: two cords and a throat.
    limb(
      at([0, -0.25, -0.09]),
      at([0, -0.95, -0.16]),
      0.175 + b * 0.015,
      0.2,
      0.07
    ),
    ...pair((s) => [
      limb(
        at([s * 0.19, -0.2, -0.08]),
        at([s * 0.06, -0.82, 0.04]),
        0.045,
        0.05,
        0.07
      ),
      egg(at([s * 0.325, -0.03, -0.03]), [0.03, 0.095, 0.06], 0.025, [
        0.2,
        s * 0.35,
        0,
      ]),
      cut(
        egg(
          at([s * 0.352, -0.02, -0.01]),
          [0.018, 0.055, 0.032],
          0.02,
          [0.2, 0, 0]
        )
      ),
    ]),
    egg(at([0, -0.55, 0.03]), [0.04, 0.07, 0.035], 0.07)
  );
  const skull = blob(face);
  const skin = (cx, cy, cz, r) => {
    const k = skull(cx, cy, cz, r);
    return (x, y, z) => {
      const d = k(x, y, z);
      const [X, Y, Z] = [x - O[0], y - O[1], z - O[2]];
      if (Z < 0.2 || abs(X) > 0.14 || abs(Y + 0.21) > 0.06) return d;
      const line = bump(Y - smile(X), 0, 0.007) * step(0.114, 0.09, abs(X));
      return d + 0.012 * line;
    };
  };
  const parts = [];
  const box = { from: at([-0.6, -0.95, -0.7]), to: at([0.6, 0.7, 0.62]) };
  parts.push({
    role: "skin",
    cell: 0.0125,
    ridge: 3,
    shape: skin,
    from: at([-0.42, -0.95, -0.5]),
    to: at([0.42, hair ? 0.5 : 0.22, 0.5]),
  });
  // The lips are a shade of their own, laid on the mouth.
  const mouth = (cx, cy, cz, r) => {
    const k = skin(cx, cy, cz, r);
    return (x, y, z) => {
      // Thickest in the middle and gone under the skin at the edge.
      const edge = step(-0.009, 0.005, lips(x - O[0], y - O[1]));
      return max(k(x, y, z) - 0.005 + 0.016 * edge, O[2] + 0.22 - z);
    };
  };
  parts.push({
    role: "lips",
    cell: 0.0085,
    ridge: 99,
    shape: mouth,
    from: at([-0.13, -0.27, 0.24]),
    to: at([0.13, -0.16, 0.42]),
  });
  if (hair) return parts;

  // The helmet: a shell over the skull with the face cut out of it.
  const crown = blob([
    egg(at([0, 0.1, -0.06]), [0.405, 0.43, 0.475], 0.1),
    egg(at([0, -0.1, -0.12]), [0.395, 0.34, 0.385], 0.14),
    ...pair((s) => [
      limb(
        at([s * 0.31, -0.02, 0.02]),
        at([s * 0.27, -0.28, 0.1]),
        0.11,
        0.07,
        0.08
      ),
    ]),
  ]);
  /** Below zero in the face opening. */
  const opening = (X, Y, Z) =>
    smax(
      smax(Y - 0.19 - Z * 0.05, 0.1 - Z - max(0, -Y) * 0.12, 0.12),
      abs(X) - 0.29,
      0.12
    );
  const under = (Y, Z) => -0.31 - Z * 0.14 - Y;
  const helmet = (cx, cy, cz, r) => {
    const c = crown(cx, cy, cz, r);
    return (x, y, z) => {
      const [X, Y, Z] = [x - O[0], y - O[1], z - O[2]];
      const d = c(x, y, z);
      let q = smax(d, -(d + 0.07), 0.02);
      // A ridge down the middle, and a seam either side of it.
      q -= 0.022 * step(0.115, 0.06, abs(X)) * step(-0.1, 0.15, Y);
      q +=
        0.012 * bump(Y - 0.13 - Z * 0.12, 0, 0.012) * step(0.12, 0.16, abs(X));
      q = smax(q, -opening(X, Y, Z), 0.035);
      return smax(q, under(Y, Z), 0.04);
    };
  };
  parts.push({ role: "helmet", cell: 0.021, shape: helmet, ...box });

  // Ear cups, the chin strap and the rim's rubber.
  const cups = blob(
    pair((s) => [
      egg(at([s * 0.405, -0.07, -0.03]), [0.065, 0.15, 0.135], 0.02),
      cut(egg(at([s * 0.485, -0.07, -0.03]), [0.03, 0.075, 0.07], 0.02)),
    ])
  );
  const rubber = (cx, cy, cz, r) => {
    const c = crown(cx, cy, cz, r);
    const e = cups(cx, cy, cz, r);
    const k = skin(cx, cy, cz, r);
    return (x, y, z) => {
      const [X, Y, Z] = [x - O[0], y - O[1], z - O[2]];
      const rim = max(
        hypot(c(x, y, z) + 0.03, opening(X, Y, Z)) - 0.03,
        under(Y, Z) - 0.02
      );
      // Under the jaw, from ear to ear.
      const strap = max(
        abs(k(x, y, z) - 0.014) - 0.016,
        abs(Z - 0.13 + Y * 0.12) - 0.032,
        Y + 0.16,
        -0.48 - Y
      );
      return min(rim, e(x, y, z), strap);
    };
  };
  parts.push({ role: "rubber", cell: 0.02, shape: rubber, ...box });

  // The visor wraps from ear to ear, over the eyes, off the nose.
  const lens = (cx, cy, cz, r) => {
    const e = blob([egg(at([0, 0.03, 0.02]), [0.365, 0.5, 0.415], 0.01)])(
      cx,
      cy,
      cz,
      r
    );
    return (x, y, z) => {
      const [X, Y, Z] = [x - O[0], y - O[1], z - O[2]];
      const nose = 0.05 * bump(X, 0, 0.07);
      const tall =
        abs(Y - 0.035 - nose * 0.5 - X * X * 0.25) -
        0.098 +
        nose * 0.5 +
        X * X * 0.5;
      return smax(abs(e(x, y, z)) - 0.02, max(tall, 0.1 - Z), 0.03);
    };
  };
  parts.push({ role: "visor", cell: 0.02, shape: lens, ...box });
  if (soft) {
    // Her hair, out of the back of the helmet in a tail.
    // Her hair, out of the back of the helmet and over one shoulder in a
    // braid, so you see it from the front too.
    const path = new THREE.CatmullRomCurve3(
      [
        [0, -0.2, -0.4],
        [0.2, -0.38, -0.32],
        [0.36, -0.6, -0.08],
        [0.4, -0.84, 0.24],
        [0.35, -1.14, 0.52],
        [0.31, -1.46, 0.6],
        [0.3, -1.7, 0.58],
      ].map((p) => new THREE.Vector3(...at(p)))
    );
    const n = 22;
    const braid = [egg(at([0, -0.18, -0.38]), [0.16, 0.12, 0.11], 0.05)];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const c = path.getPoint(t);
      const along = path.getTangent(t);
      const side = new THREE.Vector3(0, 0, 1).cross(along).normalize();
      const r = 0.085 * (1 - 0.55 * t ** 1.6);
      const o = side.multiplyScalar(((i % 2) * 2 - 1) * r * 0.45);
      braid.push(ball(c.add(o).toArray(), r, 0.035));
    }
    braid.push(
      ...pair((s) => [
        limb(
          at([s * 0.27, 0.06, 0.2]),
          at([s * 0.29, -0.16, 0.24]),
          0.045,
          0.035,
          0.03
        ),
        limb(
          at([s * 0.29, -0.16, 0.24]),
          at([s * 0.255, -0.34, 0.25]),
          0.035,
          0.008,
          0.02
        ),
      ])
    );
    // And the rest of it loose under the helmet's rim, down past her
    // shoulders all round the back (0.63.0): long hair at a glance, with
    // the helmet on.
    for (let i = 0; i <= 26; i++) {
      const a = -2.1 + (4.2 * i) / 26;
      const [sa, ca] = [Math.sin(a), Math.cos(a)];
      const back = Math.max(0, ca);
      const top = at([0.3 * sa, -0.06, -0.3 * ca - 0.02]);
      const mid = at([0.38 * sa, -0.5, -0.38 * ca - 0.08]);
      const end = at([
        0.4 * sa,
        -0.9 - 0.95 * back,
        -0.33 * ca - 0.14 * back + 0.1 * (1 - back),
      ]);
      braid.push(
        limb(top, mid, 0.1, 0.1, 0.12),
        limb(mid, end, 0.1, 0.06, 0.12)
      );
    }
    const tail = blob(braid);
    const combed = (cx, cy, cz, r) => {
      const t = tail(cx, cy, cz, r);
      // Combed straight down: fine lines round the head, not a rope's twist.
      return (x, y, z) =>
        t(x, y, z) - 0.006 * sin(atan2(x - O[0], z - O[2]) * 46);
    };
    parts.push({
      role: "tail",
      cell: 0.02,
      shape: combed,
      from: at([-0.55, -1.85, -0.7]),
      to: at([0.6, 0.14, 0.75]),
    });
  }
  return parts;
}

/* ---------- Putting them together ---------- */

/** How much of each bone moves a point: the two or so that matter. */
function weigh(J, bones, role, side) {
  const id = new Map(bones.map((k, i) => [k, i]));
  const inv = new Map(
    bones.map((k) => [k, k.matrixWorld.clone().invert().elements])
  );
  const along = (bone, x, y, z) => {
    const m = inv.get(bone);
    return -(m[1] * x + m[5] * y + m[9] * z + m[13]);
  };
  const one = (bone) => [[id.get(bone), 1]];
  if (role === "tail") {
    // On the head, then lying on the chest.
    const neck = from(J.head, HEAD)[1] - 0.5;
    return (x, y) => {
      const w = step(neck - 0.25, neck + 0.1, y);
      return [
        [id.get(J.head), w],
        [id.get(J.chest), 1 - w],
      ];
    };
  }
  if (["skin", "lips", "helmet", "rubber", "visor"].includes(role))
    return (x, y) => {
      const w = step(5.62, 5.98, y);
      const c = step(5.35, 5.62, y);
      return role !== "skin"
        ? one(J.head)
        : [
            [id.get(J.head), w],
            [id.get(J.neck), (1 - w) * c],
            [id.get(J.chest), (1 - w) * (1 - c)],
          ];
    };
  if (role === "glove") return () => one((side > 0 ? J.rA : J.lA).c);
  if (role === "boot" || role === "sole") {
    const { b, c } = side > 0 ? J.rL : J.lL;
    return (x, y, z) => {
      const w = step(-0.32, 0.02, along(c, x, y, z));
      return [
        [id.get(c), w],
        [id.get(b), 1 - w],
      ];
    };
  }
  if (role === "holster") return () => one(J.rL.a);
  if (role === "pack" || role === "buckle")
    return (x, y) => one(y > 4.3 ? J.chest : y > 3.95 ? J.waist : J.hips);
  return (x, y, z) => {
    const s = x > 0 ? 1 : -1;
    const out = [];
    let left = 1;
    const give = (bone, w) => {
      const v = left * w;
      if (v > 0.002) out.push([id.get(bone), v]);
      left -= v;
    };
    const A = s > 0 ? J.rA : J.lA;
    const L = s > 0 ? J.rL : J.lL;
    if (y < 4.02 && abs(x) < 0.95 && !(role === "jacket" || role === "trim")) {
      // Legs.
      const hip =
        step(-0.2, 0.3, along(L.a, x, y, z)) * step(-0.02, 0.07, abs(x));
      const w = step(3.8, 3.4, y) * max(hip, step(3.35, 3.05, y));
      const k = step(-0.16, 0.16, along(L.b, x, y, z)) * step(2.3, 2.1, y);
      give(L.b, w * k);
      give(L.a, left < 1 ? (w * (1 - k)) / left : w);
      give(J.hips, step(4.15, 3.85, y));
      give(J.waist, 1);
      return out;
    }
    // Arms: past the shoulder, and nearer the arm than the ribs.
    const m = inv.get(A.a);
    const off = hypot(
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    );
    const t = along(A.a, x, y, z);
    const w =
      t > 0.6
        ? step(0.62, 0.4, off)
        : step(-0.16, 0.26, t) *
          step(0.44, 0.24, off - max(0, t) * 0.2) *
          step(0.5, 0.74, abs(x));
    const past = t > 0.75 ? step(-0.14, 0.14, along(A.b, x, y, z)) : 0;
    const hand = past > 0.9 ? step(-0.06, 0.08, along(A.c, x, y, z)) : 0;
    give(A.c, w * past * hand);
    give(A.b, left > 0 ? (w * past * (1 - hand)) / left : 0);
    give(A.a, left > 0.002 ? min(1, (w * (1 - past)) / left) : 0);
    give(A.clavicle, step(0.3, 0.6, abs(x)) * step(4.9, 5.2, y) * 0.7);
    give(J.chest, step(4.35, 4.75, y));
    give(J.waist, step(3.8, 4.2, y));
    give(J.hips, 1);
    return out;
  };
}

const bodies = new Map();
/** The carved meshes of one build, made once and shared. */
function carved(options) {
  const key = JSON.stringify(options);
  if (bodies.has(key)) return bodies.get(key);
  const J = skeleton(options.soft);
  J.hips.updateMatrixWorld(true);
  const bones = [];
  J.hips.traverse((k) => bones.push(k));
  const parts = [...kit(J, options.b, options.soft)];
  if (options.head) parts.push(...headParts(J, options));
  const made = parts.map(({ role, shape, cell, near, ...box }) => {
    if (near) {
      const c = from(near[0], near[1]);
      box.from = c.map((v, i) => v - near[2] * (i === 0 ? 0.6 : 1));
      box.to = c.map((v, i) => v + near[2] * (i === 0 ? 0.6 : 1));
      box.from[1] = max(box.from[1], -0.05);
    }
    const geo = carve(shape, { ...box, cell: cell * options.detail });
    const side = near && near[0].matrixWorld.elements[12] > 0 ? 1 : -1;
    const get = weigh(J, bones, role, side);
    const P = geo.attributes.position;
    const index = new Uint16Array(P.count * 4);
    const weight = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) {
      const w = get(P.getX(i), P.getY(i), P.getZ(i))
        .sort((p, q) => q[1] - p[1])
        .slice(0, 4);
      const sum = w.reduce((n, [, v]) => n + v, 0) || 1;
      w.forEach(([b, v], k) => {
        index[i * 4 + k] = b;
        weight[i * 4 + k] = v / sum;
      });
    }
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(index, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(weight, 4));
    return { role, geo };
  });
  bodies.set(key, made);
  return made;
}

/**
 * Someone in a pilot's kit. `mat(role)` gives each part its material.
 * `build`: broad (1) to slim (-1); `soft`: 1 for a woman (0.63.0). `head`: their own face, or none, for a
 * mask to be put on `head`. `detail`: how coarse, 1 for up close.
 */
export function buildHuman({
  mat,
  build = 0,
  soft = 0,
  head = true,
  hair = null,
  detail = 1,
}) {
  const g = new THREE.Group();
  const J = skeleton(soft);
  g.add(J.hips);
  g.updateMatrixWorld(true);
  const bones = [];
  J.hips.traverse((k) => bones.push(k));
  const rig = new THREE.Skeleton(bones);
  const materials = new Map();
  for (const { role, geo } of carved({ b: build, soft, head, hair, detail })) {
    if (!materials.has(role)) materials.set(role, mat(role));
    const mesh = new THREE.SkinnedMesh(geo, materials.get(role));
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    mesh.bind(rig, new THREE.Matrix4());
  }
  return { group: g, joints: J, materials };
}

/* ---------- How they stand and move ---------- */

/** Between `[when, how much]` marks round a stride, eased. */
function along(marks, u) {
  let i = 1;
  while (i < marks.length - 1 && u > marks[i][0]) i++;
  const [t0, v0] = marks[i - 1];
  const [t1, v1] = marks[i];
  const n = min(1, max(0, (u - t0) / (t1 - t0)));
  return v0 + (v1 - v0) * n * n * (3 - 2 * n);
}

/**
 * One leg of a walk, from its heel landing (0) to the next (1): on the
 * ground until 0.6. Thigh forwards is positive; `foot` is the sole's own
 * slope, toes down positive, whatever the leg does above it.
 */
const STRIDE = {
  knee: [
    [0, 0.06],
    [0.13, 0.3],
    [0.4, 0.1],
    [0.6, 0.62],
    [0.73, 1.1],
    [0.97, 0.04],
    [1, 0.06],
  ],
  foot: [
    [0, -0.32],
    [0.1, 0],
    [0.38, 0],
    [0.6, 0.8],
    [0.76, 0.35],
    [0.94, -0.3],
    [1, -0.32],
  ],
};
const THIGH_ON = 0.44;
const THIGH_OFF = -0.3;

/** A walk: weight through the hips, heel then toe, arms left to swing. */
function walkHuman(J, p) {
  const { hips, waist, chest, neck, head, lA, rA, lL, rL } = J;
  const turn = (((p / (PI * 2)) % 1) + 1) % 1;
  let high = 0;
  for (const [leg, off] of [
    [lL, 0],
    [rL, 0.5],
  ]) {
    const u = (turn + off) % 1;
    // Steady while it carries you, then a quick swing through.
    const n = (u - 0.6) / 0.36;
    const thigh =
      u < 0.6
        ? THIGH_ON + ((THIGH_OFF - THIGH_ON) * u) / 0.6
        : THIGH_OFF +
          (THIGH_ON + 0.06 - THIGH_OFF) * sin((min(1, n) * PI) / 2) -
          0.06 * max(0, (u - 0.96) / 0.04);
    const knee = along(STRIDE.knee, u);
    const foot = along(STRIDE.foot, u);
    leg.a.rotation.set(-thigh, 0, leg === lL ? 0.03 : -0.03);
    leg.b.rotation.set(knee, 0, 0);
    leg.c.rotation.set(foot + thigh - knee, 0, 0);
    // The sole's lowest point, heel or ball, is what stands on the floor.
    const sole = 0.37 * cos(foot) + max(0.5 * sin(foot), -0.18 * sin(foot), 0);
    high = max(high, 1.62 * cos(thigh) + 1.55 * cos(knee - thigh) + sole);
  }
  const s = sin(turn * PI * 2);
  const c = cos(turn * PI * 2);
  // Over the leg that carries you (the left, for the first half).
  hips.position.set(-0.09 * s, high + 0.08, 0);
  hips.rotation.set(0.03, c * 0.14, -s * 0.06);
  waist.rotation.set(0.02, -c * 0.12, s * 0.05);
  chest.rotation.set(0.04, -c * 0.16, s * 0.045);
  neck.rotation.set(0.02, c * 0.07, -s * 0.02);
  head.rotation.set(0.05, c * 0.07, -s * 0.015);
  // Each arm goes with the other leg.
  for (const [arm, way, side] of [
    [lA, 1, -1],
    [rA, -1, 1],
  ]) {
    const back = way * c;
    arm.a.rotation.set(0.04 + back * 0.4, 0, side * 0.2);
    arm.b.rotation.set(-0.34 + min(0, back) * 0.28, 0, -side * 0.1);
    arm.c.rotation.set(-0.1, 0, side * -0.05);
  }
}

/** Puts a body in a pose. `p`: where in the stride a runner is, radians. */
export function poseHuman(J, p, mode = "run") {
  const { hips, waist, chest, neck, head, lA, rA, lL, rL } = J;
  const set = (k, x, y = 0, z = 0) => k.rotation.set(x, y, z);
  const s = sin(p ?? 0);
  const c = cos(p ?? 0);
  hips.position.y = 3.62;
  hips.position.x = 0;
  for (const k of [hips, waist, chest, neck, head]) set(k, 0);
  set(lA.clavicle, 0);
  set(rA.clavicle, 0);
  set(lL.c, 0);
  set(rL.c, 0);
  set(lA.c, 0, 0, 0.05);
  set(rA.c, 0, 0, -0.05);
  if (mode === "stand" || p === null) {
    // At ease: weight on the left leg, that hip up, shoulders the other way.
    hips.position.set(0.07, 3.585, 0);
    set(hips, 0.02, -0.1, 0.055);
    set(waist, -0.03, 0.03, -0.06);
    set(chest, -0.02, 0.1, -0.045);
    set(neck, 0.06, 0.06, 0.02);
    set(head, 0.0, 0.12, 0.03);
    set(rL.a, 0.0, 0.1, -0.05);
    set(rL.b, 0.03, 0, 0.0);
    set(rL.c, -0.05, 0.05, -0.01);
    set(lL.a, -0.17, -0.22, -0.2);
    set(lL.b, 0.28, 0, 0.02);
    set(lL.c, -0.13, 0, 0.11);
    set(rA.a, 0.08, 0, 0.15);
    set(rA.b, -0.3, 0, -0.06);
    set(lA.a, -0.04, 0, -0.11);
    set(lA.b, -0.36, 0, 0.1);
    return;
  }
  if (mode === "walk") return walkHuman(J, p);
  if (mode === "leap") {
    set(hips, 0.2);
    set(waist, 0.08);
    set(chest, 0.05, 0.15);
    set(head, -0.25);
    set(lL.a, -1.5, 0, -0.05);
    set(lL.b, 1.5);
    set(rL.a, 0.5, 0, 0.05);
    set(rL.b, 0.75);
    set(rL.c, 0.5);
    set(lA.a, 0.9, 0, -0.3);
    set(lA.b, -0.8);
    set(rA.a, -2.5, 0, 0.1);
    set(rA.b, -0.35);
    return;
  }
  if (mode === "seat") {
    set(waist, 0.06);
    set(head, 0.1);
    set(lL.a, -1.45, 0, -0.1);
    set(rL.a, -1.45, 0, 0.1);
    set(lL.b, 1.25);
    set(rL.b, 1.25);
    set(lA.a, -0.55, 0, 0.22);
    set(rA.a, -0.55, 0, -0.22);
    set(lA.b, -0.75);
    set(rA.b, -0.75);
    return;
  }
  if (mode === "hang") {
    set(lL.a, -0.5, 0, -0.1);
    set(rL.a, 0.08, 0, 0.1);
    set(lL.b, 0.8);
    set(rL.b, 0.35);
    set(lL.c, 0.4);
    set(rL.c, 0.5);
    set(lA.clavicle, 0, 0, -0.35);
    set(rA.clavicle, 0, 0, 0.35);
    set(lA.a, -2.75, 0, 0.42);
    set(rA.a, -2.75, 0, -0.42);
    set(lA.b, -0.45);
    set(rA.b, -0.45);
    set(head, 0.15);
    return;
  }
  // Running: hips and shoulders turn against each other.
  set(hips, 0.14, s * 0.16, 0);
  set(waist, 0.06, -s * 0.16);
  set(chest, 0.05, -s * 0.2);
  set(neck, -0.1, s * 0.1);
  set(head, -0.08, s * 0.08);
  set(lL.a, -s * 0.95 - 0.28, 0, -0.03);
  set(rL.a, s * 0.95 - 0.28, 0, 0.03);
  set(lL.b, 0.35 + 1.2 * max(0, -c));
  set(rL.b, 0.35 + 1.2 * max(0, c));
  set(lL.c, 0.1 + 0.5 * max(0, -s));
  set(rL.c, 0.1 + 0.5 * max(0, s));
  set(lA.a, s * 0.95, 0, -0.14);
  set(rA.a, -s * 0.95, 0, 0.14);
  set(lA.b, -1.4 - 0.25 * s);
  set(rA.b, -1.4 + 0.25 * s);
}

/** Breathing, and a glance about, on top of standing at ease. */
export function idleHuman(J, t) {
  poseHuman(J, null);
  const breath = sin(t * 1.5);
  J.chest.rotation.x += breath * 0.014;
  J.lA.clavicle.rotation.z = -breath * 0.018;
  J.rA.clavicle.rotation.z = breath * 0.018;
  J.lA.a.rotation.z += breath * 0.008;
  J.rA.a.rotation.z -= breath * 0.008;
  const look = sin(t * 0.31) * 0.6 + sin(t * 0.83) * 0.4;
  J.head.rotation.y += look * 0.22;
  J.neck.rotation.y += look * 0.08;
  J.head.rotation.x += sin(t * 0.47) * 0.03;
  J.hips.rotation.z += sin(t * 0.5) * 0.006;
  J.lA.b.rotation.x += sin(t * 0.7) * 0.03;
  J.rA.b.rotation.x += sin(t * 0.6 + 1) * 0.03;
}
