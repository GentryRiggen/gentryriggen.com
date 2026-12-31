import { Vector3 } from "three";
import { drum, lathe, Sculpt, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  CarSculpt,
  CHROME,
  chip,
  cut,
  loft,
  MAIN,
  rbox,
  STEEL,
  TRIM,
  type Rib,
} from "../road/kit";
import { BLACK, COAL, LIGHT } from "./coach";
import { blade, tube } from "./fittings";

/** A needle with a bomb tied to the back: all nose, two bicycle wheels at one
 *  end, two steamrollers at the other, and the engine out in the open. */

const [F, R] = [5.3, -4.15];
const SEAT: At = [-0.3, 1.24, 0];
/** The middle of the engine. */
const E = -2.3;

function build(): CarModel {
  const s = new CarSculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const brake = new Sculpt();
  needle(s);
  s.within([0.45, 0, 0], [0, 0, 0], () => cockpit(s));
  engine(s);
  frontEnd(s, head);
  backEnd(s, tail, brake);
  return {
    body: s.car(),
    glow: tail.bare(),
    lamps: head.bare(),
    brakes: brake.bare(),
  };
}

function needle(s: CarSculpt): void {
  const rib = (
    x: number,
    y0: number,
    y1: number,
    w: number,
    q = 0.55
  ): Rib => ({ x, y0, y1, w, q, top: 0.8 });
  // Its skin: a wedge that gets thinner for ever.
  s.add(
    loft(
      [
        rib(6.45, 0.72, 0.86, 0.2, 0.9),
        rib(6.3, 0.62, 0.98, 0.34, 0.8),
        rib(5.6, 0.56, 1.18, 0.46),
        rib(4.2, 0.54, 1.42, 0.6),
        rib(2.7, 0.54, 1.71, 0.8),
        rib(1.5, 0.54, 1.98, 0.99),
        rib(1.17, 0.54, 2.06, 1.03),
      ],
      20,
      0.7
    ),
    MAIN
  );
  // A spear of second paint down each side, and one along the top.
  s.both((z) => {
    s.within([3.6, 1.1, z * 0.715], [0, z * 0.13, 0], () => {
      s.add(
        cut(
          [
            [-2.4, -0.2],
            [2.4, 0.02],
            [2.4, 0.08],
            [-2.4, 0.34],
          ],
          0.05,
          0
        ),
        TRIM
      );
    });
  });
  for (const x of [4.6, 2.9]) {
    const [y0, y1, w] = [0.53, x > 4 ? 1.375 : 1.69, x > 4 ? 0.57 : 0.785];
    s.add(
      loft(
        [rib(x - 0.025, y0, y1, w), rib(x + 0.025, y0, y1, w)],
        20,
        0.7,
        true
      ),
      BLACK
    );
  }
}

function cockpit(s: CarSculpt): void {
  // The tub she sits in: walls each side of her, the floor, a dark inside.
  s.both((z) => {
    s.add(
      cut(
        [
          [0.85, 0.56, 0.1],
          [0.85, 2.02, 0.1],
          [0.1, 2.1, 0.4],
          [-0.9, 1.9, 0.3],
          [-1.7, 2.35, 0.2],
          [-1.9, 2.3, 0.1],
          [-1.9, 0.56, 0.1],
        ],
        0.2,
        0.07
      ),
      MAIN,
      [0, 0, z * 0.96]
    );
    s.add(chip(2.5, 1.2, 0.04), COAL, [-0.55, 1.2, z * 0.84]);
  });
  s.add(chip(2.7, 0.14, 1.9), BLACK, [-0.52, 0.66, 0]);
  // A seat, a yoke to hold, and a low screen.
  s.add(rbox(0.3, 1.5, 1.4, 0.12), COAL, [-1.72, 1.75, 0], 1, [0, 0, 0.2]);
  s.add(chip(1.2, 0.3, 1.4), COAL, [-0.9, 0.95, 0]);
  s.bar([0.7, 1.75, 0], [0.28, 2.0, 0], 0.07, STEEL, 6);
  s.add(
    tube(
      [
        [0.18, 2.3, -0.42],
        [0.3, 2.0, -0.36],
        [0.3, 1.95, 0],
        [0.3, 2.0, 0.36],
        [0.18, 2.3, 0.42],
      ],
      0.07,
      12,
      6
    ),
    BLACK
  );
  s.add(
    lathe(
      [
        [0.98, 0],
        [0.86, 0.44],
        [0.82, 0.44],
      ],
      14,
      0.6
    ),
    0x9fb4c0,
    [0.05, 2.0, 0],
    [0.86, 1, 0.92]
  );
  // The cage: two hoops, braced back over the engine.
  for (const [x, y, w] of [
    [-1.55, 4.45, 0.88],
    [-0.35, 4.2, 0.82],
  ])
    s.add(
      tube(
        [
          [x + (x > -1 ? 0.5 : 0), 1.95, -1],
          [x, 3.2, -w - 0.1],
          [x, y - 0.18, -w * 0.72],
          [x, y, 0],
          [x, y - 0.18, w * 0.72],
          [x, 3.2, w + 0.1],
          [x + (x > -1 ? 0.5 : 0), 1.95, 1],
        ],
        0.085,
        18,
        6
      ),
      TRIM
    );
  s.both((z) => {
    s.bar([-1.55, 4.32, z * 0.6], [-0.35, 4.08, z * 0.55], 0.075, TRIM, 6);
    s.bar([-1.55, 4.2, z * 0.68], [-4.2, 1.7, z * 0.8], 0.075, TRIM, 6);
    s.bar([-1.55, 2.9, z * 0.98], [-0.32, 2.9, z * 0.92], 0.065, TRIM, 6);
    // Belts.
    s.add(
      chip(0.05, 1.1, 0.16),
      0xc23018,
      [-1.5, 2.0, z * 0.3],
      1,
      [0, 0, 0.2]
    );
  });
  s.add(rbox(0.26, 0.5, 0.8, 0.1), BLACK, [-1.5, 3.3, 0]);
}

