import { BoxGeometry, DoubleSide, Mesh, MeshStandardMaterial } from "three";
import {
  AVENUE,
  BIG_WHEEL,
  CAROUSEL,
  CASTLE,
  HAMMER_PAD,
  HELTER,
  HOUSE,
  LAMPS,
  MACHINE,
  PAVILION,
  PUFFER,
  STRIKER,
  SWITCH,
} from "@/lib/tides-out/lands/fair/place";
import { TURN } from "@/lib/tides-out/math";
import { Shoal } from "../../crowd";
import {
  ball,
  bend,
  BRASS,
  CHROME,
  crisp,
  drum,
  GOLD,
  hoop,
  lathe,
  limb,
  metal,
} from "../../models/kit";
import { rideModel } from "../../road";
import { fun, rounded, slab as flat, soft, starShape } from "../../toys/bits";
import { CREAM, NAVY, PINK, PLUM, RED, stripes, SUN, TEAL } from "./models";
import { Bulbs, HUES } from "./night";
import { letters, type Pair, type Stage } from "./stage";

/** The great big things at the fair. */

const { warm, white, pink, teal, gold, red } = HUES;

export interface Wheel {
  turn(a: number, t: number): void;
  dispose(): void;
}
/** A big wheel, facing +z, its hub at the pair's middle. `flat`: the cabins
 *  have roofs to stand on, `flat` half as wide, and those are where they
 *  hang from. */
export function bigWheel(
  into: Pair,
  stage: Stage,
  rim: number,
  pivot: number,
  n: number,
  deep: number,
  flatHalf = 0
): Wheel {
  const spin = into.pair();
  spin.model(
    fun(
      (s, glow) => {
        const STEEL = metal(0xcdb6e6, 0.4);
        for (const z of [-deep, deep]) {
          s.add(hoop(rim, 0.75, 96, 6), CREAM, [0, 0, z]);
          s.add(hoop(rim * 0.62, 0.42, 72, 5), PINK, [0, 0, z]);
          glow.add(hoop(rim, 0.3, 96, 5), pink, [
            0,
            0,
            z + Math.sign(z) * 0.62,
          ]);
          for (let i = 0; i < n; i += 1) {
            const a = (i / n) * TURN;
            const [c, k] = [Math.cos(a), Math.sin(a)];
            s.strut(
              [c * 3, k * 3, z],
              [c * rim, k * rim, z],
              0.62,
              0.62,
              STEEL
            );
            const b = ((i + 0.5) / n) * TURN;
            s.strut(
              [c * rim * 0.62, k * rim * 0.62, z],
              [Math.cos(b) * rim, Math.sin(b) * rim, z],
              0.4,
              0.4,
              STEEL
            );
          }
        }
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * TURN;
          s.add(
            drum(0.4, 0.4, deep * 2, 8),
            GOLD,
            [Math.cos(a) * pivot, Math.sin(a) * pivot, 0],
            1,
            [Math.PI / 2, 0, 0]
          );
        }
        s.add(drum(4, 4, deep * 2 + 2.4, 24), PLUM, [0, 0, 0], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
        for (const z of [-1, 1]) {
          s.add(
            flat(starShape(6.4, 0.5), 0.8, 0.2).rotateY(-Math.PI / 2),
            SUN,
            [0, 0, z * (deep + 1.6)]
          );
          s.add(ball(14, 10), RED, [0, 0, z * (deep + 1.9)], [2, 2, 0.9]);
        }
      },
      { cell: 1.5, grain: 0.02 },
      true
    )()
  );
  const b = new Bulbs();
  for (const z of [-deep - 0.7, deep + 0.7]) {
    const many = Math.round(rim * 1.9);
    for (let i = 0; i < many; i += 1) {
      const a = (i / many) * TURN;
      b.add(
        Math.cos(a) * rim,
        Math.sin(a) * rim,
        z,
        i % 4 ? warm : white,
        0.62,
        (i / 8) * TURN
      );
    }
    for (let i = 0; i < n; i += 1)
      for (let k = 1; k <= 9; k += 1) {
        const a = (i / n) * TURN;
        const r = 7 + ((rim - 8) * k) / 10;
        b.add(
          Math.cos(a) * r,
          Math.sin(a) * r,
          z,
          i % 2 ? teal : gold,
          0.5,
          k * 0.8 + i * 1.1
        );
      }
  }
  spin.bulbs(b);

  // The cabins hang the right way up, whatever the wheel does.
  const cabin = (hue: number, trim: number) =>
    fun(
      (s, glow) => {
        const w = flatHalf || 4;
        const d = deep * 0.86;
        if (flatHalf) {
          s.add(soft(w * 2 + 0.6, 1.2, d * 2, 0.4), trim, [0, -0.6, 0]);
          for (let i = 0; i < 6; i += 1)
            s.add(
              soft((w * 2) / 6 - 0.1, 0.3, d * 2 + 0.2, 0.08),
              i % 2 ? CREAM : hue,
              [(i - 2.5) * ((w * 2) / 6), 0, 0]
            );
        } else
          s.add(
            crisp(
              lathe(
                [
                  [5.4, -1.6],
                  [5.2, -1],
                  [2.4, 0.9],
                  [0, 1.2],
                ],
                18
              )
            ),
            stripes(5, hue, CREAM)
          );
        const y = flatHalf ? -6 : -7;
        s.add(
          crisp(
            lathe(
              [
                [0, y - 2.6],
                [w * 0.5, y - 2.4],
                [w * 0.8, y - 1],
                [w * 0.86, y + 1],
                [w * 0.8, y + 1.2],
              ],
              20
            )
          ),
          stripes(6, hue, trim)
        );
        s.add(hoop(w * 0.86, 0.3, 24, 6).rotateX(Math.PI / 2), GOLD, [
          0,
          y + 1.1,
          0,
        ]);
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * TURN + 0.78;
          s.add(drum(0.2, 0.2, -y - 1.8, 6), GOLD, [
            Math.cos(a) * w * 0.8,
            y / 2 - 0.2,
            Math.sin(a) * w * 0.8,
          ]);
        }
        glow.add(ball(8, 6), 0xffcf80, [0, -2.2, 0], 0.55);
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * TURN;
          glow.add(
            ball(6, 4),
            i % 2 ? 0xffb45a : 0xff6ab0,
            [Math.cos(a) * w * 0.88, y - 0.2, Math.sin(a) * w * 0.88],
            0.3
          );
        }
      },
      { cell: 0.8, grain: 0.02 },
      true
    )();
  const hang: { list: Shoal[]; k: number }[] = [];
  const paints = [
    [RED, SUN],
    [TEAL, PINK],
    [PLUM, SUN],
  ] as const;
  for (const side of [into.real, into.wet])
    if (side)
      paints.forEach(([a, c], k) => {
        const m = stage.stock.get(`fair-cabin-${k}-${flatHalf}`, () =>
          cabin(a, c)
        );
        const many = Math.ceil(n / 3);
        const list = [
          new Shoal(m.body, stage.stock.satin, many).into(side),
          new Shoal(m.glow!, stage.stock.glow, many, false).into(side),
        ];
        list.forEach((q) => stage.keep(q.mesh));
        hang.push({ list, k });
      });
  return {
    turn(a, t) {
      spin.each((o) => (o.rotation.z = a));
      for (const { list, k } of hang)
        for (const q of list) {
          q.start();
          for (let i = k; i < n; i += 3) {
            // The first of them is at the bottom.
            const b2 = a + (i / n) * TURN;
            q.put(
              Math.sin(b2) * pivot,
              -Math.cos(b2) * pivot,
              0,
              0,
              1,
              flatHalf ? 0 : 0.05 * Math.sin(t * 1.3 + i)
            );
          }
          q.done();
        }
    },
    dispose() {},
  };
}

