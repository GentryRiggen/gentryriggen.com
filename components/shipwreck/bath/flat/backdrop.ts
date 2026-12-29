import type { Goo } from "@/lib/shipwreck/bath/goo";
import { TUB } from "@/lib/shipwreck/bath/tub";

/** The 2D bathroom behind everything: drawn once, in chunky pixels. */

/** What the pictures cover (cm), about the tub's middle at the full top. */
export const WALL = { left: -90, right: 90, top: 74, bottom: -60 } as const;
/** The tub's rim over the full top (cm). */
export const RIM = TUB.rim;

const TILES = ["#bfeeee", "#b2e8ea", "#c9f3f1", "#bfeeee", "#aee4e8"];
const FANCY = ["#ffd9a0", "#ffc2c7", "#a5dcf5"];

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function blank(px: number): {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  /** A box in cm: its left and top, its size. */
  box: (x: number, y: number, w: number, h: number, color: string) => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((WALL.right - WALL.left) * px);
  canvas.height = Math.ceil((WALL.top - WALL.bottom) * px);
  const g = canvas.getContext("2d")!;
  return {
    canvas,
    g,
    box: (x, y, w, h, color) => {
      g.fillStyle = color;
      const l = Math.round((x - WALL.left) * px);
      const t = Math.round((WALL.top - y) * px);
      g.fillRect(
        l,
        t,
        Math.max(1, Math.round((x + w - WALL.left) * px) - l),
        Math.max(1, Math.round((WALL.top - y + h) * px) - t)
      );
    },
  };
}

/** The tiles, the porthole and a shelf. Drifts slower than the tub. */
export function drawWall(px: number): HTMLCanvasElement {
  const { canvas, g, box } = blank(px);
  const random = seeded(77);
  const size = 7.5;
  for (let x = WALL.left; x < WALL.right; x += size)
    for (let y = WALL.top; y > WALL.bottom; y -= size) {
      const r = random();
      const list = r < 0.1 ? FANCY : TILES;
      box(x, y, size, size, "#8fd0d6");
      const c = list[Math.floor(random() * list.length)];
      box(x, y, size - 0.35, size - 0.35, c);
      // A glint in each one's corner.
      box(x + 0.6, y - 0.6, 1.4, 0.4, "#ffffffb0");
      box(x + 0.6, y - 0.6, 0.4, 1.2, "#ffffffb0");
    }
  // The porthole, with a sea and a little ship in it.
  const disc = (cx: number, cy: number, r: number, color: string) => {
    for (let y = -r; y <= r; y += 1 / px)
      box(
        cx - Math.sqrt(Math.max(0, r * r - y * y)),
        cy + y,
        2 * Math.sqrt(Math.max(0, r * r - y * y)),
        1 / px,
        color
      );
  };
  const [wx, wy] = [20, 34];
  disc(wx, wy, 10.4, "#7a4d10");
  disc(wx, wy, 9.9, "#e0a040");
  disc(wx, wy, 8.2, "#7a4d10");
  disc(wx, wy, 7.7, "#8fdcff");
  g.save();
  g.globalCompositeOperation = "source-atop";
  for (let y = 0; y < 7.6; y += 1 / px) {
    const half = Math.sqrt(7.7 * 7.7 - (y + 0.4) ** 2);
    box(
      wx - half,
      wy - 0.4 - y,
      half * 2,
      1 / px,
      y < 1.4 ? "#4fb4e8" : y < 3.6 ? "#2f8fd0" : "#2174b4"
    );
  }
  box(wx - 4, wy + 0.8, 7, 1.4, "#22304e");
  box(wx - 2.6, wy + 2, 4, 1.2, "#ffffff");
  box(wx - 1.6, wy + 3.6, 1, 1.7, "#f26a3a");
  box(wx + 0.2, wy + 3.6, 1, 1.7, "#f26a3a");
  box(wx - 5, wy + 5.6, 3, 0.9, "#ffffff");
  g.restore();
  // Bottles on a shelf.
  box(-46, 25, 27, 1.4, "#22304e");
  box(-46, 25.3, 27, 1.2, "#ffffff");
  const bottles = [
    ["#ff6b5e", "#ffffff"],
    ["#8a5cf0", "#ffd24a"],
    ["#1fae8a", "#ffffff"],
    ["#ffb02e", "#e4252c"],
  ];
  bottles.forEach(([body, cap], i) => {
    const x = -44 + i * 6.3;
    box(x - 0.2, 36.2, 4.4, 10.9, "#22304e");
    box(x, 36, 4, 10.7, body);
    box(x + 1, 38.2, 2, 2.2, cap);
    box(x + 0.6, 32.5, 2.8, 3.4, "#ffffffd0");
    box(x + 0.4, 35.4, 0.6, 9, "#ffffff70");
  });
  return canvas;
}

/** Half the tub's inside at `y` (cm over the full top). */
export function insideHalf(y: number): number {
  const deep = -y / TUB.depth;
  if (deep <= 0) return TUB.halfL;
  // Its corners are round.
  const u = Math.min(1, deep);
  return TUB.halfL - 9 * u ** 5 - 3 * u;
}

