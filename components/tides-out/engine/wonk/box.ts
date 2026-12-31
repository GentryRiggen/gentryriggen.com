import { ball, lathe, limb, smooth } from "../models/kit";
import { fun, mould, soft } from "../toys/bits";

/** The other kind of box: soft, purple, awake, and wearing a gnome's hat. */
export const wonkBox = fun(
  (s, glow) => {
    const [PLUM, LILAC, HAT, WHITE, INK] = [
      0x7a35c9, 0xb77bf2, 0xd2261c, 0xfffaf0, 0x1a1020,
    ];
    s.add(soft(5.6, 5, 5.6, 1), PLUM);
    // Spots all round but the face.
    for (const [y, a, r] of [
      [1.1, 1.2, 0.8],
      [-1.2, 1.9, 1],
      [0.7, 2.7, 0.95],
      [-1.3, 3.5, 0.75],
      [1, 4.1, 0.9],
      [-0.9, 5, 0.85],
    ]) {
      const c = Math.cos(a);
      const q = Math.sin(a);
      const k = 2.74 / Math.max(Math.abs(c), Math.abs(q));
      s.add(
        ball(12, 8),
        LILAC,
        [c * k, y, q * k],
        [Math.abs(c) > 0.707 ? 0.14 : r, r, Math.abs(c) > 0.707 ? r : 0.14]
      );
    }
    // Eyes that don't quite agree, and a grin.
    for (const [z, r, look] of [
      [-1.05, 1.02, 0.3],
      [1.1, 1.28, -0.28],
    ]) {
      s.add(ball(14, 10), WHITE, [2.75, 0.75, z], [0.6, r, r]);
      s.add(
        ball(10, 8),
        INK,
        [3.24, 0.7 + look * 0.6, z + look],
        [0.2, r * 0.42, r * 0.42]
      );
    }
    s.add(
      limb(
        [
          [2.8, -0.95, -1.7],
          [2.95, -1.55, -0.8],
          [2.95, -1.65, 0.5],
          [2.8, -1.1, 1.8],
        ],
        0.17,
        10,
        5
      ),
      INK
    );
    s.add(soft(0.3, 0.75, 0.72, 0.1), WHITE, [2.95, -1.82, 0.2]);
    // A brim, and a point that has flopped over.
    s.add(
      mould(
        lathe(
          [
            [2.2, 2.3],
            [2.75, 2.2],
            [2.75, 2.75],
            [2.1, 3.1],
            [1.5, 4.5],
            [0.8, 6.1],
            [0, 7.3],
          ],
          16,
          0.9
        ),
        (v) => {
          const k = smooth(3.6, 7.3, v.y);
          v.x -= 2 * k;
          v.y -= 1.5 * k * k;
          v.z += 0.5 * k;
        }
      ),
      HAT
    );
    glow.add(ball(10, 8), 0xffe27a, [-2.05, 6, 0.55], 0.72);
  },
  { cell: 0.6, grain: 0.03, shade: [0.6, 0.45, 0.65] },
  true
);