/** Its feet: two great As, from the hub down to the ground. */
export const wheelFeet = (hub: number, deep: number, wide: number) =>
  fun(
    (s, glow) => {
      for (const z of [-deep, deep]) {
        for (const x of [-wide, wide]) {
          s.strut([0, hub, z], [x, 0, z * 1.5], 2.1, 1.7, 0x4a3a8c);
          s.add(soft(7, 1.6, 6, 0.4), 0x34285e, [x, 0.7, z * 1.5]);
        }
        s.strut(
          [-wide * 0.55, hub * 0.45, z * 1.27],
          [wide * 0.55, hub * 0.45, z * 1.27],
          1.2,
          1,
          0x4a3a8c
        );
        for (let i = 1; i < 12; i += 1)
          for (const x of [-1, 1]) {
            const u = i / 12;
            glow.add(
              ball(6, 4),
              i % 2 ? 0xffb45a : 0x2ff0dc,
              [
                x * wide * u,
                hub * (1 - u),
                z * (1 + 0.5 * u) + Math.sign(z) * 1.1,
              ],
              0.42
            );
          }
      }
    },
    { cell: 1.6, grain: 0.03 }
  )();

/** A gold and scarlet roof for a roundabout, and what holds it up. */
function carousel(into: Pair) {
  const p = into.pair().put(CAROUSEL.x, 0, CAROUSEL.z);
  const spin = p.pair();
  const R = CAROUSEL.r;
  const H = 25;
  spin.model(
    fun(
      (s, glow) => {
        const y = CAROUSEL.y;
        s.add(
          crisp(
            lathe(
              [
                [0, y + 0.06],
                [R - 1.4, y + 0.06],
                [R, y - 0.1],
                [R + 0.2, 0.2],
              ],
              64
            )
          ),
          (c, x, _y, z) => {
            const r = Math.hypot(x, z);
            const a = Math.floor((Math.atan2(z, x) / TURN + 1) * 32) % 2;
            c.set(
              r > R - 1.5 ? SUN : r < 9 ? 0x7a2038 : a ? 0xb8763c : 0xd49a58
            );
          }
        );
        // The middle: mirrors, all the way round.
        s.add(
          crisp(
            lathe(
              [
                [8, y],
                [7.4, y + 1],
                [6.6, y + 3],
                [6.6, H - 6],
                [8.4, H - 2],
                [9, H],
              ],
              16
            )
          ),
          stripes(8, RED, CREAM)
        );
        for (let i = 0; i < 8; i += 1) {
          const a = ((i + 0.5) / 8) * TURN;
          s.within(
            [Math.cos(a) * 6.8, y + 9, Math.sin(a) * 6.8],
            [0, -a, 0],
            () => {
              s.add(flat(rounded(3.6, 9, 1.7), 0.5, 0.15), GOLD);
              s.add(
                flat(rounded(2.8, 8, 1.3), 0.3, 0.05),
                metal(0xb8d8f0),
                [0.25, 0, 0]
              );
            }
          );
        }
        // The roof.
        s.add(
          crisp(
            lathe(
              [
                [R + 3, H],
                [R + 2.4, H + 1.6],
                [R * 0.55, H + 7.4],
                [2.4, H + 13],
                [2, H + 14],
              ],
              48
            )
          ),
          stripes(12, RED, CREAM)
        );
        s.add(
          crisp(
            lathe(
              [
                [0, H + 1],
                [R + 2, H - 0.4],
                [R + 3, H],
              ],
              48
            )
          ),
          0x8a3050
        );
        for (let i = 0; i < 24; i += 1) {
          const a = ((i + 0.5) / 24) * TURN;
          s.within(
            [Math.cos(a) * (R + 2.9), H - 0.6, Math.sin(a) * (R + 2.9)],
            [0, -a, 0],
            () => {
              s.add(flat(rounded(8, 4.4, 2), 0.6, 0.15), i % 2 ? CREAM : TEAL);
              s.add(ball(8, 6), GOLD, [0.35, -0.4, 0], [0.3, 0.9, 0.9]);
            }
          );
        }
        s.add(ball(16, 12), GOLD, [0, H + 15.6, 0], 2.2);
        glow.add(flat(starShape(3, 0.45), 0.5, 0.1), 0xffd860, [0, H + 20, 0]);
        // Poles, for the horses.
        for (let i = 0; i < CAROUSEL.horses; i += 1) {
          const a = (i / CAROUSEL.horses) * TURN;
          s.add(drum(0.3, 0.3, H - 1, 8), GOLD, [
            Math.cos(a) * CAROUSEL.at,
            H / 2,
            Math.sin(a) * CAROUSEL.at,
          ]);
        }
      },
      { cell: 0.9, grain: 0.02, shade: [0.55, 0.45, 0.5] }
    )()
  );
  const b = new Bulbs();
  b.ring(72, R + 3.4, [0, H + 1.9, 0], [warm, warm, white], 0.72, 6);
  b.ring(48, R + 1.6, [0, H - 1.4, 0], [warm], 0.55);
  b.ring(40, R - 0.4, [0, CAROUSEL.y + 0.5, 0], [gold, pink], 0.5, 8);
  for (let i = 0; i < 12; i += 1)
    for (let k = 1; k < 8; k += 1) {
      const a = (i / 12) * TURN;
      const u = k / 8;
      const r = R + 2.4 - (R - 1) * u;
      b.add(
        Math.cos(a) * r,
        H + 2.2 + 12 * u ** 1.05 - 3 * Math.sin(u * Math.PI) * 0.8,
        Math.sin(a) * r,
        warm,
        0.6,
        k * 0.9
      );
    }
  for (let i = 0; i < 8; i += 1)
    for (let k = 0; k < 6; k += 1) {
      const a = (i / 8) * TURN;
      b.add(
        Math.cos(a) * 7.4,
        5 + k * 2.6,
        Math.sin(a) * 7.4,
        white,
        0.42,
        k + i
      );
    }
  spin.bulbs(b);
  return (turn: number) => spin.each((o) => (o.rotation.y = -turn));
}

