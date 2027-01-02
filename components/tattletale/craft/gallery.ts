/**
 * What hangs on Gran's walls: her old cases, her dog when he was small, and
 * one moustache. Small and far away most of the time, so each is one big
 * shape on one plain colour. Two sheets of nine.
 */

type G = CanvasRenderingContext2D;
type P = readonly [number, number];

const INK = "#3a211c";

const disc = (g: G, c: string, x: number, y: number, r: number, ry = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, 7);
  g.fill();
};
const line = (g: G, c: string, w: number, ...p: readonly P[]) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const path = (g: G, c: string, d: string) => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
const stroke = (g: G, c: string, w: number, d: string) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
};
const ground = (g: G, c: string, low?: string, at = 70) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 100, 100);
  if (!low) return;
  g.fillStyle = low;
  g.fillRect(0, at, 100, 100 - at);
};

/** Her, at any age: a bun, and spectacles. */
function granny(g: G, x: number, y: number, k: number, hair: string): void {
  disc(g, hair, x, y - 17 * k, 7 * k);
  disc(g, hair, x, y - 2 * k, 17 * k, 16 * k);
  disc(g, "#eab48e", x, y + 2 * k, 13 * k, 13.5 * k);
  path(
    g,
    hair,
    `M${x - 14 * k} ${y - 2 * k}Q${x} ${y - 20 * k} ${x + 14 * k} ${y - 2 * k}Q${x} ${y - 9 * k} ${x - 14 * k} ${y - 2 * k}`
  );
  for (const s of [-1, 1]) {
    disc(g, "#fff6e4", x + s * 6 * k, y + k, 5.4 * k);
    g.strokeStyle = "#b8862f";
    g.lineWidth = 1.7 * k;
    g.stroke();
    disc(g, INK, x + s * 5.4 * k, y + k, 2 * k);
  }
  stroke(
    g,
    INK,
    1.5 * k,
    `M${x - 4 * k} ${y + 9.5 * k}Q${x} ${y + 12 * k} ${x + 4 * k} ${y + 9.5 * k}`
  );
}

/** Biscuit: two brown ears and a great deal of nose. */
function biscuit(g: G, x: number, y: number, k: number): void {
  disc(g, "#d6924c", x, y, 15 * k, 14 * k);
  disc(g, "#f8e6c6", x, y + 6 * k, 9 * k, 7.5 * k);
  disc(g, "#f8e6c6", x, y - 7 * k, 2.6 * k, 7 * k);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(x + s * 14 * k, y - 4 * k);
    g.rotate(s * -0.32);
    disc(g, "#8f5228", 0, 5 * k, 5.6 * k, 12 * k);
    g.restore();
    disc(g, INK, x + s * 5.4 * k, y - 2.5 * k, 2.3 * k);
    disc(g, "#fff", x + s * 5.4 * k + 0.7 * k, y - 3.3 * k, 0.8 * k);
  }
  disc(g, INK, x, y + 3.4 * k, 3.6 * k, 2.6 * k);
}

const glass = (g: G, x: number, y: number, r: number, turn = 0.8) => {
  line(
    g,
    "#6e3b24",
    r * 0.36,
    [x + Math.cos(turn) * r, y + Math.sin(turn) * r],
    [x + Math.cos(turn) * r * 2.3, y + Math.sin(turn) * r * 2.3]
  );
  disc(g, "rgba(214,238,240,.55)", x, y, r);
  g.strokeStyle = "#cfa14e";
  g.lineWidth = r * 0.24;
  g.stroke();
};

