import {
  BoxGeometry,
  BufferAttribute,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  PlaneGeometry,
  TorusGeometry,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import { Painter } from "../../bath/paint";
import { thrownGeometry } from "../throwables";
import {
  ball,
  Bin,
  fallMaterial,
  finer,
  hump,
  Pool,
  pseudo,
  put,
  TIP,
  wobble,
  type Place,
  type Show,
  type Tools,
} from "./kit";

const LAKE = 84;
/** The hills of it: where, how high and how wide. */
const HILLS: readonly (readonly [number, number, number, number])[] = [
  [-190, -120, 84, 105],
  [185, -130, 96, 110],
  [0, -270, 120, 150],
  [-300, -20, 90, 120],
  [310, -10, 90, 120],
  [-150, -300, 130, 130],
  [170, -310, 130, 130],
];
function floorAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < LAKE) return 4 - 26 * (1 - (r / LAKE) ** 5);
  let y = 4 + 2.4 * Math.sin(x * 0.06) * Math.cos(z * 0.07);
  for (const [px, pz, h, w] of HILLS)
    y += h * Math.exp(-(((x - px) ** 2 + (z - pz) ** 2) / (w * w * 0.42)));
  return y;
}

function sock(a: number, b: number): BufferGeometry {
  const p = new Painter();
  for (let i = 0; i < 6; i += 1)
    p.add(new CylinderGeometry(2.1, 2.1, 1.75, 16), i % 2 ? b : a, [
      0,
      3.6 + i * 1.7,
      0,
    ]);
  return p
    .add(
      new TorusGeometry(2.1, 0.5, 8, 18),
      b,
      [0, 13, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    )
    .add(ball(18, 12), a, [0, 2.2, 0.2], [2.25, 2.3, 2.3])
    .add(
      new CapsuleGeometry(2, 3.4, 6, 14),
      a,
      [0, 1.8, 2.6],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    )
    .add(ball(14, 10), b, [0, 1.8, 5], [2.05, 2.05, 1.7])
    .add(ball(12, 8), 0xffffff, [-1, 8.6, 1.9], [0.95, 1.1, 0.7])
    .add(ball(12, 8), 0xffffff, [1, 8.6, 1.9], [0.95, 1.1, 0.7])
    .add(ball(8, 6), 0x101014, [-0.9, 8.5, 2.5], [0.45, 0.5, 0.3])
    .add(ball(8, 6), 0x101014, [0.9, 8.5, 2.5], [0.45, 0.5, 0.3])
    .geometry();
}

function brick(): BufferGeometry {
  const p = new Painter().add(new BoxGeometry(8, 4, 4), 0xffffff);
  for (const x of [-3, -1, 1, 3])
    for (const z of [-1, 1])
      p.add(new CylinderGeometry(0.62, 0.62, 0.7, 12), 0xffffff, [x, 2.3, z]);
  return p.geometry();
}

function brush(): BufferGeometry {
  return new Painter()
    .add(
      new CapsuleGeometry(0.7, 15, 4, 10),
      0xffffff,
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    )
    .add(new BoxGeometry(4.6, 2.2, 1.3), 0xf6fbff, [6.6, 1.5, 0])
    .geometry();
}

const RED = 0xe0463a;
const CREAM = 0xf7ecd4;

/** Where it all ends up: everything that ever went down a drain. */
export function createLost({ duckG, duckM }: Tools): Place {
  const bin = new Bin();
  const group = new Group();
  const land = new PlaneGeometry(1000, 900, 110, 100).rotateX(-Math.PI / 2);
  const at = land.attributes.position;
  const shade = new Float32Array(at.count * 3);
  const c = new Color();
  for (let i = 0; i < at.count; i += 1) {
    const x = finer(at.getX(i), 500);
    const z = finer(at.getZ(i), 450);
    at.setXYZ(i, x, floorAt(x, z), z);
    const u = pseudo(Math.round(x / 9), Math.round(z / 9));
    c.setHSL(0.74 + 0.06 * u, 0.24, 0.16 + 0.07 * u);
    c.toArray(shade, i * 3);
  }
  land.setAttribute("color", new BufferAttribute(shade, 3));
  land.computeVertexNormals();
  group.add(bin.mesh(land, bin.paint(0.9)));
  const pool = new Pool(
    bin,
    LAKE + 6,
    LAKE - 2,
    0x5df0b4,
    0x0a5a52,
    0x3a2b66,
    0.9
  );
  group.add(pool.mesh);

  const cloth = bin.paint(0.85);
  const shiny = bin.paint(0.32);
  // The hills are all of it: every kind strewn over them.
  const heap = (
    g: BufferGeometry,
    m: Parameters<Bin["many"]>[1],
    n: number,
    size: number,
    k: number,
    tint?: readonly number[]
  ): InstancedMesh => {
    const mesh = bin.many(g, m, n);
    mesh.castShadow = false;
    const big = size * 1.4;
    for (let i = 0; i < n; i += 1) {
      const [hx, hz, , w] = HILLS[Math.floor(pseudo(i, k) * HILLS.length)];
      const a = pseudo(i, k + 1) * Math.PI * 2;
      const r = w * 0.95 * Math.sqrt(pseudo(i, k + 2));
      let x = hx + Math.cos(a) * r;
      let z = hz + Math.sin(a) * r;
      const d = Math.hypot(x, z);
      if (d < LAKE + 22) {
        x *= (LAKE + 22) / Math.max(1, d);
        z *= (LAKE + 22) / Math.max(1, d);
      }
      put(
        mesh,
        i,
        x,
        floorAt(x, z) + size * 1.2,
        z,
        big * (0.75 + 0.6 * pseudo(i, k + 3)),
        pseudo(i, k + 4) * 6.3,
        i % 2 ? TIP : undefined
      );
      if (tint) mesh.setColorAt(i, c.setHex(tint[i % tint.length]));
    }
    group.add(mesh);
    return mesh;
  };
  const sockA = bin.keep(sock(RED, CREAM));
  const sockB = bin.keep(sock(0x2fa7c9, 0xffd34d));
  const sockC = bin.keep(sock(0x7bc043, 0x5b2d8c));
  const brickG = bin.keep(brick());
  const COLORS = [0xe23b2e, 0x1f6fd1, 0xffc61a, 0x2faa4a, 0xf3f4f5, 0xff7a1f];
  heap(sockA, cloth, 46, 1.9, 1);
  heap(sockB, cloth, 46, 1.9, 6);
  heap(sockC, cloth, 40, 1.9, 11);
  heap(duckG, duckM, 80, 2.2, 16);
  heap(brickG, shiny, 190, 1.8, 21, COLORS);
  heap(bin.keep(brush()), shiny, 60, 1.9, 26, [0x26c0b7, 0xf2589a, 0xff8f2b]);
  heap(bin.keep(thrownGeometry.toilet()), shiny, 9, 2.4, 31);
  heap(bin.keep(thrownGeometry.pizza()), shiny, 12, 1.6, 36);
  heap(bin.keep(thrownGeometry.ball()), shiny, 14, 2, 41);
  heap(bin.keep(thrownGeometry.sofa()), shiny, 6, 2.4, 46);

  // Pipes from every bath in the world.
  const rust = bin.plain(0x8f5a34, 0.55, 0.4);
  const copper = bin.plain(0x3d8a78, 0.5, 0.4);
  const falls = [
    [-150, 132, -205, 22],
    [128, 168, -250, 27],
    [-262, 118, -96, 18],
    [262, 124, -110, 20],
  ].map(([x, y, z, r], i) => {
    const pipe = new Group();
    pipe.position.set(x, y, z);
    pipe.rotation.y = Math.atan2(-x, -z);
    const m = i % 2 ? copper : rust;
    const tube = bin.mesh(
      new CylinderGeometry(r, r, 260, 30, 1, true).translate(0, -130, 0),
      m
    );
    tube.rotation.x = Math.PI / 2;
    (m as typeof rust).side = 2;
    const lip = bin.mesh(new TorusGeometry(r, r * 0.17, 12, 34), m);
    pipe.add(tube, lip);
    const fallM = fallMaterial(bin, 12);
    const drop = bin.mesh(
      new CylinderGeometry(r * 0.62, r * 0.5, y, 20, 1, true).translate(
        0,
        -y / 2 - r * 0.3,
        r * 0.55
      ),
      fallM,
      true
    );
    pipe.add(drop);
    group.add(pipe);
    return fallM;
  });

  // King Sock.
  const king = new Group();
  king.position.set(-18, 4, -104);
  const body = new Painter();
  for (let i = 0; i < 6; i += 1)
    body.add(
      new CylinderGeometry(20.5 - i * 0.3, 20.8 - i * 0.3, 9.4, 40),
      i % 2 ? CREAM : RED,
      [0, 3 + i * 9.2, 0]
    );
  body.add(
    new TorusGeometry(21, 4.4, 12, 40),
    CREAM,
    [0, 0, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  king.add(bin.mesh(body.geometry(), cloth));
  const face = new Group();
  face.position.set(0, 62, 4);
  face.scale.setScalar(1.15);
  const upper = new Painter()
    .add(ball(40, 26), RED, [0, 5, 8], [24, 17, 31])
    .add(ball(34, 18), CREAM, [0, 5, 28], [18.5, 12.5, 14])
    .add(ball(34, 12), 0x5c1626, [0, -2, 13], [20, 9, 23]);
  for (const s of [-1, 1])
    upper
      .add(ball(28, 20), 0xffffff, [s * 10.5, 22, 17], [9, 9.6, 8.4])
      .add(ball(18, 12), 0x0e0e12, [s * 9, 21.5, 24], [4.4, 5, 3]);
  // His crown, off a gold bath.
  upper.add(
    new CylinderGeometry(15, 14, 9, 36, 1, true),
    0xf5b92a,
    [0, 25, -5]
  );
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    upper
      .add(new ConeGeometry(4.6, 12, 4), 0xf5b92a, [
        Math.cos(a) * 14.4,
        34,
        -5 + Math.sin(a) * 14.4,
      ])
      .add(
        ball(10, 8),
        i % 2 ? 0xe0463a : 0x39c0d8,
        [Math.cos(a) * 14.6, 41, -5 + Math.sin(a) * 14.6],
        [2.2, 2.2, 2.2]
      );
  }
  const clothTwo = bin.paint(0.7);
  clothTwo.side = 2;
  const skull = bin.mesh(upper.geometry(), clothTwo);
  const jaw = new Group();
  jaw.position.set(0, -3, -8);
  jaw.add(
    bin.mesh(
      new Painter()
        .add(ball(36, 20), RED, [0, -5, 17], [21, 9.5, 27])
        .add(ball(30, 14), 0xf2798c, [0, 1.2, 22], [11, 4, 17])
        .geometry(),
      clothTwo
    )
  );
  face.add(skull, jaw);
  king.add(face);
  group.add(king);

  // The odd ones, in a row along the shore.
  const line = new Group();
  const row = [sockA, sockB, sockC].map((g) => {
    const m = bin.many(g, cloth, 3);
    line.add(m);
    return m;
  });
  group.add(line);

  const act = new Group();
  act.position.set(-112, 8, -14);
  act.rotation.y = 0.75;
  const piano = bin.mesh(thrownGeometry.piano(), shiny);
  piano.scale.setScalar(3.6);
  piano.rotation.y = 0.5;
  const dino = bin.mesh(thrownGeometry.dino(), shiny);
  dino.scale.setScalar(3);
  act.add(piano, dino);
  group.add(act);

  const pile = new Group();
  pile.position.set(112, 4, -6);
  const bits = bin.many(brickG, shiny, 34);
  const quacks = bin.many(duckG, duckM, 9);
  const loos = bin.many(bin.keep(thrownGeometry.toilet()), shiny, 4);
  pile.add(bits, quacks, loos);
  for (let i = 0; i < 34; i += 1)
    bits.setColorAt(i, c.setHex(COLORS[i % COLORS.length]));
  group.add(pile);

  return {
    group,
    pokes: { king, socks: line, dino: act, pile },
    sky: 0x1c1436,
    haze: 0.0011,
    sun: { from: [0.35, 0.85, 0.5], power: 3, color: 0xffe2b8 },
    light: { sky: 0x9d8cff, ground: 0x2f8f78, power: 1.25 },
    ship: { size: 0.66, from: [105, 160, -215], at: [6, 0, 14], yaw: 0.12 },
    eye: [0, 82, 206],
    look: [0, 34, -40],
    update(show: Show) {
      const { t, all } = show;
      const party = all >= 0 ? 1 : 0;
      const beat = Math.abs(Math.sin(t * 6.2));
      pool.update(show);
      for (const f of falls) f.uniforms.uTime.value = t;

      const k = show.since("king");
      const says = k < 2.6 ? 1 : 0;
      const wag = says ? Math.abs(Math.sin(k * 9)) : 0;
      king.rotation.set(
        0.16 * hump(k, 2.6) + 0.03 * Math.sin(t * 1.2),
        0.12 * Math.sin(t * 0.7) + 0.5 * party * Math.sin(t * 3.1),
        0.05 * Math.sin(t * 1.1) + 0.16 * party * Math.sin(t * 6.2)
      );
      king.scale.y = 1 + 0.09 * hump(k, 0.5) - 0.09 * party * beat;
      face.rotation.x = -0.32 * wag * says - 0.1 * party * beat;
      jaw.rotation.x =
        0.1 + 0.02 * Math.sin(t * 2) + 0.62 * Math.max(wag, party * beat);

      const h = show.since("socks");
      const hop = h < 3 ? 1 : 0;
      for (let i = 0; i < 9; i += 1) {
        const x = 34 + i * 9.5;
        const z = -92 + i * 6 + (i % 2) * 7;
        const on = Math.max(hop, party);
        const up = on
          ? 17 * Math.abs(Math.sin(t * (6.2 + 0) + i * 0.8))
          : 1.2 * Math.max(0, Math.sin(t * 2 + i * 1.7));
        put(
          row[i % 3],
          Math.floor(i / 3),
          x,
          floorAt(x, z) + up,
          z,
          2.3,
          -0.3 + 0.3 * Math.sin(t * 1.3 + i) + (on ? t * 3.1 + i : 0),
          undefined,
          1 + (on ? 0.16 * Math.cos(t * 12.4 + i * 1.6) : 0)
        );
      }
      for (const m of row) m.instanceMatrix.needsUpdate = true;

      const d = show.since("dino");
      const plays = d < 3.2 || party ? 1 : 0;
      piano.position.set(0, 9 + 5 * plays * Math.abs(Math.sin(t * 9)), 0);
      piano.rotation.z = 0.07 * plays * Math.sin(t * 11);
      dino.position.set(
        14,
        2 + 7 * plays * Math.abs(Math.sin(t * 9 + 0.7)),
        31
      );
      dino.rotation.set(
        0.18 * plays * Math.sin(t * 18),
        Math.PI + 0.5 + 0.1 * Math.sin(t) + 0.6 * plays * Math.sin(t * 4.5),
        0
      );

      const b = show.since("pile");
      const throwUp = (
        mesh: InstancedMesh,
        n: number,
        size: number,
        seed: number,
        spread: number
      ) => {
        for (let i = 0; i < n; i += 1) {
          const a = pseudo(i, seed) * Math.PI * 2;
          const r = spread * Math.sqrt(pseudo(i, seed + 1));
          const long = 1.7 + 0.9 * pseudo(i, seed + 2);
          const u = b < long ? b / long : 1;
          const high = 4 * u * (1 - u);
          put(
            mesh,
            i,
            Math.cos(a) * r * (1 + 2.6 * high * pseudo(i, seed + 3)),
            4 +
              (spread - r) * 1.1 +
              high * (60 + 90 * pseudo(i, seed + 4)) +
              party * 6 * Math.abs(Math.sin(t * 6.2 + i)),
            Math.sin(a) * r * (1 + 1.6 * high * pseudo(i, seed + 5)),
            size,
            i * 2.1 + u * 14,
            TIP
          );
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      throwUp(bits, 34, 2.1, 60, 32);
      throwUp(quacks, 9, 2.8, 70, 26);
      throwUp(loos, 4, 2.6, 80, 22);
      pile.scale.setScalar(1 + 0.12 * wobble(b, 20));
    },
    dispose: () => bin.dispose(),
  };
}
