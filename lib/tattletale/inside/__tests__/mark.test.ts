import { markOf, nameFor, YOU, type Shot } from "../mark";

/**
 * Small made-up photos. The real ones, in order of what a person would say,
 * are in docs/tattletale-inside-marks.md.
 */
const W = 96;
type Patch = {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color: [number, number, number];
};

function shot(
  ground: [number, number, number],
  patches: Patch[],
  whole: number
): Shot {
  const picture = new Uint8Array(W * W * 4);
  const whose = new Uint8Array(W * W * 4);
  for (let i = 0; i < W * W; i += 1) picture.set([...ground, 255], i * 4);
  for (const p of patches)
    for (let y = p.y; y < p.y + p.h; y += 1)
      for (let x = p.x; x < p.x + p.w; x += 1) {
        picture.set([...p.color, 255], (y * W + x) * 4);
        whose[(y * W + x) * 4] = p.id;
      }
  return { w: W, h: W, picture, whose, whole, wide: 0.1 };
}

const GREEN: [number, number, number] = [40, 90, 70];
const WHITE: [number, number, number] = [235, 230, 220];
const me = { id: YOU, x: 40, y: 40, w: 18, h: 18 };
const FITS = { all: 1, why: "none" as const };
const total = (s: Shot, fit = FITS) => markOf([s], fit).mark.total;

test("the nearer your color to what is round you, the better", () => {
  const near = shot(GREEN, [{ ...me, color: [48, 96, 74] }], 324);
  const some = shot(GREEN, [{ ...me, color: [90, 120, 90] }], 324);
  const far = shot(GREEN, [{ ...me, color: WHITE }], 324);
  expect(total(near)).toBeGreaterThan(total(some));
  expect(total(some)).toBeGreaterThan(total(far));
});

test("beside another just like it, a bright one is hardly noticed", () => {
  const alone = shot(GREEN, [{ ...me, color: WHITE }], 324);
  const twins = shot(
    GREEN,
    [
      { ...me, color: WHITE },
      { id: 4, x: 14, y: 40, w: 18, h: 18, color: WHITE },
    ],
    324
  );
  expect(total(twins)).toBeGreaterThan(total(alone) + 15);
});

test("half behind something is better, and out of sight isn't the best", () => {
  const all = shot(GREEN, [{ ...me, color: WHITE }], 324);
  const half = shot(GREEN, [{ ...me, w: 9, color: WHITE }], 324);
  const none = shot(GREEN, [], 324);
  expect(total(half)).toBeGreaterThan(total(all));
  expect(markOf([none], FITS).mark.name).toBe(4);
});

test("somewhere silly is worse however well it matches", () => {
  const s = shot(GREEN, [{ ...me, color: [48, 96, 74] }], 324);
  const silly = markOf([s], { all: 0.1, why: "ground" }).mark;
  expect(silly.total).toBeLessThan(total(s) - 30);
  expect(silly.why).toBe("ground");
});

test("every mark has a name", () => {
  expect([0, 31, 32, 50, 66, 82, 100].map(nameFor)).toEqual([
    1, 1, 2, 3, 4, 5, 5,
  ]);
});