const helter = () =>
  fun(
    (s, glow) => {
      const { r, high: h } = HELTER;
      s.add(
        crisp(
          lathe(
            [
              [r, 0],
              [r - 0.3, 8],
              [r - 0.9, 24],
              [r - 1.4, h - 8],
            ],
            24
          )
        ),
        (c, x, y, z) =>
          c.set(
            Math.floor((Math.atan2(z, x) / TURN + 1) * 3 + y / 11) % 2
              ? CREAM
              : RED
          )
      );
      s.add(crisp(drum(7.4, 7.6, 1.2, 24)), SUN, [0, h - 8, 0]);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * TURN;
        s.add(drum(0.35, 0.35, 6, 8), CREAM, [
          Math.cos(a) * 6,
          h - 5,
          Math.sin(a) * 6,
        ]);
      }
      s.add(
        crisp(
          lathe(
            [
              [8, h - 2],
              [7.4, h - 1],
              [3, h + 6],
              [0, h + 13],
            ],
            24
          )
        ),
        stripes(8, TEAL, CREAM)
      );
      s.add(ball(12, 9), GOLD, [0, h + 13.4, 0], 1.2);
      glow.add(ball(12, 9), 0xffc070, [0, h - 5, 0], 2.2);
    },
    { cell: 0.9, grain: 0.03 }
  )();

