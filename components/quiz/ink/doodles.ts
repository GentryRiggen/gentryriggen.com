import type { Doodle } from "@/lib/quiz/doodles";

// Every drawing Dunno makes, in a box of 100 by 100: a line in his own pen, and
// under it a felt pen that never quite meets the line.

/** The three felt pens. */
export type Felt = "story" | "number" | "world";

export interface Strokes {
  line: string;
  /** What the felt pen fills. Left out, there is nothing to fill. */
  fill?: string;
  /** Lines too close together for the thick pen. */
  thin?: string;
  /** Solid dots: x, y and radius. */
  dots?: [number, number, number][];
  felt: Felt;
  /** How far the felt pen slips, where 4 is too much. */
  slip?: number;
}

/** A ring drawn by hand: `tall` over 1 makes it an egg. */
const ring = (x: number, y: number, r: number, tall = 1) => {
  const [up, down] = [r * 1.32 * tall, r * 1.34 * tall].map((n) =>
    Number(n.toFixed(1))
  );
  return `M${x - r} ${y} C${x - r} ${y - up} ${x + r} ${y - down} ${x + r} ${y} C${x + r} ${y + up} ${x - r} ${y + down} ${x - r} ${y - 1}`;
};

/** The usual kind: the same shape filled and outlined, and a bit more line. */
const both = (
  felt: Felt,
  shape: string,
  more = "",
  dots?: Strokes["dots"]
): Strokes => ({ felt, fill: shape, line: `${shape} ${more}`, dots });

const ROWS = [20, 50, 80]
  .flatMap((y) => [13, 37.5, 62, 86.5].map((x) => ring(x, y, 8)))
  .join(" ");