function engine(s: CarSculpt): void {
  // Rails under it all, back to the axle.
  s.both((z) => {
    s.bar([1.2, 0.62, z * 0.86], [-5.2, 0.9, z * 0.7], 0.09, TRIM, 6);
    s.bar([-1.4, 1.7, z * 0.95], [-5.2, 1.5, z * 0.7], 0.08, TRIM, 6);
    s.bar([-5.2, 0.9, z * 0.7], [-5.2, 1.5, z * 0.7], 0.08, TRIM, 6);
  });
  s.add(rbox(1.75, 1.0, 1.1, 0.16), 0x4a5258, [E, 1.35, 0]);
  s.add(rbox(1.5, 0.4, 0.9, 0.14), 0x33393e, [E, 0.76, 0]);
  s.both((z) => {
    // Heads and their covers, leaning out in a V.
    s.within([E, 1.95, z * 0.55], [z * 0.62, 0, 0], () => {
      s.add(rbox(1.72, 0.44, 0.7, 0.08), 0x7d868d);
      s.add(rbox(1.66, 0.3, 0.52, 0.13), TRIM, [0, 0.34, 0]);
      for (let i = 0; i < 4; i += 1)
        s.add(drum(0.07, 0.07, 0.12, 6), CHROME, [-0.6 + i * 0.4, 0.52, 0]);
    });
    // Four headers a side, curling up and back like horns.
    for (let i = 0; i < 4; i += 1) {
      const x = E + 0.62 - i * 0.42;
      s.add(
        tube(
          [
            [x, 1.72, z * 0.72],
            [x - 0.02, 1.52, z * 1.02],
            [x - 0.16, 1.72, z * 1.3],
            [x - 0.42, 2.45, z * 1.42],
          ],
          0.125,
          9,
          7
        ),
        CHROME
      );
      s.stand(
        drum(0.09, 0.09, 0.03, 7),
        0x0b0c0d,
        [x - 0.425, 2.46, z * 1.42],
        upBack
      );
    }
  });
  // The blower on top, ribbed, its belt in front, and a hat over that.
  s.add(chip(1.5, 0.26, 0.86), 0x33393e, [E, 2.28, 0]);
  s.add(rbox(1.5, 0.66, 0.94, 0.2), CHROME, [E, 2.72, 0]);
  for (let i = 0; i < 5; i += 1)
    s.add(chip(0.09, 0.72, 1.0), STEEL, [E - 0.52 + i * 0.26, 2.72, 0]);
  s.add(
    cut(
      [
        [-0.75, 0],
        [0.7, 0],
        [0.95, 0.24, 0.1],
        [0.9, 0.86, 0.12],
        [0.3, 0.98, 0.3],
        [-0.75, 0.3, 0.2],
      ],
      0.98,
      0.1
    ),
    MAIN,
    [E, 3.1, 0]
  );
  for (const z of [-0.27, 0, 0.27])
    s.add(
      chip(0.06, 0.46, 0.22),
      0x0b0c0d,
      [E + 0.93, 3.66, z],
      1,
      [0, 0, 0.08]
    );
  const front = E + 0.98;
  for (const [y, r] of [
    [1.1, 0.3],
    [2.72, 0.26],
  ])
    s.add(drum(r, r, 0.2, 12), CHROME, [front, y, 0], 1, [0, 0, Math.PI / 2]);
  s.both((z) =>
    s.add(chip(0.16, 1.66, 0.05), BLACK, [front, 1.91, z * 0.29], 1, [
      z * -0.025,
      0,
      0,
    ])
  );
}
const upBack = new Vector3(-0.35, 0.93, 0.15).normalize();

