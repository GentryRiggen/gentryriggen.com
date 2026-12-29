import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  PlaneGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { Painter } from "../../bath/paint";
import { BathCat } from "../../bath/bathCat";
import {
  ball,
  Bin,
  ease,
  hump,
  Pool,
  pseudo,
  put,
  TIP,
  tiles,
  wall,
  wobble,
  type Place,
  type Show,
  type Tools,
} from "./kit";

const DUCKS = 26;
const FLOOR = -78;
const CAT = 4.6;
/** How full it is. */
const WATER = 17;
const OPEN = -1.72;

/** Out of a toilet: the best place there is. */
export function createLoo({ duckG, duckM }: Tools): Place {
  const bin = new Bin();
  const group = new Group();
  const china = bin.plain(0xf7f9f9, 0.12);
  const steel = bin.plain(0xd5dde2, 0.18, 0.95);

  const bowl = bin.mesh(
    new LatheGeometry(
      [
        [0, -34],
        [16, -33],
        [34, -18],
        [50, 0],
        [62, 24],
        [66, 42],
        [71, 47],
        [79, 47],
        [83, 41],
        [80, 10],
        [62, -24],
        [48, -50],
        [54, -84],
        [58, -84],
      ].map(([x, y]) => new Vector2(x, y)),
      64
    ),
    china
  );
  (bowl.material as typeof china).side = 2;
  bowl.scale.z = 1.18;
  const pool = new Pool(bin, 60, 56, 0x7fd8e8, 0x1d7f9c, 0xf4fbff, 0.8);
  pool.mesh.scale.z = 1.18;
  pool.mesh.position.y = WATER;
  const seat = bin.mesh(new TorusGeometry(75, 11, 14, 64), china);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1, 1.18, 0.42);
  seat.position.y = 52;
  group.add(bowl, pool.mesh, seat);

  // The lid, hinged at the back.
  const lid = new Group();
  lid.position.set(0, 58, -90);
  const top = bin.mesh(
    new Painter()
      .add(ball(48, 20), 0xf4f7f8, [0, 0, 92], [84, 5, 98])
      .add(
        new CylinderGeometry(5, 5, 60, 18),
        0xd5dde2,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      )
      .geometry(),
    bin.paint(0.14)
  );
  lid.add(top);
  group.add(lid);

  // The cistern and its handle, and the wall behind.
  const box = bin.mesh(
    new Painter()
      .add(new BoxGeometry(236, 116, 44), 0xf4f7f8, [0, 118, -136])
      .add(new BoxGeometry(248, 12, 54), 0xffffff, [0, 181, -136])
      .geometry(),
    bin.paint(0.14)
  );
  const handle = new Group();
  handle.position.set(104, 142, -111);
  const lever = bin.mesh(
    new Painter()
      .add(ball(), 0xffffff, [0, 0, 0], [8, 8, 6])
      .add(
        new CylinderGeometry(3, 4, 40, 16),
        0xffffff,
        [-20, 0, 5],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      )
      .add(ball(), 0xffffff, [-42, 0, 5], [7, 6, 6])
      .geometry(),
    steel
  );
  handle.add(lever);
  group.add(box, handle);
  const tile = tiles(
    bin,
    "#cfe6ea",
    "#3f9db4",
    (x, y) => y === 1 && x % 2 === 0,
    [7, 4]
  );
  const check = tiles(
    bin,
    "#f1ece0",
    "#22343c",
    (x, y) => (x + y) % 2 === 0,
    [6, 5]
  );
  group.add(
    wall(bin, tile, 980, 560, [0, 200, -162]),
    wall(bin, check, 980, 760, [0, FLOOR, 160], [-Math.PI / 2, 0, 0])
  );

  // The cat, up on a stool.
  const cat = new BathCat();
  cat.root.scale.setScalar(CAT);
  cat.root.position.set(-128, 4, -34);
  cat.root.rotation.y = 0.72;
  const stool = bin.mesh(
    new Painter()
      .add(new CylinderGeometry(36, 36, 8, 36), 0xe2a13c)
      .add(new CylinderGeometry(5, 7, 80, 12), 0x9a6426, [-20, -42, 16])
      .add(new CylinderGeometry(5, 7, 80, 12), 0x9a6426, [20, -42, 16])
      .add(new CylinderGeometry(5, 7, 80, 12), 0x9a6426, [0, -42, -20])
      .geometry(),
    bin.paint(0.6)
  );
  stool.position.set(-128, 0, -34);
  const puss = new Group();
  puss.add(cat.root, stool);
  group.add(puss);

  // The roll, on its stand.
  const roll = new Group();
  roll.position.set(142, 62, -52);
  const reel = bin.mesh(
    new Painter()
      .add(
        new CylinderGeometry(24, 24, 40, 40),
        0xfdfdfb,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      )
      .add(
        new CylinderGeometry(9, 9, 41, 24),
        0xb98d5e,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      )
      .add(new BoxGeometry(40.4, 1.2, 5), 0xdfe4e6, [0, 23.7, 0])
      .geometry(),
    bin.paint(0.9)
  );
  const stand = bin.mesh(
    new Painter()
      .add(
        new CylinderGeometry(3, 3, 62, 12),
        0xffffff,
        [2, 0, 0],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      )
      .add(new CylinderGeometry(3, 3, 144, 12), 0xffffff, [32, -72, 0])
      .add(new CylinderGeometry(24, 26, 5, 30), 0xffffff, [32, -141, 0])
      .geometry(),
    steel
  );
  const sheetG = new PlaneGeometry(38, 1, 1, 60);
  const sheet = new Mesh(bin.keep(sheetG), bin.plain(0xffffff, 0.9));
  (sheet.material as typeof china).side = 2;
  sheet.castShadow = true;
  sheet.frustumCulled = false;
  roll.add(reel, stand, sheet);
  group.add(roll);

  // The plunger.
  const plunger = new Group();
  plunger.add(
    bin.mesh(
      new Painter()
        .add(new CylinderGeometry(3.6, 3.6, 96, 16), 0xd9a25a, [0, 66, 0])
        .add(ball(), 0xd9a25a, [0, 114, 0], [5, 5, 5])
        .add(
          new LatheGeometry(
            [
              [24, 0],
              [26, 3],
              [23, 14],
              [11, 21],
              [6, 27],
              [0, 28],
            ].map(([x, y]) => new Vector2(x, y)),
            36
          ),
          0xcf3b2a
        )
        .geometry(),
      bin.paint(0.45)
    )
  );
  group.add(plunger);

  const ducks = bin.many(duckG, duckM, DUCKS);
  ducks.count = 0;
  group.add(ducks);

  const gaze = new Vector3();
  let batted = 99;
  const paper = (long: number, t: number) => {
    // Off the front of the roll, down to the floor, and along it in waves.
    const at = sheetG.attributes.position;
    const fall = 66 - FLOOR - 4;
    for (let i = 0; i <= 60; i += 1) {
      const d = (i / 60) * long;
      const over = Math.max(0, d - fall);
      const y = -Math.min(d, fall) + (over > 0 ? 3 * Math.sin(over * 0.16) : 0);
      const z =
        24.3 + over + 2.4 * Math.sin(d * 0.06 + t * 2) * Math.min(1, d / 40);
      at.setXYZ(i * 2, -19, y, z);
      at.setXYZ(i * 2 + 1, 19, y, z);
    }
    at.needsUpdate = true;
    sheetG.computeVertexNormals();
  };

  return {
    group,
    pokes: { cat: puss, roll, lid, plunger },
    sky: 0xdceef2,
    haze: 0.0003,
    sun: { from: [0.45, 0.8, 0.5], power: 2.7, color: 0xfff3df },
    light: { sky: 0xeaf6ff, ground: 0xb9a98c, power: 1.15 },
    ship: { size: 0.74, from: [0, -30, 0], at: [0, WATER, 2], yaw: 0.3 },
    eye: [0, 222, 206],
    look: [0, 30, -14],
    update(show: Show) {
      const { t, dt, all, flush } = show;
      pool.update(show);
      // It looks at the ship, and at anything that bangs.
      const dabbed = show.since("cat");
      if (dabbed < batted) cat.bat();
      batted = dabbed;
      if (show.since("lid") < 0.7 && show.since("lid") > 0.5) cat.startle();
      if (all >= 0 && all < 0.1) cat.startle();
      gaze.set(9, all >= 0 && all < 3 ? 14 : 0, 9).add(cat.root.position);
      cat.step(dt, gaze);
      puss.position.y =
        16 * hump(dabbed, 0.4) + 12 * hump(show.since("lid") - 0.5, 0.45);

      const s = show.since("lid");
      const shut =
        s < 0.5 ? (s / 0.5) ** 2 : s < 1.5 ? 1 : 1 - ease((s - 1.5) / 0.7);
      lid.rotation.x =
        OPEN * (1 - (s < 2.3 ? shut : 0)) -
        0.13 * hump(s - 0.5, 0.26) -
        0.05 * hump(s - 0.76, 0.2) +
        0.02 * wobble(s - 2.1);

      const un = show.since("roll");
      const long = 34 + 190 * ease(un / 1.3) * (un < 6 ? 1 : 0);
      reel.rotation.x = un < 1.3 ? 34 * ease(un / 1.3) : 34;
      paper(long, t);

      // Over it hops, and does what a plunger does.
      const p = show.since("plunger");
      const over = ease(p / 0.45) * (1 - ease((p - 1.9) / 0.5));
      const suck =
        p > 0.45 && p < 1.9 ? Math.abs(Math.sin((p - 0.45) * 6.5)) : 0;
      plunger.position.set(
        128 - 94 * over,
        FLOOR +
          (78 + WATER) * over +
          70 * (hump(p, 0.45) + hump(p - 1.9, 0.5)) +
          30 * suck,
        44 - 22 * over
      );
      plunger.rotation.z = -0.16 * (1 - over) + 0.05 * wobble(p - 2.4, 14);
      plunger.scale.set(1, 1 - 0.12 * (1 - suck) * over, 1);
      if (p > 0.45 && p < 1.9 && suck < 0.16)
        show.splash(34, WATER + 2, 22, 5, 0.9);

      handle.rotation.z = 0.75 * hump(flush * 2.6, 1);

      ducks.count = all >= 0 ? DUCKS : 0;
      for (let i = 0; i < ducks.count; i += 1) {
        const u = all - i * 0.07;
        if (u < 0) {
          put(ducks, i, 0, -60, 0, 0.001);
          continue;
        }
        const a = pseudo(i) * Math.PI * 2;
        const far = 18 + 210 * pseudo(i, 1) * pseudo(i, 1);
        const flight = 2.3;
        const k = Math.min(1, u / flight);
        const isIn = far < 44;
        const land = isIn ? WATER + 1 + Math.sin(t * 2 + i) : FLOOR + 5;
        const y =
          k < 1
            ? 190 * 4 * k * (1 - k) * (0.6 + 0.5 * pseudo(i, 2)) + land * k
            : land +
              16 * hump(u - flight, 0.4) +
              6 * hump(u - flight - 0.4, 0.3);
        // Out of the front and sides, never through the cistern.
        const z = Math.sin(a) * far;
        put(
          ducks,
          i,
          Math.cos(a) * far * k,
          y,
          (z < -60 ? -z : z) * k,
          isIn ? 2.2 : 3.4,
          k < 1 ? u * 9 : i + (isIn ? t * 0.5 : 0),
          k < 1 ? TIP : undefined
        );
      }
      ducks.instanceMatrix.needsUpdate = true;
      if (all >= 0 && all < 1.8) show.splash(0, WATER + 3, 0, 5, 1.6);
    },
    dispose() {
      cat.root.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          (o.material as typeof china).dispose();
        }
      });
      bin.dispose();
    },
  };
}