const pavilion = () =>
  fun(
    (s, glow) => {
      // It faces +x; the cars wait inside.
      const [W, D, H] = [30, 13, 15];
      s.add(soft(D * 2 + 3, 1, W * 2 + 3, 0.3), 0x34285e, [0, 0.4, 0]);
      s.add(soft(1.4, H, W * 2, 0.3), 0x3f2a72, [-D, H / 2, 0]);
      for (const z of [-W, -W / 3, W / 3, W])
        for (const x of [-D, D])
          s.add(drum(0.7, 0.7, H, 10), CREAM, [x, H / 2, z]);
      s.add(soft(D * 2 + 6, 2.4, W * 2 + 6, 0.7), PLUM, [0, H + 1, 0]);
      s.add(soft(D * 2 + 7, 0.7, W * 2 + 7, 0.3), SUN, [0, H + 0.2, 0]);
      for (let i = -7; i <= 7; i += 1)
        s.add(flat(rounded(4, 3.4, 1.4), 0.5, 0.15), i % 2 ? PINK : CREAM, [
          D + 3.4,
          H - 0.9,
          i * 4.2,
        ]);
      // Two of them, nose to nose, up on the roof.
      for (const k of [-1, 1])
        s.within([D - 2, H + 5.4, k * 7.6], [k * 0.25, 0, 0], () => {
          s.add(soft(4.6, 3, 10, 0.9), k > 0 ? TEAL : RED, [0, 0, 0]);
          s.add(soft(5, 1.6, 11.6, 0.7), 0x20202a, [0, -1.2, 0]);
          s.add(soft(3.6, 2.4, 3, 0.6), CREAM, [0, 1.8, k * 2.4]);
          glow.add(ball(10, 8), 0xfff0c0, [1.2, 0.2, -k * 5], 0.8);
        });
      glow.add(flat(starShape(4.4, 0.5), 0.5, 0.1), 0xffd040, [
        D - 1,
        H + 8,
        0,
      ]);
      for (const z of [-20, 0, 20])
        glow.add(soft(16, 0.4, 0.5, 0.1), 0x8a5cff, [0, H - 0.5, z]);
    },
    { cell: 1, grain: 0.03 }
  )();

/** Crooked on purpose. */
const house = () =>
  fun(
    (s, glow) => {
      const WALL = 0x4c3a78;
      const DARK = 0x2a1c48;
      const block = (
        x: number,
        z: number,
        w: number,
        d: number,
        h: number,
        lean: number,
        top: number
      ) =>
        s.within([x, 0, z], [lean, 0, 0], () => {
          s.add(soft(d, h, w, 0.7), WALL, [0, h / 2, 0]);
          for (let y = 3; y < h; y += 3.2)
            s.add(soft(d + 0.4, 0.35, w + 0.4, 0.1), 0x5d4a90, [0, y, 0]);
          s.add(
            crisp(drum(w * 0.86, 0.2, top, 4)).rotateY(Math.PI / 4),
            DARK,
            [0, h + top / 2, 0],
            [d / w, 1, 1]
          );
          s.add(ball(8, 6), GOLD, [0, h + top, 0], 0.7);
          s.strut([0, h + top, 0], [0, h + top + 4, 0], 0.3, 0.3, GOLD);
        });
      block(0, -17, 14, 16, 26, 0.07, 15);
      block(0, 17, 13, 16, 32, -0.06, 18);
      block(-1, 0, 24, 18, 18, 0, 12);
      const win = (y: number, z: number, h: number, hue: number) => {
        s.add(flat(rounded(4.4, h + 1.4, 1.9), 0.8, 0.2), CREAM, [8.6, y, z]);
        glow.add(flat(rounded(3.2, h, 1.4), 0.5, 0.05), hue, [9, y, z]);
        s.add(soft(0.5, h, 0.35, 0.05), 0x2a1c48, [9.3, y, z]);
        s.add(soft(0.5, 0.35, 3.2, 0.05), 0x2a1c48, [9.3, y, z]);
      };
      win(17, -17.4, 6, 0xffa040);
      win(23, 17, 6, 0x7dffb0);
      win(8.5, -17, 5, 0x9a6bff);
      win(10, 17, 5, 0xffa040);
      // The door is a mouth, with a tongue for a step.
      s.add(flat(rounded(13, 11.6, 5.4), 1.4, 0.4), RED, [8.4, 5.6, 0]);
      s.add(flat(rounded(10.4, 9.6, 4.4), 0.8, 0.1), 0x140a20, [9, 5, 0]);
      for (let i = -2; i <= 2; i += 1)
        s.add(drum(0.05, 0.95, 2.2, 8), CREAM, [
          9.3,
          8.9 - Math.abs(i) * 0.55,
          i * 1.95,
        ]);
      s.add(soft(9, 0.6, 6, 0.25), PINK, [13, 0.35, 0]);
      for (const z of [-4.4, 4.4]) {
        s.add(ball(14, 10), CREAM, [8.6, 14.6, z], [1, 2.3, 2.3]);
        glow.add(ball(12, 8), 0xffe060, [9.4, 14.2, z * 0.86], [0.5, 1.1, 1.1]);
      }
      // One of them, looking out of the top window to see if she has gone.
      s.add(ball(12, 10), 0xf4f0ff, [9.5, 22.2, 17], [0.6, 1.5, 1.1]);
      for (const z of [-0.4, 0.4])
        s.add(ball(6, 5), 0x15101c, [10.1, 22.7, 17 + z], [0.1, 0.32, 0.2]);
    },
    { cell: 1, grain: 0.05 }
  )();