export const STROKES: Record<Doodle, Strokes> = {
  ant: both(
    "story",
    `${ring(22, 50, 13)} ${ring(47, 52, 11)} ${ring(77, 48, 18)}`,
    "M40 62 L32 80 M48 64 L50 82 M55 61 L67 79 M18 38 C16 28 10 24 5 25 M27 38 C28 28 32 23 38 23",
    [[18, 48, 3]]
  ),
  bang: both(
    "story",
    "M37 10 C38 4 62 4 63 10 L57 60 C56 65 44 65 43 60 Z M50 76 C39 76 39 94 50 94 C61 94 61 76 50 76 Z"
  ),
  bat: both(
    "world",
    "M50 34 L42 24 L40 38 C28 26 14 26 4 32 C10 40 11 48 9 58 C17 52 24 53 29 61 C34 55 39 56 43 63 C46 70 54 70 57 63 C61 56 66 55 71 61 C76 53 83 52 91 58 C89 48 90 40 96 32 C86 26 72 26 60 38 L58 24 Z",
    "",
    [
      [45, 46, 3],
      [55, 46, 3],
    ]
  ),
  bed: both(
    "number",
    "M8 52 L92 52 L92 74 L8 74 Z M14 52 C14 38 38 38 38 52 Z",
    "M8 22 L8 88 M92 42 L92 88 M44 52 C46 60 42 66 44 74"
  ),
  bee: both(
    "story",
    "M20 58 C20 38 44 32 62 38 C80 42 86 54 80 64 C72 80 24 80 20 58 Z",
    "M42 36 C40 48 40 62 43 76 M58 37 C56 50 56 62 59 76 M46 34 C32 26 34 8 46 10 C54 12 54 24 50 34 M56 35 C58 20 70 10 77 17 C82 24 70 34 62 37 M82 58 L92 56",
    [[30, 54, 3.4]]
  ),
  blocks: {
    felt: "number",
    fill: "M14 8 L36 8 L36 92 L14 92 Z M54 68 L78 68 L78 92 L54 92 Z M54 38 L78 38 L78 61 L54 61 Z",
    line: "M14 8 L36 9 L35 92 L14 91 Z M54 68 L78 69 L78 92 L55 91 Z M54 38 L78 38 L77 61 L55 61 Z",
    thin: "M14 16.4 L36 17 M14 25 L36 25 M14 33 L35 33.4 M14 41.6 L36 41.6 M14 50 L35 50 M14 58.4 L36 58 M14 66.6 L35 67 M14 75 L36 75 M14 83.4 L35 83.4",
  },
  boat: {
    felt: "story",
    fill: "M10 64 L90 64 C84 84 72 88 50 88 C28 88 16 84 10 64 Z M46 54 L46 8 L16 54 Z",
    line: "M10 64 C36 66 64 63 90 64 C84 84 72 88 50 88 C28 88 16 84 10 64 Z M46 55 C47 40 45 24 46 8 L16 54 L46 55 M55 54 L55 20 L80 54 Z",
  },
  bone: both(
    "story",
    "M28.4 46.1 C14.4 35.2 1.2 52.9 15.6 60.6 C6.6 74.2 25.5 83.9 33.5 66.5 C46.6 61.2 59 61.2 72.3 56.8 C87.6 68.5 99.7 51 85.4 43.2 C94.4 29.7 75.5 19.9 67.2 36.4 C54.1 41.8 41.8 41.7 28.4 46.1 Z"
  ),
  book: both(
    "world",
    "M50 29 C38 18 22 17 8 21 L9 77 C22 73 38 74 50 84 C62 74 78 73 92 77 L91 21 C78 17 62 18 50 29 Z",
    "M50 29 L50 83 M19 37 C26 35 33 36 40 40 M19 51 C26 49 33 50 40 54 M60 40 C67 36 74 35 81 37 M60 54 C67 50 74 49 81 51"
  ),
  bug: both(
    "story",
    "M18 64 C18 30 82 30 82 64 C82 86 18 86 18 64 Z",
    "M50 38 L50 80 M30 44 C28 26 40 20 50 20 C60 20 72 26 70 44 M40 20 L34 9 M60 20 L66 9 M18 58 L6 52 M20 72 L9 80 M82 58 L94 52 M80 72 L91 80",
    [
      [35, 58, 5],
      [65, 58, 5],
      [38, 72, 4],
      [62, 72, 4],
    ]
  ),
  bus: both(
    "story",
    "M6 24 C6 18 10 16 16 16 L84 16 C92 16 94 24 94 32 L94 72 L6 72 Z",
    "M6 48 L94 48 M28 16 L28 48 M50 16 L50 48 M72 16 L72 48 M37 74 C37 88 17 88 17 74 C17 60 37 60 37 74 M83 74 C83 88 63 88 63 74 C63 60 83 60 83 74",
    [
      [27, 74, 4],
      [73, 74, 4],
    ]
  ),
  cake: both(
    "story",
    "M10 52 C10 44 90 44 90 52 L90 86 L10 86 Z",
    "M10 60 C18 72 24 56 34 64 C42 72 50 56 60 66 C68 74 76 58 90 62 M30 46 L30 28 M50 45 L50 26 M70 46 L70 28 M30 20 L30 15 M50 18 L50 12 M70 20 L70 15"
  ),
  clock: both(
    "number",
    ring(50, 50, 40),
    "M50 26 L50 52 L67 60 M50 11 L50 17 M89 50 L83 50 M50 89 L50 83 M11 50 L17 50"
  ),
  crab: both(
    "story",
    "M22 58 C22 38 78 38 78 58 C78 80 22 80 22 58 Z",
    "M40 42 L38 30 M60 42 L62 30 M24 50 C12 48 8 40 10 30 M76 50 C88 48 92 40 90 30 M10 30 C0 24 6 10 16 14 L12 22 L22 22 C22 30 16 32 10 30 M90 30 C100 24 94 10 84 14 L88 22 L78 22 C78 30 84 32 90 30 M28 72 L16 82 M36 76 L28 90 M72 72 L84 82 M64 76 L72 90 M42 62 C46 67 54 67 58 62",
    [
      [38, 28, 4.5],
      [62, 28, 4.5],
    ]
  ),
  drop: both(
    "number",
    "M50 8 C66 34 80 48 78 66 C76 98 24 98 22 66 C20 48 36 34 50 8 Z",
    "M36 66 C36 76 42 82 50 83"
  ),
  egg: both(
    "world",
    "M50 10 C70 10 82 42 80 60 C78 98 22 98 20 60 C18 42 30 10 50 10 Z",
    "M20 56 L32 46 L42 58 L52 46 L62 58 L71 47 L80 56"
  ),
  fish: both(
    "number",
    "M8 50 C22 24 56 22 74 46 L94 28 C90 42 90 58 94 72 L74 54 C56 78 22 76 8 50 Z",
    "M40 36 C46 44 46 56 40 64 M54 44 C58 48 58 52 54 57",
    [[25, 46, 3.6]]
  ),
  frame: {
    felt: "number",
    fill: "M6 28 L94 28 L94 74 L6 74 Z",
    line: "M6 28 L94 27 L94 74 L6 73 Z M6 50 L94 51 M24 28 L23 74 M41 28 L41 74 M59 27 L58 74 M76 28 L77 74",
    dots: [
      [15, 39, 5],
      [32, 39, 5],
      [50, 39, 5],
      [67, 39, 5],
      [85, 39, 5],
      [15, 62, 5],
      [32, 62, 5],
    ],
  },
  house: both(
    "story",
    "M16 46 L84 46 L84 90 L16 90 Z M6 48 L50 10 L94 48 Z",
    "M42 90 L42 66 C42 58 58 58 58 66 L58 90 M66 56 L76 56 L76 68 L66 68 Z M70 26 L70 12 L80 12 L80 34"
  ),
  kite: both(
    "number",
    "M56 4 L86 36 L44 70 L26 24 Z",
    "M56 4 L44 70 M26 24 L86 36 M44 70 C38 80 28 74 24 84 C22 92 12 92 8 88 M34 72 L26 70 M37 80 L31 86"
  ),
  letter: both(
    "world",
    "M8 24 L92 24 L92 80 L8 80 Z",
    "M8 25 C22 40 36 50 50 55 C64 50 78 40 92 25 M8 79 L38 50 M92 79 L62 50"
  ),
  moon: both(
    "number",
    "M62 10 C32 12 16 40 27 65 C38 88 67 93 86 74 C60 77 44 58 46 38 C47 26 53 16 62 10 Z",
    "M76 22 L76 34 M70 28 L82 28 M88 46 L88 54 M84 50 L92 50"
  ),
  mop: both(
    "number",
    "M28 62 C28 52 72 52 72 62 L82 90 C74 94 68 86 62 91 C56 95 52 86 46 91 C40 95 34 86 18 90 Z",
    "M50 54 L58 5 M38 66 L32 84 M50 66 L50 84 M62 66 L68 84"
  ),
  paw: both(
    "story",
    `M50 50 C66 50 80 66 76 80 C72 92 60 86 50 86 C40 86 28 92 24 80 C20 66 34 50 50 50 Z ${ring(16, 46, 9, 1.2)} ${ring(37, 26, 9.5, 1.3)} ${ring(63, 26, 9.5, 1.3)} ${ring(84, 46, 9, 1.2)}`
  ),
  pie: {
    felt: "story",
    fill: "M50 50 L50 10 A40 40 0 1 0 90 50 Z",
    line: `${ring(50, 50, 40)} M50 10 L50 90 M10 51 L90 49`,
  },
  plane: both(
    "number",
    "M6 54 C10 44 24 42 40 42 L78 42 L88 22 L96 22 L93 50 C92 58 84 62 74 62 L24 62 C14 62 8 60 6 54 Z",
    "M38 52 L66 52 L46 86 L36 86 Z M44 42 L36 24 L44 24 L60 42",
    [[20, 51, 3.4]]
  ),
  robot: both(
    "world",
    "M18 30 L82 30 L82 74 L18 74 Z",
    "M50 30 L50 14 M34 74 L34 90 L24 90 M66 74 L66 90 L76 90 M18 46 L8 46 L8 60 M82 46 L92 46 L92 60 M34 61 L66 61",
    [
      [50, 11, 5],
      [36, 47, 6],
      [64, 47, 6],
    ]
  ),
  rows: { ...both("number", ROWS), slip: 2.2 },
  sled: both(
    "story",
    "M10 46 L78 46 L78 56 L10 56 Z",
    "M22 56 L22 74 M64 56 L64 74 M6 75 L78 75 C94 75 98 58 86 52 M12 46 C10 36 14 30 22 30 L52 30 C58 34 58 40 58 46"
  ),
  snow: {
    felt: "number",
    line: "M50 6 L50 94 M12 28 L88 72 M88 28 L12 72 M38 14 L50 26 L62 14 M38 86 L50 74 L62 86 M12 43 L27 37 L25 20 M88 57 L73 63 L75 80 M88 43 L73 37 L75 20 M12 57 L27 63 L25 80",
  },
  spider: both(
    "world",
    ring(50, 62, 20),
    "M50 41 L50 4 M34 50 C24 46 20 38 20 28 M31 60 C20 58 12 52 8 42 M31 68 C20 70 13 76 10 86 M37 78 C31 84 28 90 28 96 M66 50 C76 46 80 38 80 28 M69 60 C80 58 88 52 92 42 M69 68 C80 70 87 76 90 86 M63 78 C69 84 72 90 72 96",
    [
      [43, 59, 3.6],
      [57, 59, 3.6],
    ]
  ),
  star: both(
    "story",
    "M50 6 L62 37 L95 39 L69 59 L78 92 L50 73 L22 92 L31 59 L5 39 L38 37 Z"
  ),
  sun: both(
    "story",
    ring(50, 50, 22),
    "M50 16 L50 5 M50 84 L50 95 M16 50 L5 50 M84 50 L95 50 M26 26 L18 18 M74 26 L82 18 M26 74 L18 82 M74 74 L82 82"
  ),
  whale: both(
    "number",
    "M6 58 C6 36 36 28 58 38 C70 44 76 52 84 46 C80 38 78 32 80 22 C86 24 89 27 90 32 C92 27 96 24 101 24 C101 36 97 44 92 50 C88 72 66 82 42 80 C20 78 6 72 6 58 Z",
    "M10 66 C24 73 40 72 52 66 M34 27 C34 16 27 12 21 15 M34 27 C34 16 42 11 48 14",
    [[24, 55, 3.6]]
  ),
};

