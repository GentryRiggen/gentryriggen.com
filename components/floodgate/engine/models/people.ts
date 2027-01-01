import { BufferAttribute, type BufferGeometry } from "three";
import { Beast } from "./animals";

/**
 * Folk: one body for everybody, about 1 tall, feet at y = 0, facing +z. What
 * each of them wears is the shader's affair (`FOLK` in beasts.ts): a corner only
 * says what it is of. Arms and legs are the four legs of an animal.
 */
export const WEAR = {
  /** Its own colour. */
  plain: 0,
  shirt: 1,
  skin: 2,
  hair: 3,
  trousers: 4,
  /** Only on some. */
  hat: 5,
  skirt: 6,
  longHair: 7,
  /** The rubber ring: only in the water. */
  ring: 8,
} as const;

const SHOULDER = 0.7;
/** How high the ring sits: the water comes up to here. */
export const WAIST = 0.44;
const WHITE = 0xffffff;

export function person(): BufferGeometry {
  const wear: number[] = [];
  const b = new Beast();
  let done = 0;
  /** All that was added since the last time is of this. */
  const is = (what: number): void => {
    const n = b.count;
    for (; done < n; done += 1) wear.push(what);
  };

  [-1, 1].forEach((s, i) => {
    b.of(1 + i, [s * 0.075, 0.36, 0]);
    b.block(WHITE, [s * 0.075, 0.21, 0], [0.115, 0.32, 0.13]);
    is(WEAR.trousers);
    b.block(0x2c221d, [s * 0.075, 0.035, 0.025], [0.125, 0.07, 0.19]);
    is(WEAR.plain);
  });
  [-1, 1].forEach((s, i) => {
    b.of(3 + i, [s * 0.17, SHOULDER, 0]);
    b.block(WHITE, [s * 0.195, SHOULDER - 0.11, 0], [0.09, 0.24, 0.1]);
    is(WEAR.shirt);
    b.lump(WHITE, [s * 0.2, SHOULDER - 0.27, 0], [0.05, 0.065, 0.052]);
    is(WEAR.skin);
  });
  b.of(0);
  b.lump(WHITE, [0, 0.56, 0], [0.175, 0.235, 0.125], [0, 0, 0], 2);
  is(WEAR.shirt);
  b.lump(WHITE, [0, 0.37, 0], [0.21, 0.17, 0.18], [0, 0, 0], 2);
  is(WEAR.skirt);
  // Eight sausages in a row, every other one red.
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    b.lump(
      i % 2 ? 0xe8452f : 0xf6efe2,
      [Math.sin(a) * 0.27, WAIST, Math.cos(a) * 0.27],
      [0.115, 0.095, 0.1],
      [0, a, 0],
      1
    );
  }
  is(WEAR.ring);
  b.of(5, [0, 0.76, 0]);
  b.lump(WHITE, [0, 0.92, 0.005], [0.148, 0.155, 0.145], [0, 0, 0], 2);
  is(WEAR.skin);
  b.lump(WHITE, [0, 0.98, -0.035], [0.162, 0.125, 0.15], [-0.35, 0, 0], 2);
  is(WEAR.hair);
  b.lump(WHITE, [0, 0.84, -0.1], [0.135, 0.17, 0.075], [0, 0, 0], 1);
  is(WEAR.longHair);
  b.lump(0xe9c877, [0, 1.02, -0.01], [0.27, 0.022, 0.27], [-0.08, 0, 0], 2);
  b.lump(0xe9c877, [0, 1.06, -0.01], [0.145, 0.11, 0.145], [-0.08, 0, 0], 2);
  is(WEAR.hat);
  for (const s of [-1, 1])
    b.lump(0x1a1412, [s * 0.055, 0.93, 0.138], [0.017, 0.024, 0.012]);
  is(WEAR.plain);

  const g = b.done();
  g.setAttribute("wear", new BufferAttribute(new Float32Array(wear), 1));
  return g;
}
