import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  LatheGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { Painter } from "../../bath/paint";
import { duckGeometry } from "../../scene/toys/toyGeometry";
import {
  ball,
  Bin,
  ease,
  fallMaterial,
  hump,
  Pool,
  pseudo,
  put,
  tiles,
  wall,
  wobble,
  type Place,
  type Show,
  type Tools,
} from "./kit";

const SKIN = 0x7db648;
const SHADE = 0x5f9636;
const SOLE = 0xa6d072;
const NAIL = 0xf0e3b0;
/** He lies facing us, his feet at our end and the ship between them. */
const GIANT_X = -20;
const FOAM = 240;
const BUBBLES = 40;

/** A foot out of the water, its sole to us and its toes left off. */
function foot(): Painter {
  return (
    new Painter()
      .add(
        new CylinderGeometry(9, 13, 60, 24),
        SKIN,
        [0, -14, -16],
        [1, 1, 1],
        [-0.7, 0, 0]
      )
      .add(ball(30, 20), SKIN, [0, 20, 0], [17, 25, 9.5])
      .add(ball(24, 16), SKIN, [0, 34, 1], [19, 11, 8.5])
      // The pads: the heel, and under the toes.
      .add(ball(24, 16), SOLE, [0, 7, 4.5], [11, 9, 7])
      .add(ball(24, 16), SOLE, [-7, 32, 5], [9.5, 8, 6.5])
      .add(ball(24, 16), SOLE, [6, 31, 4.6], [10, 7, 6.2])
  );
}

/** A knee, bent up out of the water. */
function knee(): Painter {
  return new Painter()
    .add(ball(30, 20), SKIN, [0, 6, 0], [16, 19, 16])
    .add(
      new CylinderGeometry(13, 15, 70, 24),
      SKIN,
      [0, -16, 22],
      [1, 1, 1],
      [-0.95, 0, 0]
    )
    .add(
      new CylinderGeometry(15, 19, 70, 24),
      SKIN,
      [0, -16, -22],
      [1, 1, 1],
      [0.95, 0, 0]
    )
    .add(ball(20, 14), SOLE, [0, 13, 9], [8, 7, 6]);
}

function head(): Painter {
  const p = new Painter()
    .add(ball(44, 30), SKIN, [0, 0, 0], [36, 38, 34])
    .add(ball(30, 20), SKIN, [0, -20, 8], [33, 20, 28])
    .add(ball(24, 16), SHADE, [0, -3, 35], [9.5, 8, 9])
    .add(new CylinderGeometry(17, 22, 44, 28), SKIN, [0, -44, -4])
    .add(ball(36, 18), SKIN, [0, -58, -6], [64, 22, 24])
    // His tummy, an island.
    .add(ball(36, 20), SKIN, [0, -54, 36], [35, 23, 27])
    .add(ball(14, 10), SHADE, [0, -36, 50], [4, 3, 3.4])
    // A big grin with a gap in it.
    .add(ball(30, 14), 0x55202a, [0, -20, 29], [19, 7.5, 8]);
  for (const x of [-9, -3, 9])
    p.add(new BoxGeometry(5.2, 5, 3), 0xfff8e2, [x, -16, 36]);
  for (const s of [-1, 1]) {
    p.add(ball(26, 18), 0xffffff, [s * 13, 9, 27], [9.5, 11, 8])
      .add(ball(18, 12), 0x3b2410, [s * 11.5, 7, 33.5], [4.6, 5.6, 3])
      .add(ball(10, 8), 0xffffff, [s * 11.5 + 1.8, 9.6, 36], [1.4, 1.6, 0.8])
      .add(
        new CylinderGeometry(1.9, 1.9, 19, 10),
        0x2f4c1c,
        [s * 14, 21, 32],
        [1, 1, 1],
        [0.2, 0, Math.PI / 2 - s * 0.12]
      )
      .add(ball(20, 14), SKIN, [s * 38, 0, -2], [8, 13, 5], [0, s * -0.5, 0])
      .add(
        ball(16, 10),
        SHADE,
        [s * 39, 0, 0],
        [4.6, 8.5, 3.6],
        [0, s * -0.5, 0]
      );
  }
  // A shower cap, spotted.
  p.add(ball(44, 26), 0xf27fb0, [0, 30, -5], [40, 27, 37]).add(
    new TorusGeometry(35, 4.4, 12, 48),
    0xffa9cd,
    [0, 27, -3],
    [1.08, 1, 1.2],
    [Math.PI / 2 - 0.16, 0, 0]
  );
  for (let i = 0; i < 16; i += 1) {
    const a = i * 2.4;
    const up = 0.3 + 0.62 * ((i + 0.5) / 16);
    const r = Math.sqrt(1 - up * up);
    p.add(
      ball(12, 8),
      0xffffff,
      [Math.cos(a) * r * 39.4, 30 + up * 26.6, -5 + Math.sin(a) * r * 36.4],
      [4.2, 4.2, 4.2]
    );
  }
  return p;
}