/** Not something he knows: what stands in for a drawing until there is one. */
/** What stands for a room of the boat, where none of the others will do. */
export type RoomDrawing =
  "letters" | "horn" | "glass" | "target" | "sprout" | "globe";

export const ROOM_STROKES: Record<RoomDrawing, Strokes> = {
  letters: both(
    "story",
    "M6 14 L94 12 L93 88 L7 89 Z",
    "M20 74 L36 28 L52 74 M26 58 L46 58 M80 48 C72 38 58 48 60 62 C62 78 78 76 80 64 M80 46 L81 75"
  ),
  horn: both(
    "story",
    "M10 40 L38 38 L76 14 L76 82 L38 60 L10 58 Z",
    "M22 60 L28 86 L42 84 L37 61 M86 34 C93 42 93 55 86 63"
  ),
  glass: both(
    "story",
    ring(42, 40, 28),
    "M63 61 L89 89 M67 58 L92 83 M30 34 C33 28 38 26 43 26"
  ),
  target: both(
    "story",
    ring(46, 54, 38),
    `${ring(46, 54, 20)} M46 54 L82 18 M82 18 L80 6 M82 18 L94 20`,
    [[46, 54, 5]]
  ),
  sprout: {
    felt: "world",
    fill: "M50 46 C30 48 16 36 14 16 C36 14 50 26 50 46 Z M50 54 C52 36 66 24 88 26 C86 46 70 56 50 54 Z",
    line: "M50 68 C51 60 49 54 50 46 C30 48 16 36 14 16 C36 14 50 26 50 46 M50 54 C52 36 66 24 88 26 C86 46 70 56 50 54 M28 68 L72 68 L67 93 L33 93 Z",
  },
  globe: both(
    "world",
    ring(46, 42, 31),
    "M72 12 C98 34 88 72 52 80 M52 80 L51 91 M32 92 C44 89 58 89 72 92 M24 34 C32 28 36 40 44 36 C52 32 44 24 50 13 M30 68 C32 56 44 60 50 52 C58 48 64 54 76 48"
  ),
};

export const ASK: Strokes = {
  felt: "story",
  line: "M34 34 C34 8 70 8 70 34 C70 52 51 50 51 68",
  dots: [[51, 85, 6]],
};
