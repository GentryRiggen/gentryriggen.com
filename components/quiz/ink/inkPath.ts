// The one pen line that every box on the children's page is drawn with. Pure:
// the same box always comes out the same.

export interface Tail {
  side: "bottom" | "left" | "right";
  /** Where along that side, 0 to 1. */
  at: number;
  width: number;
  /** How far out it goes, and how far it leans along the side. */
  reach: number;
  lean: number;
  /** -1, 0 or 1: which way it curls. */
  bend?: number;
}

export interface InkBox {
  width: number;
  height: number;
  corner: number;
  /** How thick the line is: it stays inside the box. */
  pen: number;
  /** How unsteady the hand is, in pixels. */
  wobble?: number;
  tail?: Tail;
}

type Point = [number, number];

function randomFrom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (...points: Point[]) =>
  points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/** A box in one line: its corners differ a little, and its sides bow a little. */
export function inkPath({
  width,
  height,
  corner,
  pen,
  wobble = 2.2,
  tail,
}: InkBox): string {
  const random = randomFrom(Math.round(width) * 7 + Math.round(height) * 13);
  const slip = () => (random() - 0.5) * 2 * wobble;
  const edge = pen / 2 + 1;
  const [left, top] = [edge, edge];
  const [right, bottom] = [width - edge, height - edge];
  const long = tail?.side === "bottom" ? width : height;
  // A tail needs a bit of straight side to grow from.
  const room = tail ? Math.max(6, (long - tail.width - 14) / 2) : Infinity;
  const [tl, tr, br, bl] = [0, 1, 2, 3].map(() =>
    Math.min(corner * (0.78 + random() * 0.5), width / 2, height / 2, room)
  );

  const side = ([ax, ay]: Point, [bx, by]: Point) => {
    const [dx, dy] = [bx - ax, by - ay];
    const much = Math.min(1, (Math.abs(dx) + Math.abs(dy)) / 90);
    const near = (part: number): Point => [
      ax + dx * part + (dy ? slip() * much : 0),
      ay + dy * part + (dx ? slip() * much : 0),
    ];
    return ` C${at(near(0.3), near(0.7), [bx, by])}`;
  };
  const turn = ([ax, ay]: Point, [cx, cy]: Point, [bx, by]: Point) =>
    ` C${at(
      [ax + (cx - ax) * 0.6, ay + (cy - ay) * 0.6],
      [bx + (cx - bx) * 0.6, by + (cy - by) * 0.6],
      [bx, by]
    )}`;
  const horn = ([ax, ay]: Point, [tx, ty]: Point, [bx, by]: Point) => {
    const curl = (tail?.bend ?? 0) * 0.12;
    return ` Q${at(
      [(ax + tx) / 2 + curl * (ty - ay), (ay + ty) / 2],
      [tx, ty]
    )} Q${at([(bx + tx) / 2 + curl * (ty - by), (by + ty) / 2], [bx, by])}`;
  };
  /** One side, with the tail on it if it is that one. */
  const run = (which: Tail["side"] | "top", from: Point, to: Point) => {
    if (!tail || tail.side !== which) return side(from, to);
    const half = tail.width / 2;
    if (which === "bottom") {
      const middle = Math.min(
        right - br - half - 4,
        Math.max(left + bl + half + 4, left + (right - left) * tail.at)
      );
      const [a, b]: Point[] = [
        [middle + half, bottom],
        [middle - half, bottom],
      ];
      const tip: Point = [middle + tail.lean, bottom + tail.reach];
      return side(from, a) + horn(a, tip, b) + side(b, to);
    }
    const isLeft = which === "left";
    const x = isLeft ? left : right;
    const [above, below] = isLeft ? [tl, bl] : [tr, br];
    const middle = Math.min(
      bottom - below - half - 4,
      Math.max(top + above + half + 4, top + (bottom - top) * tail.at)
    );
    const down = isLeft ? -1 : 1;
    const a: Point = [x, middle - half * down];
    const b: Point = [x, middle + half * down];
    const tip: Point = [x + tail.reach * down, middle + tail.lean];
    return side(from, a) + horn(a, tip, b) + side(b, to);
  };

  return [
    `M${at([left + tl, top])}`,
    run("top", [left + tl, top], [right - tr, top]),
    turn([right - tr, top], [right, top], [right, top + tr]),
    run("right", [right, top + tr], [right, bottom - br]),
    turn([right, bottom - br], [right, bottom], [right - br, bottom]),
    run("bottom", [right - br, bottom], [left + bl, bottom]),
    turn([left + bl, bottom], [left, bottom], [left, bottom - bl]),
    run("left", [left, bottom - bl], [left, top + tl]),
    turn([left, top + tl], [left, top], [left + tl, top]),
    " Z",
  ].join("");
}
