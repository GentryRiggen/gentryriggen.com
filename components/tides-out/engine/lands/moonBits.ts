import { RepeatWrapping, type CanvasTexture } from "three";
import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  crisp,
  dice,
  drum,
  eye,
  hoop,
  lathe,
  limb,
  CHROME,
  GOLD,
  type At,
  type Tint,
} from "../models/kit";
import { fun, slab as flat, soft } from "../toys/bits";
import { painted } from "./gear";

/** What only the Moon's levels have: a whole little moon, cheese, somebody
 *  asleep, and a till. */

/** The little moon's skin, all the way round: painted once, a crater at a
 *  time, each stretched as the map stretches it. */
export function moonSkin(k = 1): CanvasTexture {
  const [W, H] = [1536, 768];
  const map = painted(W * k, H * k, (c) => {
    c.scale(k, k);
    c.fillStyle = "#a9a9a8";
    c.fillRect(0, 0, W, H);
    const roll = dice(77);
    const spot = (
      lon: number,
      y: number,
      r: number,
      fill: string | ((at: CanvasRenderingContext2D) => CanvasGradient)
    ) => {
      const wide = 1 / Math.max(0.12, Math.sin((y / H) * Math.PI));
      for (const x of [lon, lon - W, lon + W]) {
        if (x + r * wide < 0 || x - r * wide > W) continue;
        c.save();
        c.translate(x, y);
        c.scale(wide, 1);
        c.fillStyle = typeof fill === "string" ? fill : fill(c);
        c.beginPath();
        c.arc(0, 0, r, 0, TURN);
        c.fill();
        c.restore();
      }
    };
    // As many near the top as its size deserves, and no more.
    const lat = () => (Math.acos(1 - 2 * roll()) / Math.PI) * H;
    for (let i = 0; i < 260; i += 1) {
      const isDark = roll() < 0.55;
      const r = 20 + 70 * roll();
      spot(roll() * W, lat(), r, (at) => {
        const g = at.createRadialGradient(0, 0, 0, 0, 0, r);
        const hue = isDark ? "88,90,102" : "226,223,212";
        g.addColorStop(0, `rgba(${hue},0.34)`);
        g.addColorStop(1, `rgba(${hue},0)`);
        return g;
      });
    }
    for (let i = 0; i < 420; i += 1) {
      const r = i < 26 ? 22 + 20 * roll() : 4 + 12 * roll() ** 2;
      spot(roll() * W, lat(), r * 1.25, (at) => {
        const g = at.createRadialGradient(0, 0, 0, 0, 0, r * 1.25);
        g.addColorStop(0, "rgba(96,97,106,0.95)");
        g.addColorStop(0.55, "rgba(112,113,120,0.95)");
        g.addColorStop(0.72, "rgba(74,75,86,0.95)");
        g.addColorStop(0.8, "rgba(232,229,220,0.95)");
        g.addColorStop(1, "rgba(200,198,190,0)");
        return g;
      });
    }
  });
  map.wrapS = RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

const CHEESE = 0xffc52e;
const PIT = 0xe09a14;
export const cheeseblock = fun((s) => {
  s.add(soft(7, 6.4, 7.6, 0.5), CHEESE, [0, 3.2, 0]);
  const hole = (at: At, r: number, turn: At) =>
    s.add(crisp(drum(r, r, 0.14, 14)), PIT, at, 1, turn);
  const side: At = [0, 0, Math.PI / 2];
  const end: At = [Math.PI / 2, 0, 0];
  for (const x of [-3.5, 3.5]) {
    hole([x, 4.2, 1.6], 1.1, side);
    hole([x, 1.9, -1.4], 1.4, side);
    hole([x, 4.9, -2.2], 0.6, side);
  }
  for (const z of [-3.8, 3.8]) {
    hole([1.2, 2.2, z], 1.2, end);
    hole([-1.7, 4.4, z], 0.8, end);
  }
  hole([1, 6.4, 1.2], 1.2, [0, 0, 0]);
  hole([-1.6, 6.4, -1.8], 0.9, [0, 0, 0]);
});
export const cheesewedge = fun((s) => {
  const g = flat(
    [
      [-4.4, 0],
      [4.4, 0],
      [4.4, 6.8],
      [-4.4, 2],
    ],
    6.6,
    0.3
  );
  s.add(g.rotateY(-Math.PI / 2), (c, x) => c.set(x > 4.2 ? 0xf28a1a : CHEESE));
  for (const z of [-3.35, 3.35])
    for (const [x, y, r] of [
      [2.2, 3.4, 1.2],
      [-0.8, 1.7, 0.9],
      [0.6, 3.6, 0.5],
    ])
      s.add(crisp(drum(r, r, 0.14, 12)), PIT, [x, y, z], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
});

const SKIN = 0x7cc644;
const DEEP = 0x4f9a35;
/** Somebody large and green, chin on the ground, fast asleep. */
export const sleeper = fun((s) => {
  const skin: Tint = (c, x, y, z) => {
    const k = Math.sin(x * 0.7 + 2) * Math.sin(y * 0.8) * Math.sin(z * 0.6 + 1);
    c.set(k > 0.42 ? DEEP : SKIN);
  };
  // Head, cheeks, and the rest of him under a blanket.
  s.add(ball(34, 24), skin, [0, 10, 0], [13.5, 12.5, 15]);
  for (const z of [-8, 8]) s.add(ball(16, 12), SKIN, [-8, 6.5, z], [6, 5.6, 6]);
  for (const z of [-9.5, 9.5])
    s.add(ball(12, 8), 0xff9a8a, [-11.8, 7.8, z], [2, 1.7, 2.4]);
  const patch: Tint = (c, x, y, z) => {
    const odd =
      (Math.floor((x + 40) / 5) +
        Math.floor((z + 40) / 5) +
        Math.floor((y + 40) / 6)) %
      3;
    c.set([0xef4c8b, 0xfff3dc, 0x12a5a0][odd]);
  };
  s.add(ball(40, 22), patch, [19, 4, 0], [17, 13, 18]);
  // The nose the flag is on.
  s.add(ball(20, 14), 0x5fae3a, [-15.5, 10, 0], [3.8, 3.8, 4.4]);
  for (const z of [-1.6, 1.6])
    s.add(ball(8, 6), 0x2f6a22, [-18.6, 9.1, z], [0.8, 0.9, 0.9]);
  // A smile, a hand under each cheek.
  s.add(
    limb(
      [
        [-13.6, 5.4, -4.4],
        [-15.8, 4, -1.6],
        [-15.8, 4, 1.6],
        [-13.6, 5.4, 4.4],
      ],
      0.45,
      12,
      7
    ),
    0x24501c
  );
  for (const z of [-11, 11])
    for (let i = 0; i < 3; i += 1)
      s.add(
        ball(10, 8),
        SKIN,
        [-13 + i * 0.6, 1.4, z + (i - 1) * 2.7],
        [3, 1.7, 1.5]
      );
  // Two feelers, and a nightcap that has slipped.
  for (const z of [-6, 6]) {
    s.add(
      limb(
        [
          [-3, 20.5, z],
          [-5, 27, z * 1.3],
          [-10, 27, z * 1.7],
        ],
        0.6,
        12,
        7
      ),
      DEEP
    );
    s.add(ball(12, 9), 0xffd23a, [-10.4, 26.6, z * 1.7], 1.7);
  }
  s.within([3.5, 21, 0], [0, 0, -0.35], () => {
    s.add(hoop(6.6, 1.5, 26, 9).rotateX(Math.PI / 2), 0xfffaf0, [0, 0, 0]);
    s.add(
      lathe(
        [
          [6.6, 0],
          [5.6, 4],
          [3.4, 8],
          [1, 11],
          [0, 11.4],
        ],
        24,
        1.2
      ),
      (c, _x, y) => c.set(Math.floor((y + 60) / 2.3) % 2 ? 0xf2571a : 0xfff3dc)
    );
    s.add(ball(12, 9), 0xfffaf0, [0, 12, 0], 2.1);
  });
});
/** Shut: a lid each, and lashes. */
export const lids = fun((s) => {
  for (const z of [-6, 6]) {
    s.add(ball(18, 12), DEEP, [-10.4, 15, z], [3.2, 3, 3.9]);
    s.add(
      limb(
        [
          [-12.9, 14.6, z - 3.2],
          [-14, 13.2, z],
          [-12.9, 14.6, z + 3.2],
        ],
        0.4,
        10,
        6
      ),
      0x1d3a17
    );
  }
});
/** Open: very. */
export const eyes = fun((s) => {
  for (const z of [-6, 6])
    eye(s, [-10.8, 16.4, z], 4.6, [0, Math.PI + (z > 0 ? 0.12 : -0.12), 0]);
});

/** Where you pay: a belt, a till that goes ping, and a gnome who has had
 *  enough. */
export const till = fun((s, glow) => {
  s.add(soft(6, 4.4, 14, 0.5), 0x12a5a0, [0, 2.2, 0]);
  s.add(soft(6.4, 0.6, 14.4, 0.2), 0xfff3dc, [0, 4.6, 0]);
  s.add(soft(3, 0.3, 8, 0.1), 0x222a33, [-0.8, 4.95, 2.4]);
  s.add(soft(3.4, 3, 3.6, 0.4), 0xf2571a, [0.6, 6.3, -4.2]);
  s.add(soft(0.6, 1.5, 2.8, 0.15), 0x9fe8d8, [-1.2, 7.8, -4.2], 1, [0, 0, 0.4]);
  s.add(drum(0.35, 0.35, 12, 8), CHROME, [2, 10, 5.4]);
  s.add(soft(1.4, 4.4, 5.6, 0.4), 0xffd23a, [2, 16.6, 5.4]);
  // An arrow: here.
  const arrow = flat(
    [
      [-0.6, 1.5],
      [0.6, 1.5],
      [0.6, 0],
      [1.6, 0],
      [0, -1.6],
      [-1.6, 0],
      [-0.6, 0],
    ],
    0.2,
    0.03
  );
  s.add(arrow, 0x12343b, [2.8, 16.6, 5.4]);
  s.add(arrow.clone(), 0x12343b, [1.2, 16.6, 5.4]);
  glow.add(ball(12, 9), 0x6dffb0, [2, 20, 5.4], 1.1);
});
/** Two posts and a ribbon, to stand between. */
export const rail = fun((s) => {
  for (const x of [-9, 9]) {
    s.add(crisp(drum(1.2, 1.4, 0.4, 14)), CHROME, [x, 0.2, 0]);
    s.add(drum(0.25, 0.25, 4, 8), CHROME, [x, 2.2, 0]);
    s.add(ball(8, 6), GOLD, [x, 4.4, 0], 0.5);
  }
  s.add(
    limb(
      [
        [-9, 3.8, 0],
        [0, 2.6, 0],
        [9, 3.8, 0],
      ],
      0.3,
      14,
      6
    ),
    0xef4c8b
  );
});
/** A board with three little saucers in a row and an arrow to the end. */
export const queuesign = fun((s) => {
  s.add(drum(0.32, 0.38, 6, 8), CHROME, [0, 3, 0]);
  s.add(soft(0.7, 5, 11, 0.3), 0xfff3dc, [0, 8, 0]);
  for (const x of [-0.42, 0.42])
    for (const z of [-3.6, 0, 3.6]) {
      s.add(ball(14, 6), 0xef4c8b, [x, 8.8, z], [0.12, 0.55, 1.4]);
      s.add(ball(10, 6), 0x12a5a0, [x, 9.3, z], [0.12, 0.7, 0.7]);
      s.add(soft(0.1, 0.4, 2.6, 0.04), 0x12343b, [x, 7, z]);
    }
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TURN;
    s.add(ball(6, 4), GOLD, [0, 10.8, Math.sin(a) * 4], 0.4);
  }
});