/** The size of a house, and nobody has ever won. */
const machine = () => {
  const m = fun(
    (s, glow) => {
      const [W, D] = [13, 12];
      s.add(soft(D * 2, 13, W * 2, 1.2), PINK, [0, 6.5, 0]);
      s.add(soft(D * 2 + 1.4, 1.6, W * 2 + 1.4, 0.6), SUN, [0, 13, 0]);
      s.add(soft(D * 2 + 0.6, 1.4, W * 2 + 0.6, 0.5), 0x5a1a4a, [0, 0.7, 0]);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          s.add(soft(1.7, 25, 1.7, 0.5), PINK, [
            x * (D - 0.9),
            26,
            z * (W - 0.9),
          ]);
      s.add(soft(0.8, 24, W * 2 - 2, 0.2), 0x7a3cc0, [0.6 - D, 26, 0]);
      s.add(soft(D * 2 + 1.6, 7, W * 2 + 1.6, 1.4), PINK, [0, 41, 0]);
      s.add(soft(D * 2 + 2.4, 1.2, W * 2 + 2.4, 0.5), SUN, [0, 37.8, 0]);
      // Its sign: a claw, of course, and a star each side.
      for (const z of [-7.5, 7.5])
        glow.add(flat(starShape(2.4, 0.48), 0.5, 0.1), 0xffe060, [
          D + 0.9,
          41,
          z,
        ]);
      glow.add(hoop(1.9, 0.42, 16, 6, Math.PI), 0x40f0e0, [D + 1, 40.4, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      glow.add(drum(0.42, 0.42, 1.6, 6), 0x40f0e0, [D + 1, 43.2, 0]);
      // Buttons, slot, flap.
      s.add(
        soft(3, 1, 15, 0.4),
        0x5a1a4a,
        [D + 0.8, 10.6, 0],
        1,
        [0, 0, -0.35]
      );
      s.add(drum(0.3, 0.3, 3, 8), CHROME, [D + 1.2, 12.4, -4]);
      s.add(ball(10, 8), RED, [D + 1.6, 14.1, -4], 1.1);
      for (const z of [0, 3.4])
        glow.add(
          ball(10, 6),
          z ? 0x58f078 : 0xffc02a,
          [D + 1.4, 11.2, z],
          [1, 0.6, 1]
        );
      s.add(flat(rounded(9, 5, 1), 0.8, 0.2), 0x20101c, [D + 0.2, 4.4, 6]);
      // Prizes, up to here.
      const hues = [SUN, TEAL, RED, 0x7a3cc0, 0xff9acb, 0x58a8ff, CREAM];
      for (let i = 0; i < 40; i += 1) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 40);
        s.add(
          ball(12, 9),
          hues[i % hues.length],
          [
            Math.cos(a) * r * 10,
            15 + ((i * 7) % 5) * 0.8,
            Math.sin(a) * r * 10.6,
          ],
          1.9 + (i % 3) * 0.4
        );
      }
      for (const [x, z] of [
        [4, -5],
        [-3, 5],
        [5, 5],
      ] as const) {
        s.add(ball(12, 9), 0xb06a34, [x, 20, z], [2.4, 2.7, 2.6]);
        s.add(ball(12, 9), 0xb06a34, [x + 0.3, 24, z], [2, 1.9, 2.2]);
        for (const k of [-1.5, 1.5])
          s.add(ball(8, 6), 0xb06a34, [x, 25.6, z + k], 0.85);
        s.add(ball(8, 6), 0xf0cfa0, [x + 1.9, 23.5, z], [0.7, 0.7, 0.9]);
        for (const k of [-0.7, 0.7])
          s.add(ball(6, 5), 0x15101c, [x + 2, 24.6, z + k], 0.26);
      }
    },
    { cell: 1, grain: 0.02 }
  )();
  return m;
};
/** Three fingers and a wire. */
export const clawHead = fun(
  (s) => {
    s.add(
      crisp(
        lathe(
          [
            [0, -1],
            [2.6, -0.8],
            [3, 0.6],
            [1.6, 2],
            [0, 2.4],
          ],
          20
        )
      ),
      CHROME
    );
    s.add(hoop(2.9, 0.3, 24, 6).rotateX(Math.PI / 2), RED, [0, 0.4, 0]);
  },
  { grain: 0 },
  true
);
/** What it hangs on: one long, to be drawn out as far as the roof. */
export const clawCable = fun(
  (s) => s.add(drum(0.35, 0.35, 1, 8), CHROME, [0, 0.5, 0]),
  { grain: 0 },
  true
);
/** One of them: hangs from its knuckle, out along +x. */
export const clawFinger = fun(
  (s) => {
    s.add(
      limb(
        [
          [0, 0, 0],
          [2.6, -1.4, 0],
          [4.2, -5, 0],
          [3, -8.6, 0],
          [1.4, -9.8, 0],
        ],
        (u) => 0.62 - 0.26 * u,
        14,
        8
      ),
      CHROME
    );
    s.add(ball(10, 8), RED, [0, 0, 0], 0.95);
    s.add(ball(8, 6), RED, [1.3, -9.9, 0], 0.55);
  },
  { grain: 0 },
  true
);