function frontEnd(s: CarSculpt, head: Sculpt): void {
  // A thin axle, arms to it, and a wing under the needle's point.
  s.bar([F, 0.82, -1.62], [F, 0.82, 1.62], 0.07, CHROME, 6);
  s.both((z) => {
    s.bar([F - 0.9, 0.7, z * 0.4], [F, 0.82, z * 1.5], 0.055, CHROME, 5);
    s.bar([F - 0.9, 1.05, z * 0.4], [F, 0.9, z * 1.5], 0.045, CHROME, 5);
    s.add(
      cut(
        [
          [5.75, 0.4, 0.05],
          [6.55, 0.4, 0.05],
          [6.4, 0.95, 0.15],
          [5.75, 0.95, 0.1],
        ],
        0.07,
        0
      ),
      MAIN,
      [0, 0, z * 1.32]
    );
    s.add(rbox(0.34, 0.3, 0.34, 0.1), BLACK, [5.0, 1.32, z * 0.52]);
    head.add(chip(0.06, 0.2, 0.24), 0xfff6dc, [5.18, 1.32, z * 0.52]);
  });
  s.add(blade(0.8, 1.3, 0.1, 0, 0, 4), TRIM, [6.2, 0.6, 0], 1, [0, 0, -0.12]);
}

function backEnd(s: CarSculpt, tail: Sculpt, brake: Sculpt): void {
  s.bar([R, 1.86, -1.6], [R, 1.86, 1.6], 0.26, STEEL, 10);
  s.add(rbox(1.0, 1.0, 0.9, 0.24), 0x4a5258, [R - 0.05, 1.6, 0]);
  s.both((z) =>
    s.add(drum(0.5, 0.5, 0.3, 14), CHROME, [R, 1.86, z * 1.35], 1, [
      Math.PI / 2,
      0,
      0,
    ])
  );
  // The wing, higher than anybody could reach: two blades between two plates.
  const [x, y] = [-5.2, 5.55];
  s.add(blade(1.5, 2.3, 0.22, 0, 0, 4), TRIM, [x, y, 0], 1, [0, 0, -0.2]);
  s.add(
    blade(0.6, 2.3, 0.13, 0, 0, 4),
    TRIM,
    [x - 0.72, y + 0.42, 0],
    1,
    [0, 0, -0.65]
  );
  s.both((z) => {
    s.add(
      cut(
        [
          [-1.15, -0.55, 0.2],
          [0.85, -0.55, 0.3],
          [0.7, 0.35, 0.3],
          [-1.1, 0.95, 0.2],
        ],
        0.09,
        0
      ),
      MAIN,
      [x, y, z * 2.32]
    );
    s.bar([-5.15, 1.4, z * 0.7], [x - 0.1, y - 0.1, z * 0.85], 0.09, TRIM, 7);
    s.bar([-4.15, 1.9, z * 0.7], [x + 0.35, y - 0.1, z * 0.85], 0.075, TRIM, 7);
    // The bar that stops her going over backwards, on two little wheels.
    s.bar([-5.1, 0.9, z * 0.45], [-6.1, 0.72, z * 0.45], 0.06, TRIM, 6);
    s.add(drum(0.26, 0.26, 0.16, 12), BLACK, [-6.1, 0.62, z * 0.45], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    tail.add(chip(0.1, 0.2, 0.42), LIGHT.tail, [-5.36, 1.95, z * 0.4]);
    brake.add(chip(0.12, 0.22, 0.44), LIGHT.brake, [-5.37, 1.95, z * 0.4]);
  });
  s.add(chip(0.12, 0.3, 1.5), BLACK, [-5.29, 1.95, 0]);
  s.bar([-5.29, 1.95, 0], [-5.2, 1.5, 0], 0.08, BLACK, 5);
  // The parachute, packed.
  s.add(rbox(0.75, 0.62, 0.95, 0.2), 0xc23018, [-5.55, 1.2, 0]);
  s.add(chip(0.79, 0.12, 0.99), BLACK, [-5.55, 1.2, 0]);
}

export const DRAGSTER: CarSpec = {
  id: "dragster",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 1.75, r: 0.82, w: 0.36, isFront: true },
    { x: F, z: -1.75, r: 0.82, w: 0.36, isFront: true },
    { x: R, z: 2.4, r: 1.86, w: 1.75, isFront: false },
    { x: R, z: -2.4, r: 1.86, w: 1.75, isFront: false },
  ],
  seat: { at: SEAT, size: 0.78 },
  roof: [-0.5, 4.42, 0],
  back: [-5.2, 5.75, 0],
  nose: [6.45, 0.85, 0],
  lamps: [],
  pipes: [1, -1].flatMap((z) =>
    [0, 3].map((i): At => [E + 0.2 - i * 0.42, 2.5, z * 1.42])
  ),
};