const DRAW = {
  /** Gran at twenty, on the case already. */
  young(g: G) {
    ground(g, "#4f7f86");
    disc(g, "#6f9a9c", 50, 46, 36);
    path(g, "#8a3f63", "M18 100Q22 70 50 68Q78 70 82 100Z");
    granny(g, 48, 44, 1.35, "#7a3f26");
    glass(g, 74, 66, 10, 1.1);
  },
  /** Biscuit, the day he came. */
  puppy(g: G) {
    ground(g, "#c8563c");
    disc(g, "#dd7350", 50, 50, 38);
    path(g, "#d6924c", "M30 100Q30 70 50 70Q70 70 70 100Z");
    path(g, "#f8e6c6", "M42 100Q42 78 50 77Q58 78 58 100Z");
    biscuit(g, 50, 46, 1.75);
    line(g, "#3f7f88", 5, [35, 71], [65, 71]);
    disc(g, "#f0c560", 50, 75, 4);
  },
  /** Grandpa. What there was to see of him. */
  moustache(g: G) {
    ground(g, "#ecdcba");
    disc(g, "#e2cda2", 50, 50, 42);
    path(
      g,
      "#4a2a1e",
      "M50 47C44 38 30 38 24 47C20 53 13 54 8 48C10 62 24 68 36 64C43 62 48 58 50 53C52 58 57 62 64 64C76 68 90 62 92 48C87 54 80 53 76 47C70 38 56 38 50 47Z"
    );
  },
  ship(g: G) {
    ground(g, "#e9c98a", "#2c6478", 66);
    disc(g, "#f6e6b4", 74, 28, 11);
    line(g, INK, 3, [50, 16], [50, 62]);
    path(g, "#fbf0d9", "M47 18Q20 38 24 56L47 56Z");
    path(g, "#d1432f", "M53 22Q76 40 74 56L53 56Z");
    path(g, "#7a3c24", "M18 60L82 60Q76 78 62 78L36 78Q24 78 18 60Z");
    stroke(
      g,
      "#8fc0c4",
      3.4,
      "M0 80Q12 74 25 80T50 80T75 80T100 80M-6 90Q8 84 20 90T45 90T70 90T95 90"
    );
  },
  /** The Case of the Muddy Foot. */
  foot(g: G) {
    ground(g, "#f0e2c0");
    g.save();
    g.translate(46, 52);
    g.rotate(0.24);
    path(
      g,
      "#a83c2c",
      "M-11-24C-3-30 12-24 11-8C11 0 5 5-3 5C-12 4-17-16-11-24Z"
    );
    path(g, "#a83c2c", "M-5 11C3 9 10 12 9 20C8 28-5 29-7 21C-8 16-8 12-5 11Z");
    g.restore();
    line(g, INK, 2.4, [80, 14], [80, 88]);
    for (let i = 0; i < 7; i += 1)
      line(g, INK, 2, [80, 14 + i * 12.3], [i % 2 ? 74 : 70, 14 + i * 12.3]);
  },
  /** First prize, and the pumpkin it was for. */
  pumpkin(g: G) {
    ground(g, "#8fb0a0", "#5b7d4c", 72);
    for (const [x, r] of [
      [24, 18],
      [66, 18],
      [34, 20],
      [56, 20],
      [45, 18],
    ])
      disc(
        g,
        x === 45 ? "#f08c34" : x % 4 ? "#d86a20" : "#e57a28",
        x,
        62,
        r,
        27
      );
    path(g, "#4b6b33", "M42 38Q40 26 50 22L53 27Q47 30 49 38Z");
    granny(g, 83, 46, 0.72, "#ece6dc");
    path(g, "#8a3f63", "M72 84Q72 58 83 57Q94 58 94 84Z");
    disc(g, "#d1432f", 45, 60, 9);
    disc(g, "#fbf0d9", 45, 60, 5.4);
    path(g, "#d1432f", "M40 66L37 82L42 78L45 84L47 68Z");
  },
  /** The Case of the Missing Button. */
  button(g: G) {
    ground(g, "#35506e");
    disc(g, "#e0a33c", 44, 46, 27);
    disc(g, "#f2c364", 44, 45, 20);
    for (const [x, y] of [
      [37, 38],
      [51, 38],
      [37, 52],
      [51, 52],
    ])
      disc(g, "#35506e", x, y, 4);
    stroke(g, "#d1432f", 3, "M37 38L51 52Q70 62 62 76T84 90");
  },
  /** Caught: striped jersey, mask, and a cake. */
  burglar(g: G) {
    ground(g, "#d8cbb0");
    for (let i = 0; i < 6; i += 1)
      line(g, "rgba(58,33,28,.28)", 1.6, [8, 12 + i * 14], [92, 12 + i * 14]);
    path(g, "#f4ead2", "M26 100Q26 68 50 67Q74 68 74 100Z");
    for (const y of [76, 86, 96]) line(g, INK, 5, [27, y], [73, y]);
    disc(g, "#eab48e", 50, 46, 19, 20);
    path(g, INK, "M30 40Q50 20 70 40L70 33Q50 8 30 33Z");
    path(
      g,
      INK,
      "M30 40Q40 36 50 41Q60 36 70 40Q70 52 60 51Q53 50 50 46Q47 50 40 51Q30 52 30 40Z"
    );
    for (const x of [41, 59]) disc(g, "#fff", x, 44.5, 3.2);
    stroke(g, INK, 2, "M43 58Q50 55 57 58");
  },
  /** Somebody hiding as a lamp. Nobody has ever said anything about it. */
  lamp(g: G) {
    ground(g, "#7c2f46", "#54202f", 82);
    disc(g, "rgba(255,200,110,.35)", 50, 36, 38);
    path(g, "#f6c566", "M36 14L64 14L78 48L22 48Z");
    path(g, "#e39a3c", "M22 44L78 44L79 50L21 50Z");
    path(g, "#e9a93e", "M40 50L60 50L62 72L38 72Z");
    line(g, "#fbf0d9", 3, [39, 57], [61, 57]);
    line(g, "#fbf0d9", 3, [38.5, 65], [61.5, 65]);
    line(g, "#35506e", 6.5, [44, 72], [44, 84]);
    line(g, "#35506e", 6.5, [56, 72], [56, 84]);
    disc(g, INK, 41, 87, 7, 4);
    disc(g, INK, 59, 87, 7, 4);
  },
  /** The good teapot, as a lady of the court. */
  teapot(g: G) {
    ground(g, "#2f4a3c");
    disc(g, "#3f6350", 50, 48, 38);
    stroke(g, "#fbf0d9", 9, "M24 42Q8 46 20 62Q26 68 34 66");
    path(g, "#fbf0d9", "M70 58Q82 54 82 38L92 36Q92 62 72 70Z");
    disc(g, "#fbf0d9", 50, 54, 25, 21);
    disc(g, "#d1432f", 50, 54, 9);
    disc(g, "#f0c560", 50, 54, 3.5);
    path(g, "#fbf0d9", "M36 36Q50 24 64 36Z");
    disc(g, "#d1432f", 50, 27, 4);
    for (let i = 0; i < 7; i += 1) disc(g, "#f6ead0", 26 + i * 8, 80, 6.5);
  },
  duck(g: G) {
    ground(g, "#5f93a4", "#3f7488", 74);
    path(
      g,
      "#f2b83c",
      "M22 62Q18 84 48 84Q82 84 84 58Q74 66 60 58Q62 50 62 42L40 40Q40 56 22 62Z"
    );
    disc(g, "#f6c44e", 48, 38, 16);
    path(g, "#e06a2a", "M33 38L16 42L33 47Z");
    disc(g, INK, 43, 35, 2.8);
    path(g, "#231a26", "M32 25L66 25L66 20L60 20L60 4L39 4L39 20L32 20Z");
    line(g, "#d1432f", 4, [39, 17], [60, 17]);
  },
  /** Somebody's favourite, from memory. */
  pear(g: G) {
    ground(g, "#d9a45a", "#8a4a2c", 74);
    disc(g, "rgba(40,16,10,.35)", 54, 80, 26, 5);
    path(
      g,
      "#9fae42",
      "M50 20C60 22 58 38 64 48C76 64 68 82 50 82C32 82 24 64 36 48C42 38 40 22 50 20Z"
    );
    path(
      g,
      "#f6ecc8",
      "M70 44C60 46 58 54 62 60C56 62 58 70 66 72C72 66 74 56 70 44Z"
    );
    line(g, INK, 3.4, [50, 22], [54, 9]);
    path(g, "#4f7a3c", "M54 13Q66 4 76 12Q66 20 54 13Z");
  },
  /** By somebody of four: Gran, all spectacles. */
  crayon(g: G) {
    ground(g, "#f6f0e0", "#a5cf7a", 84);
    disc(g, "#ffd24a", 86, 14, 12);
    for (let i = 0; i < 5; i += 1)
      line(g, "#ffd24a", 2.4, [72 - i * 2, 10 + i * 6], [64 - i, 10 + i * 9]);
    stroke(g, "#8a3f9c", 5, "M44 54L30 86L60 86Z");
    stroke(g, "#8a3f9c", 4, "M42 60L18 54M47 60L70 50");
    stroke(
      g,
      "#e06a2a",
      3.5,
      "M28 36A17 17 0 1 0 62 36A17 17 0 1 0 28 36M39 14A6 6 0 1 0 51 14A6 6 0 1 0 39 14"
    );
    stroke(
      g,
      "#2f6fb0",
      3.6,
      "M28 36A8 8 0 1 0 44 36A8 8 0 1 0 28 36M46 36A8 8 0 1 0 62 36A8 8 0 1 0 46 36"
    );
    stroke(g, "#d1432f", 3, "M38 47Q45 53 52 47");
  },
  /** By the same. Biscuit, in space. */
  rocket(g: G) {
    ground(g, "#25356a");
    for (const [x, y] of [
      [14, 18],
      [80, 24],
      [22, 66],
      [88, 62],
      [70, 88],
      [36, 8],
    ])
      disc(g, "#ffe08a", x, y, 2.8);
    g.save();
    g.translate(50, 48);
    g.rotate(0.35);
    path(g, "#ffb43c", "M-9 30L0 52L9 30Z");
    path(g, "#d1432f", "M-14 12L-26 34L-10 30ZM14 12L26 34L10 30Z");
    path(g, "#f4ead8", "M0-40Q20-14 14 32L-14 32Q-20-14 0-40Z");
    disc(g, "#5f93a4", 0, 0, 11);
    biscuit(g, 0, 1, 0.55);
    g.restore();
  },
  /** For a bathroom. */
  whale(g: G) {
    ground(g, "#f0dfb8", "#4f93a0", 62);
    path(
      g,
      "#2f5a78",
      "M12 62Q14 34 46 34Q74 34 80 56Q84 46 94 42Q92 52 96 60Q88 62 82 66Q70 82 42 80Q14 78 12 62Z"
    );
    path(g, "#dfeaea", "M13 64Q30 72 56 70Q46 80 36 80Q16 78 13 64Z");
    disc(g, "#fff", 30, 54, 3.8);
    disc(g, INK, 29, 54, 2);
    stroke(g, "#7fc0cc", 4, "M40 32Q40 18 30 14M40 32Q40 18 50 14");
    disc(g, "#f2b83c", 42, 28, 5);
    disc(g, "#f2b83c", 38, 23, 3.4);
  },
  lighthouse(g: G) {
    ground(g, "#23355e", "#17466a", 76);
    path(g, "rgba(255,214,120,.5)", "M56 26L100 8L100 44Z");
    path(g, "rgba(255,214,120,.5)", "M44 26L0 14L0 38Z");
    path(g, "#fbf0d9", "M42 32L58 32L63 80L37 80Z");
    path(
      g,
      "#d1432f",
      "M40.8 44L59.2 44L60.4 55L39.6 55ZM38.5 66L61.5 66L63 77L37 77Z"
    );
    path(g, "#ffd678", "M43 20L57 20L57 32L43 32Z");
    path(g, "#d1432f", "M40 20Q50 8 60 20Z");
    path(g, "#3a3f4c", "M14 84Q30 70 50 76Q74 70 90 86L90 100L14 100Z");
  },
  /** The sausages, and who was asked about them. */
  sausages(g: G) {
    ground(g, "#e6d2a4", "#a8683a", 78);
    biscuit(g, 34, 44, 1.45);
    path(g, "#d6924c", "M18 84Q18 62 34 62Q50 62 50 84Z");
    stroke(g, "#b5442c", 8.5, "M40 56Q50 66 60 58");
    stroke(g, "#b5442c", 8.5, "M64 58Q74 54 78 64");
    stroke(g, "#b5442c", 8.5, "M79 69Q82 80 92 78");
  },
  /** One eye open, as she sleeps. */
  eye(g: G) {
    ground(g, "#6b3f5c");
    path(g, "#fbf0d9", "M8 50Q50 12 92 50Q50 88 8 50Z");
    disc(g, "#4d8a84", 50, 50, 18);
    disc(g, "#1d1411", 50, 50, 9);
    disc(g, "#fff", 56, 43, 4);
    stroke(g, "#d3a44d", 5, "M8 50Q50 12 92 50Q50 88 8 50Z");
  },
} satisfies Record<string, (g: G) => void>;

export type PictureName = keyof typeof DRAW;
const NAMES = Object.keys(DRAW) as PictureName[];
const SIDE = 3;
const EACH = SIDE * SIDE;
export const GALLERIES = Math.ceil(NAMES.length / EACH);

/** Which sheet it is on, and its top left corner there. */
export function pictureAt(name: PictureName): {
  sheet: number;
  u: number;
  v: number;
  size: number;
} {
  const i = NAMES.indexOf(name);
  const k = i % EACH;
  const size = 1 / SIDE;
  return {
    sheet: Math.floor(i / EACH),
    u: (k % SIDE) * size,
    v: Math.floor(k / SIDE) * size,
    size,
  };
}

export function drawGallery(g: G, sheet: number, wide: number): void {
  const k = wide / SIDE;
  NAMES.slice(sheet * EACH, (sheet + 1) * EACH).forEach((name, i) => {
    g.save();
    g.translate((i % SIDE) * k, Math.floor(i / SIDE) * k);
    g.beginPath();
    g.rect(0, 0, k, k);
    g.clip();
    g.scale(k / 100, k / 100);
    g.lineCap = "round";
    g.lineJoin = "round";
    DRAW[name](g);
    g.restore();
  });
}