const striker = () =>
  fun(
    (s, glow) => {
      // Facing -x: the pad is out in front.
      s.add(soft(7, 2, 10, 0.5), PLUM, [0, 1, 0]);
      s.add(soft(1.6, 46, 6, 0.6), NAVY, [0, 24, 0]);
      for (const z of [-3.2, 3.2])
        s.add(soft(2, 46, 0.8, 0.3), SUN, [0, 24, z]);
      for (let i = 0; i < 9; i += 1)
        glow.add(
          soft(0.4, 0.6, 1 + i * 0.42, 0.1),
          [0x58f078, 0xffc02a, 0xff4030][Math.floor(i / 3)],
          [-0.9, 6 + i * 4.4, 0]
        );
      s.add(
        crisp(
          lathe(
            [
              [3.4, 47],
              [3.1, 48],
              [2.4, 51],
              [0.8, 52.4],
              [0, 52.6],
            ],
            22
          )
        ),
        GOLD
      );
      s.add(flat(starShape(4, 0.5), 0.7, 0.2), RED, [0.6, 55.6, 0]);
      // Where to land.
      const x = HAMMER_PAD.x - STRIKER.x;
      s.add(crisp(drum(HAMMER_PAD.r, HAMMER_PAD.r - 0.5, 0.5, 32)), RED, [
        x,
        0.2,
        0,
      ]);
      s.add(crisp(drum(4.6, 4.6, 0.24, 28)), CREAM, [x, 0.5, 0]);
      s.add(crisp(drum(2.2, 2.2, 0.24, 20)), RED, [x, 0.62, 0]);
      s.add(soft(-x - 9, 0.4, 1.4, 0.15), SUN, [x / 2 + 2, 0.2, 0]);
    },
    { cell: 0.8, grain: 0.03 }
  )();

const castle = () =>
  fun(
    (s) => {
      const puff = (
        at: [number, number, number],
        size: [number, number, number],
        hue: number
      ) => s.add(ball(16, 12), hue, at, size);
      s.add(
        bend(
          crisp(drum(CASTLE.r, CASTLE.r, CASTLE.high, 32)),
          (v) => void (v.y *= 1)
        ),
        stripes(8, SUN, PINK),
        [0, CASTLE.high / 2, 0]
      );
      s.add(
        hoop(CASTLE.r + 0.4, 1.5, 36, 9).rotateX(Math.PI / 2),
        TEAL,
        [0, 1.6, 0]
      );
      for (const z of [-8, 8]) {
        s.add(
          bend(drum(3.4, 3.1, 14, 18, 7), (v) => {
            const k = 1 + 0.1 * Math.cos(v.y * 1.8);
            v.x *= k;
            v.z *= k;
          }),
          z > 0 ? PINK : TEAL,
          [-14, 7, z]
        );
        s.add(drum(3.9, 0.2, 6, 18), RED, [-14, 17, z]);
        puff([-14, 20, z], [0.8, 0.8, 0.8], SUN);
      }
      for (let i = -2; i <= 2; i += 1)
        puff([-14, 8.4, i * 2], [1.8, 2.2, 1.5], i % 2 ? CREAM : SUN);
      s.add(soft(3, 8, 13, 1.2), SUN, [-14, 4, 0]);
    },
    { cell: 0.7, grain: 0.02 }
  )();

/** Off, on, and a gnome who was told to look after it. */
const plug = () =>
  fun((s, glow) => {
    s.add(soft(5, 9, 7, 0.7), 0x6a6a7c, [-6, 4.5, 0]);
    s.add(soft(0.6, 6.6, 4.6, 0.25), SUN, [-3.4, 4.8, 0]);
    s.add(drum(0.4, 0.4, 3.6, 8), CHROME, [-2, 6.2, 0], 1, [0, 0, -1.1]);
    s.add(ball(12, 9), RED, [-0.5, 7, 0], 1.1);
    s.add(
      limb(
        [
          [-6, 1, 3],
          [-8, 0.4, 6],
          [-14, 0.4, 5],
          [-18, 0.4, -2],
        ],
        0.45,
        16,
        7
      ),
      0x20202a
    );
    s.add(crisp(drum(7, 7, 0.24, 30)), SUN, [0, 0.12, 0]);
    s.add(crisp(drum(6.1, 6.1, 0.26, 30)), 0x20202a, [0, 0.14, 0]);
    s.add(
      flat(
        [
          [-0.8, 2.6],
          [1.6, 2.6],
          [0.4, 0.5],
          [2, 0.5],
          [-1.2, -3.2],
          [-0.2, -0.5],
          [-1.9, -0.5],
        ],
        0.3,
        0.05
      ),
      SUN,
      [0, 0.2, 0],
      1.1,
      [0, 0, Math.PI / 2]
    );
    glow.add(ball(8, 6), 0xff4030, [-3.1, 7.4, 1.4], 0.45);
  })();