/** The tub, cut open from end to end: its far inside, ends, floor, feet. */
export function drawTub(px: number): HTMLCanvasElement {
  const { canvas, box } = blank(px);
  const row = 1 / px;
  const lip = 4;
  const INK = "#22304e";
  // Its feet, on the bathroom floor.
  box(WALL.left, -44, 180, 20, "#e3b78c");
  for (let x = WALL.left; x < WALL.right; x += 15)
    box(x, -44, 0.4, 20, "#c99a6d");
  box(WALL.left, -44, 180, 0.7, "#b98457");
  for (const s of [-1, 1]) {
    box(s * 40 - 4.4, -33, 8.8, 11.6, INK);
    box(s * 40 - 4, -33, 8, 11.2, "#e0a040");
    box(s * 40 - 3, -34, 1.6, 9, "#ffd98a");
  }
  for (let y = RIM; y > -TUB.depth - 4.6; y -= row) {
    const half = insideHalf(Math.min(0, y));
    const isFloor = y < -TUB.depth;
    const out = isFloor
      ? insideHalf(-TUB.depth) + 3 - (y + TUB.depth) * -0.9
      : half + 3.2;
    box(-out - 0.5, y, out * 2 + 1, row, INK);
    box(-out, y, out * 2, row, "#fbfaf4");
    box(-out + 0.4, y, 0.7, row, "#ffffff");
    box(out - 1.4, y, 1.4, row, "#d8d9d6");
    if (isFloor) continue;
    // The far side, in the shade of the rim.
    const down = (RIM - y) / (RIM + TUB.depth);
    const shade = down < 0.08 ? "#dcdfdc" : down < 0.3 ? "#efefe9" : "#f6f5ef";
    box(-half, y, half * 2, row, INK);
    box(-half + 0.4, y, half * 2 - 0.8, row, shade);
  }
  box(-TUB.halfL - lip - 0.5, -TUB.depth - 4.2, 0, 0, INK);
  // The far rim, all along.
  box(-TUB.halfL, RIM + 1.9, TUB.halfL * 2, 2.6, INK);
  box(-TUB.halfL, RIM + 1.5, TUB.halfL * 2, 1.9, "#ffffff");
  box(-TUB.halfL, RIM + 0.4, TUB.halfL * 2, 0.8, "#e3e6e4");
  for (const s of [-1, 1]) {
    const x = s > 0 ? TUB.halfL - 0.6 : -TUB.halfL - lip;
    box(x - 0.5, RIM + 2.2, lip + 1.6, 4.2, INK);
    box(x, RIM + 1.7, lip + 0.6, 3.2, "#ffffff");
    box(x, RIM - 0.7, lip + 0.6, 0.8, "#dfe2e0");
  }
  // The drain, where the plug sits.
  box(-38.5, -TUB.depth + 0.5, 7, 0.9, INK);
  return canvas;
}

/** What floats on each: suds, or something odder. */
export function drawFloaters(goo: Goo, px: number): HTMLCanvasElement[] {
  const make = (w: number, h: number, paint: (b: Dab) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w * px) + 2;
    canvas.height = Math.ceil(h * px) + 2;
    const g = canvas.getContext("2d")!;
    const dot: Dab = (cx, cy, rx, ry, color) => {
      g.fillStyle = color;
      for (let y = Math.floor((cy - ry) * px); y <= (cy + ry) * px; y += 1) {
        const u = (y / px - cy) / ry;
        if (Math.abs(u) > 1) continue;
        const half = rx * Math.sqrt(1 - u * u) * px;
        g.fillRect(
          Math.round(cx * px - half) + 1,
          y + 1,
          Math.max(1, Math.round(half * 2)),
          1
        );
      }
    };
    paint(dot);
    return canvas;
  };
  const ball = (r: number, dark: string, mid: string, light: string) =>
    make(r * 2, r * 2, (dot) => {
      dot(r, r, r, r, dark);
      dot(r, r * 0.96, r * 0.88, r * 0.86, mid);
      dot(r * 0.7, r * 0.62, r * 0.32, r * 0.26, light);
    });
  switch (goo.id) {
    case "slime":
      // Googly eyes.
      return [1.6, 1.2, 1.9].map((r, i) =>
        make(r * 2, r * 2, (dot) => {
          dot(r, r, r, r, "#22304e");
          dot(r, r, r * 0.86, r * 0.86, "#ffffff");
          const look = (i - 1) * 0.3;
          dot(r + look * r, r * 1.15, r * 0.46, r * 0.46, "#22304e");
          dot(r + look * r - r * 0.12, r, r * 0.16, r * 0.16, "#ffffff");
        })
      );
    case "lava":
      return [
        ball(2, "#3a1712", "#5c2a20", "#8a4632"),
        ball(1.4, "#3a1712", "#4a2019", "#7a3a2a"),
        ball(1.7, "#3a1712", "#5c2a20", "#ff9a3a"),
      ];
    case "choco":
      // Marshmallows.
      return [1.9, 1.5].map((r, i) =>
        make(r * 2.2, r * 2, (dot) => {
          const [mid, dark] = i
            ? ["#ffc9d6", "#d78a9e"]
            : ["#fffaf0", "#cdb9a4"];
          dot(r * 1.1, r * 1.2, r * 1.08, r * 0.8, dark);
          dot(r * 1.1, r, r * 1.05, r * 0.82, mid);
          dot(r * 0.85, r * 0.6, r * 0.5, r * 0.25, "#ffffff");
        })
      );
    default:
      return [
        ball(2, "#a8d4e6", "#f3fcff", "#ffffff"),
        ball(1.3, "#a8d4e6", "#eefaff", "#ffffff"),
        ball(1.7, "#a8d4e6", "#ffffff", "#ffffff"),
      ];
  }
}
type Dab = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
) => void;