/** Out of the tap of a giant's bath, with the giant still in it. */
export function createBath({ duckM }: Tools): Place {
  const bin = new Bin();
  const group = new Group();
  const tub = bin.mesh(
    new LatheGeometry(
      [
        [0, -46],
        [100, -44],
        [130, -26],
        [146, 12],
        [150, 38],
        [156, 45],
        [168, 45],
        [174, 38],
        [170, -40],
      ].map(([x, y]) => new Vector2(x, y)),
      72
    ),
    bin.plain(0xf8faf9, 0.12)
  );
  (tub.material as ReturnType<Bin["plain"]>).side = 2;
  tub.scale.x = 1.32;
  const pool = new Pool(bin, 143, 160, 0x8fe3e6, 0x2592a8, 0xf5fdff, 1.5);
  pool.mesh.scale.x = 1.32;
  const tile = tiles(
    bin,
    "#f6e6c9",
    "#ee8f5b",
    (x, y) => y === 2 || (x + y * 2) % 7 === 5,
    [6, 3.5]
  );
  group.add(
    tub,
    pool.mesh,
    wall(bin, tile, 1100, 600, [0, 220, -200]),
    wall(bin, tile, 800, 600, [-420, 220, 60], [0, Math.PI / 2, 0]),
    wall(bin, tile, 800, 600, [420, 220, 60], [0, -Math.PI / 2, 0]),
    wall(
      bin,
      bin.plain(0x7a8a90, 0.8),
      1100,
      800,
      [0, -60, 100],
      [-Math.PI / 2, 0, 0]
    )
  );

  // The taps, up on the end wall.
  const steel = bin.plain(0xe6ebef, 0.12, 0.95);
  const tap = new Group();
  tap.position.set(40, 94, -160);
  const spout = new CatmullRomCurve3(
    [
      [0, -10, -46],
      [0, 0, -10],
      [0, 5, 18],
      [0, -4, 40],
      [0, -20, 46],
    ].map(([x, y, z]) => new Vector3(x, y, z))
  );
  tap.add(
    bin.mesh(new TubeGeometry(spout, 40, 11, 24), steel),
    bin.mesh(
      new Painter()
        .add(
          new TorusGeometry(11, 2.4, 12, 30),
          0xffffff,
          [0, -21, 46],
          [1, 1, 1],
          [Math.PI / 2, 0, 0]
        )
        .add(
          new CylinderGeometry(9, 12, 20, 24),
          0xffffff,
          [-40, 0, -14],
          [1, 1, 1],
          [Math.PI / 2, 0, 0]
        )
        .add(
          new CylinderGeometry(9, 12, 20, 24),
          0xffffff,
          [40, 0, -14],
          [1, 1, 1],
          [Math.PI / 2, 0, 0]
        )
        .geometry(),
      steel
    )
  );
  const knobs = [0xe2392f, 0x2f74d8].map((c, i) => {
    const p = new Painter();
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2;
      p.add(
        new CylinderGeometry(3.6, 4.4, 17, 14),
        0xeef2f4,
        [Math.cos(a) * 9, Math.sin(a) * 9, 0],
        [1, 1, 1],
        [0, 0, a - Math.PI / 2]
      );
    }
    p.add(ball(), c, [0, 0, 2], [8, 8, 5]);
    const knob = bin.mesh(p.geometry(), bin.paint(0.2, 0.3));
    knob.position.set(i ? 40 : -40, 0, 0);
    tap.add(knob);
    return knob;
  });
  const fallM = fallMaterial(bin, 9);
  const fall = bin.mesh(
    new CylinderGeometry(8.5, 7, 74, 26, 1, true).translate(0, -37, 0),
    fallM,
    true
  );
  fall.position.set(0, -21, 46);
  tap.add(fall);
  group.add(tap);

  const skin = bin.paint(0.55);
  const feet = new Group();
  feet.position.set(GIANT_X, -5, 34);
  const footG = bin.keep(foot().geometry());
  const pair = [-1, 1].map((s) => {
    const f = new Group();
    f.position.x = s * 67;
    f.rotation.set(-0.16, s * -0.24, s * -0.12);
    const m = bin.mesh(footG, skin);
    m.scale.x = s;
    f.add(m);
    feet.add(f);
    return f;
  });
  const toeG = bin.keep(
    new Painter()
      .add(ball(20, 14), SKIN, [0, 3, 0], [4.8, 7.4, 5])
      .add(ball(16, 12), SOLE, [0, 4, 2.4], [3.6, 5, 3.4])
      // The nails are round the back, where he can see them.
      .add(ball(14, 10), NAIL, [0, 6.4, -3.6], [3, 3.2, 1.7], [0.3, 0, 0])
      .geometry()
  );
  const toes = pair.map((f) => {
    const m = bin.many(toeG, skin, 5);
    f.add(m);
    return m;
  });
  group.add(feet);
  const kneeG = bin.keep(knee().geometry());
  const knees = [-1, 1].map((s) => {
    const m = bin.mesh(kneeG, skin);
    m.position.set(GIANT_X + s * 56, 0, -34);
    m.rotation.y = s * 0.1;
    group.add(m);
    return m;
  });

  const duck = new Group();
  const big = bin.mesh(duckGeometry("giant"), duckM);
  duck.add(big);
  duck.position.set(118, 0, -44);
  group.add(duck);

  const soap = new Group();
  soap.add(
    bin.mesh(
      new Painter()
        .add(ball(30, 18), 0x59c9a5, [0, 3, 0], [20, 7.5, 12.5])
        .add(ball(24, 12), 0x8ce4c7, [0, 8, 0], [13, 3.4, 7.4])
        .geometry(),
      bin.paint(0.2)
    )
  );
  group.add(soap);

  const giant = new Group();
  giant.add(bin.mesh(head().geometry(), skin));
  group.add(giant);

  const foamM = bin.plain(0xffffff, 0.35);
  const foam = bin.many(bin.keep(ball(14, 10)), foamM, FOAM);
  const puffs = Array.from({ length: FOAM }, (_, i) => {
    const isEdge = i < 170;
    const a = isEdge
      ? Math.PI * (0.94 + 1.12 * pseudo(i))
      : pseudo(i) * Math.PI * 2;
    const r = isEdge ? 118 + 24 * pseudo(i, 1) : 0;
    // Two rafts of it, adrift.
    const raft = i % 2 ? [104, 6] : [-118, -26];
    const off = 26 * Math.sqrt(pseudo(i, 2));
    return {
      x: isEdge ? Math.cos(a) * r * 1.32 : raft[0] + Math.cos(a) * off * 1.3,
      z: isEdge ? Math.sin(a) * r : raft[1] + Math.sin(a) * off * 0.8,
      y: isEdge ? 9 * pseudo(i, 3) : 3 * pseudo(i, 3),
      size: isEdge ? 7 + 10 * pseudo(i, 4) : 4 + 6 * pseudo(i, 4),
    };
  });
  group.add(foam);
  const bubbleM = bin.plain(0xdff6ff, 0.04);
  bubbleM.transparent = true;
  bubbleM.opacity = 0.42;
  const bubbles = bin.many(bin.keep(ball(20, 14)), bubbleM, BUBBLES);
  bubbles.castShadow = false;
  group.add(bubbles);

  return {
    group,
    pokes: { toes: feet, duck, soap, tap },
    sky: 0xf3e6d0,
    haze: 0.0004,
    sun: { from: [-0.45, 0.8, 0.55], power: 2.9, color: 0xfff0d4 },
    light: { sky: 0xfff6e6, ground: 0x86b3b5, power: 1.1 },
    ship: { size: 0.78, from: [40, 72, -114], at: [GIANT_X, 0, 22], yaw: 0.2 },
    eye: [0, 96, 214],
    rise: 170,
    look: [0, 34, -34],
    update(show: Show) {
      const { t, all } = show;
      pool.update(show);
      fallM.uniforms.uTime.value = t;
      const run = show.since("tap");
      const gush =
        run < 3 ? ease(run / 0.3) * (1 - ease((run - 2.4) / 0.6)) : 0;
      // Still dribbling after we came out of it.
      const open = Math.max(gush, t < 2.4 ? 1 - ease((t - 1.6) / 0.8) : 0);
      fall.visible = open > 0.02;
      fall.scale.set(0.3 + open, 1, 0.3 + open);
      if (open > 0.2) show.splash(40, 2, -114, 3, 1.4 * open);
      knobs.forEach((k, i) => {
        k.rotation.z = (i ? -1 : 1) * 7 * ease(run / 0.8) * (run < 9 ? 1 : 0);
      });

      const tickle = show.since("toes");
      const wag = tickle < 2.2 ? 1 - tickle / 2.2 : 0;
      pair.forEach((f, k) => {
        f.position.y =
          2 * Math.sin(t * 0.9 + k) +
          14 * wag * Math.abs(Math.sin(t * 13 + k * 1.6));
        f.rotation.z = (k ? -0.12 : 0.12) + 0.34 * wag * Math.sin(t * 17 + k);
        knees[k].position.y =
          1.5 * Math.sin(t * 0.9 + k) +
          5 * wag * Math.abs(Math.sin(t * 13 + k * 1.6));
        const m = toes[k];
        for (let i = 0; i < 5; i += 1) {
          // The big one is on the inside.
          const j = k ? i : 4 - i;
          const curl =
            1.1 * Math.sin(t * 1.4 + i * 0.8 + k * 2) ** 8 +
            6 * wag * Math.sin(t * 26 + i * 1.9);
          put(
            m,
            i,
            -15 + i * 7.5,
            42 - 1.2 * Math.abs(i - 2) ** 1.6 + curl,
            2 + 0.35 * curl,
            j === 0 ? 1.4 : 1.04 - 0.09 * j
          );
        }
        m.instanceMatrix.needsUpdate = true;
      });
      if (wag > 0.2 && Math.random() < 0.5)
        show.splash(GIANT_X + (Math.random() < 0.5 ? -67 : 67), 3, 40, 3, 1.3);

      const q = show.since("duck");
      const press = hump(q, 0.34) - 0.5 * hump(q - 0.34, 0.24);
      big.scale.set(
        14 * (1 + 0.24 * press),
        14 * (1 - 0.38 * press),
        14 * (1 + 0.24 * press)
      );
      duck.position.y = 3 + 2 * Math.sin(t * 1.1) + 9 * wobble(q - 0.3, 7, 1.2);
      duck.rotation.set(
        0.05 * Math.sin(t * 0.8) + 0.2 * wobble(q - 0.3, 6, 1.1),
        2.5 + 0.12 * Math.sin(t * 0.3),
        0.06 * Math.sin(t * 1.3)
      );
      if (q > 0.3 && q < 0.45) show.splash(118, 4, -30, 14, 2.4);

      // Off it shoots, up the side and back down.
      const z = show.since("soap");
      const go = z < 2.6 ? z / 2.6 : 0;
      const a = 0.72 + go * Math.PI * 2;
      const wide = 1 + 0.12 * Math.sin(go * Math.PI);
      soap.position.set(
        Math.cos(a) * 118 * wide,
        1 +
          Math.sin(t * 1.6) +
          34 * hump(z - 0.7, 0.9) +
          12 * hump(z - 1.8, 0.5),
        Math.sin(a) * 82 * wide
      );
      soap.rotation.set(0, -a + go * 26, 0.05 * Math.sin(t * 1.9));
      if (go > 0 && soap.position.y < 6)
        show.splash(soap.position.x, 3, soap.position.z, 3, 1);

      // Up he comes.
      const up = all < 0 ? 0 : ease(all / 1.5);
      giant.position.set(GIANT_X, -84 + 130 * up + 2 * Math.sin(t * 1.3), -84);
      giant.rotation.set(
        0.12 + 0.05 * Math.sin(t * 2.1),
        -0.12 + 0.18 * Math.sin(t * 0.9),
        0.1 * Math.sin(t * 1.6)
      );
      giant.visible = all >= 0;
      if (all >= 0 && all < 1.6)
        show.splash(GIANT_X + 40 * Math.sin(t * 31), 4, -70, 6, 2.6);

      puffs.forEach((f, i) => {
        // Pushed aside where he comes up.
        const near = Math.hypot(f.x - GIANT_X, f.z + 84) < 58 ? up : 0;
        put(
          foam,
          i,
          f.x + near * (f.x > GIANT_X ? 26 : -26),
          f.y + 1.2 * Math.sin(t * 1.1 + i),
          f.z + near * 14,
          f.size
        );
      });
      foam.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < BUBBLES; i += 1) {
        const speed = 12 + 9 * pseudo(i, 1);
        const h = (t * speed * (all >= 0 ? 1.7 : 1) + pseudo(i, 2) * 170) % 170;
        const isOn = all >= 0 || i % 4 === 0;
        put(
          bubbles,
          i,
          (pseudo(i) - 0.5) * 320 + 9 * Math.sin(t * 0.8 + i),
          h,
          -110 + 170 * pseudo(i, 3),
          isOn ? (2 + 6 * pseudo(i, 4)) * Math.min(1, h / 12) : 0.001
        );
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
    dispose: () => bin.dispose(),
  };
}