const lamp = fun((s) => {
  s.add(
    crisp(
      lathe(
        [
          [1.7, 0],
          [1.6, 0.6],
          [0.8, 1.6],
          [0.42, 3],
          [0.36, 21],
          [0.7, 21.4],
          [0.4, 22],
        ],
        12
      )
    ),
    0x3f2f6c
  );
  s.add(ball(12, 9), CREAM, [0, 23, 0], 1.1);
  for (let i = 0; i < 5; i += 1)
    s.add(hoop(0.42, 0.12, 10, 5).rotateX(Math.PI / 2), BRASS, [
      0,
      4 + i * 4,
      0,
    ]);
});

/** All of it. */
export function fairground(stage: Stage) {
  const { stock, o } = stage;
  const { world } = o;
  const root = stage.pair();
  const turnCarousel = carousel(root);

  const face = Math.atan2(-BIG_WHEEL.z, -BIG_WHEEL.x);
  const wheel = root.pair().put(BIG_WHEEL.x, 0, BIG_WHEEL.z);
  // It is made facing +z.
  wheel.each((q) => (q.rotation.y = Math.PI / 2 - face));
  wheel.model(wheelFeet(BIG_WHEEL.y, 9, 30));
  const hub = wheel.pair().put(0, BIG_WHEEL.y, 0);
  const big = bigWheel(hub, stage, BIG_WHEEL.r, BIG_WHEEL.r - 3, 15, 6);

  root.pair().put(HELTER.x, 0, HELTER.z).model(helter());
  root
    .pair()
    .put(PAVILION.x, 0, PAVILION.z, Math.PI / 2)
    .model(pavilion());
  root
    .pair()
    .put(HOUSE.x, 0, HOUSE.z, Math.PI + 0.12)
    .model(house());
  const box = root.pair().put(MACHINE.x, 0, MACHINE.z, -2.2).model(machine());
  const pane = stage.keep(
    new MeshStandardMaterial({
      color: 0xffd8f4,
      transparent: true,
      opacity: 0.14,
      roughness: 0.05,
      depthWrite: false,
      side: DoubleSide,
    })
  );
  const glass = new Mesh(stage.keep(new BoxGeometry(23, 23, 25)), pane);
  glass.position.set(0, 26, 0);
  glass.renderOrder = 4;
  box.real.add(glass);
  const grab = box.pair(false).model(clawHead(), "shiny");
  const cable = grab.pair(false).model(clawCable(), "shiny");
  const fingers = [0, 1, 2].map((i) =>
    grab
      .pair(false)
      .put(0, 0, 0, (i / 3) * TURN)
      .model(clawFinger(), "shiny")
  );
  grab.each((q) => q.scale.setScalar(0.62));

  root.pair().put(STRIKER.x, 0, STRIKER.z).model(striker());
  const puck = root.pair().model(
    fun(
      (s, glow) => {
        s.add(soft(1.4, 2.2, 4.4, 0.5), RED);
        glow.add(soft(0.3, 0.9, 3.4, 0.1), 0xfff0c0, [-0.75, 0, 0]);
      },
      {},
      true
    )()
  );
  root.pair().put(CASTLE.x, 0, CASTLE.z).model(castle());
  root
    .pair()
    .put(SWITCH.x, 0, SWITCH.z, Math.atan2(-SWITCH.z, -SWITCH.x))
    .model(plug());
  root
    .pair()
    .put(PUFFER.x, 0, PUFFER.z)
    .model(
      fun((s, glow) => {
        s.add(
          crisp(
            lathe(
              [
                [13, 0],
                [13, 0.8],
                [12.2, 1.3],
                [0, 1.3],
              ],
              48
            )
          ),
          (c, x, _y, z) => {
            const r = Math.hypot(x, z);
            c.set(r > 12 ? SUN : r > 9.4 ? RED : r > 8.8 ? SUN : 0x4a2a7a);
          }
        );
        s.add(flat(starShape(7.4, 0.5), 0.24, 0.05), SUN, [0, 1.36, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
        for (let i = 0; i < 24; i += 1) {
          const a = (i / 24) * TURN;
          glow.add(
            ball(6, 5),
            i % 2 ? 0xffc870 : 0xff70b0,
            [Math.cos(a) * 10.7, 1.5, Math.sin(a) * 10.7],
            0.4
          );
        }
      })()
    );

  // Its ground is right under the track only where a post would do no harm.
  const isClear = (x: number, z: number) =>
    !world
      .solidsNear(x, z)
      .some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 6) &&
    Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) > CAROUSEL.r + 9 &&
    !world.arches.some((a, i) => {
      if (Math.hypot(a.x - x, a.z - z) < 26) return true;
      // Nor on the lights from one arch to the next.
      const b = i ? world.arches[i - 1] : world.doors[0];
      const [ux, uz] = [a.x - b.x, a.z - b.z];
      const u = Math.max(
        0,
        Math.min(1, ((x - b.x) * ux + (z - b.z) * uz) / (ux * ux + uz * uz))
      );
      return Math.hypot(b.x + ux * u - x, b.z + uz * u - z) < 7;
    });
  (world.rides ?? []).forEach((r, k) =>
    root.model(
      rideModel(r, k, (x, z) => (isClear(x, z) ? 0 : 999)),
      "track"
    )
  );

  // Bulbs from lamp to lamp, and in to the roundabout.
  const b = new Bulbs();
  const top = (p: readonly [number, number]) => [p[0], 22.6, p[1]] as const;
  const strings = [warm, warm, white, warm, pink, warm, teal, warm] as const;
  LAMPS.forEach((p, i) => {
    b.swag(top(p), top(LAMPS[(i + 1) % LAMPS.length]), 5, strings, 1.9, 0.5);
    b.add(p[0], 23, p[1], warm, 1.5);
  });
  AVENUE.forEach((p, i) => {
    b.add(p[0], 23, p[1], warm, 1.5);
    if (i % 3 < 2) b.swag(top(p), top(AVENUE[i + 1]), 4, strings, 1.9, 0.5);
    if (i < 3) b.swag(top(p), top(AVENUE[i + 3]), 3, [warm, gold], 1.7, 0.5);
  });
  letters(b, "FUNFAIR", [AVENUE[2][0], 37, 0], 1.18, [pink, gold, teal]);
  // Round the helter-skelter, the machine, the pavilion.
  for (let i = 0; i < 110; i += 1) {
    const a = i * 0.42;
    const y = 2 + i * 0.4;
    const r = HELTER.r + 0.4 - y * 0.032;
    b.add(
      HELTER.x + Math.cos(a) * r,
      y,
      HELTER.z + Math.sin(a) * r,
      i % 2 ? warm : gold,
      0.5,
      i * 0.7
    );
  }
  b.ring(20, 8, [HELTER.x, HELTER.high - 1.8, HELTER.z], [teal, white], 0.6, 5);
  const row = (
    [x, y, z]: readonly [number, number, number],
    yaw: number,
    half: number,
    n: number,
    hues: readonly number[],
    size = 0.55
  ) => {
    for (let i = 0; i < n; i += 1) {
      const u = ((i / (n - 1)) * 2 - 1) * half;
      b.add(
        x - Math.sin(yaw) * u,
        y,
        z + Math.cos(yaw) * u,
        hues[i % hues.length],
        size,
        i * 0.8
      );
    }
  };
  for (const y of [16.2, 18.4])
    row([PAVILION.x, y, PAVILION.z + 16.8], Math.PI / 2, 33, 40, [warm, white]);
  const mc = [Math.cos(-2.2), Math.sin(-2.2)];
  for (const y of [38, 44.6])
    row(
      [MACHINE.x + mc[0] * 13.6, y, MACHINE.z + mc[1] * 13.6],
      -2.2,
      13.6,
      16,
      [gold, white],
      0.7
    );
  for (const u of [-13.4, 13.4])
    for (let i = 0; i < 12; i += 1)
      b.add(
        MACHINE.x + mc[0] * 13 - mc[1] * u,
        14.6 + i * 1.95,
        MACHINE.z + mc[1] * 13 + mc[0] * u,
        i % 2 ? gold : pink,
        0.6,
        i * 0.8
      );
  for (const z of [-3.2, 3.2])
    for (let i = 0; i < 18; i += 1)
      b.add(
        STRIKER.x - 1.3,
        3 + i * 2.45,
        STRIKER.z + z,
        [warm, red][i % 2],
        0.5,
        i * 0.7
      );
  root.bulbs(b);
  stage.pools([
    ...[...LAMPS, ...AVENUE].map(([x, z]) => [x, 0, z, 27] as const),
    [CAROUSEL.x, 0, CAROUSEL.z, 70, 0xffa050],
    [HELTER.x, 0, HELTER.z, 46],
    [PAVILION.x, 0, PAVILION.z + 24, 46, 0xb060ff],
    [MACHINE.x - 14, 0, MACHINE.z - 18, 42, 0xff58a8],
    [HOUSE.x - 20, 0, HOUSE.z, 40, 0x7a50ff],
    [BIG_WHEEL.x - 20, 0, BIG_WHEEL.z + 20, 72, 0xff70a0],
    [HAMMER_PAD.x, 0, HAMMER_PAD.z, 22, 0xff8038],
    [PUFFER.x, 0, PUFFER.z, 24],
    ...world.things.map((p) => [p.x, 0, p.z, 24] as const),
  ]);
  const posts = stock.get("fair-lamp", lamp);
  const stand = new Shoal(
    posts.body,
    stock.satin,
    LAMPS.length + AVENUE.length
  ).into(root.real);
  stand.start();
  for (const [x, z] of [...LAMPS, ...AVENUE]) stand.put(x, 0, z, 0);
  stand.done();
  stage.keep(stand.mesh);

  return (t: number, turn: number, high: number) => {
    turnCarousel(turn);
    big.turn(t * 0.09, t);
    puck.put(STRIKER.x - 1.4, 4 + 42 * high, STRIKER.z);
    // Nobody is playing it: it only looks.
    const x = 5 * Math.sin(t * 0.5);
    const z = 6 * Math.sin(t * 0.37 + 1);
    const y = 34 - 5 * Math.max(0, Math.sin(t * 0.8)) ** 6;
    grab.each((q) => q.position.set(x, y, z));
    cable.each((q) => (q.scale.y = (38.5 - y) / 0.62));
    const open = 0.35 + 0.25 * Math.sin(t * 1.6);
    fingers.forEach((f) => f.each((q) => (q.rotation.z = open)));
  };
}
