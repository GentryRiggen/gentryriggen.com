/** The boat's own lines, as a boatbuilder would chalk them on the floor. */

/** How far she goes, bow to stern, at her widest. */
export const BOAT = { bow: -1.72, stern: 19.62 };

/** Where the sea comes to on her side. */
export const CUT = { water: 0.62 };

type P2 = readonly [number, number];

/** Her ends, seen from the side: [how high, how far out from the cabins]. */
const BOW: readonly P2[] = [
  [-1.02, 3.1],
  [-0.8, 1.85],
  [-0.4, 0.92],
  [0.2, 0.2],
  [1, -0.42],
  [2, -0.96],
  [3, -1.36],
  [4, -1.64],
  [4.5, -1.74],
];
const STERN: readonly P2[] = [
  [-1.02, 15.4],
  [-0.8, 16.9],
  [-0.4, 17.75],
  [0.2, 18.35],
  [1, 18.84],
  [2, 19.2],
  [3, 19.44],
  [4, 19.58],
  [4.5, 19.62],
];

function along(line: readonly P2[], y: number): number {
  const n = line.length - 1;
  let i = 0;
  while (i < n - 1 && y > line[i + 1][0]) i += 1;
  const at = (k: number) => line[Math.max(0, Math.min(n, k))];
  const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const t = Math.max(0, Math.min(1, (y - p1[0]) / (p2[0] - p1[0])));
  const wide = p2[0] - p1[0];
  const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * wide;
  const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * wide;
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * p1[1] +
    (t3 - 2 * t2 + t) * m1 +
    (3 * t2 - 2 * t3) * p2[1] +
    (t3 - t2) * m2
  );
}

export const bowAt = (y: number): number => along(BOW, y);
export const sternAt = (y: number): number => along(STERN, y);

/** The top of her side: it climbs a little towards each end. */
export const sheer = (x: number): number => {
  const k = (x - 9.4) / 11;
  return 4.02 + Math.max(0, -k) ** 3 * 0.42 + Math.max(0, k) ** 3 * 0.16;
};
