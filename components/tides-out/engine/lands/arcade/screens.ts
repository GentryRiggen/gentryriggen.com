import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  Color,
  type Group,
} from "three";
import { CABINETS, DEAD } from "@/lib/tides-out/lands/arcade/place";
import { PLAN } from "@/lib/tides-out/lands/arcade/maze";
import { painted } from "../gear";
import { GLASS } from "./props";

/** What is on the cabinets' screens: a few squares, four pictures each. */
const W = 48;
const H = 40;
const FRAMES = 4;
type Px = (x: number, y: number, w: number, h: number, hue: string) => void;

const [RED, ORANGE, YELLOW, GREEN, CYAN, BLUE, VIOLET, PINK, WHITE] = [
  "#ff3b52",
  "#ff9a2e",
  "#ffd23a",
  "#46f08a",
  "#2fdcff",
  "#3f6cff",
  "#a06bff",
  "#ff4fa0",
  "#f4f8ff",
];

const frogs = (p: Px, f: number) => {
  p(0, 0, W, 7, "#1f8f4a");
  p(0, 34, W, 6, "#1f8f4a");
  for (let i = 0; i < 3; i += 1) {
    const y = 9 + i * 9;
    p(0, y - 1, W, 1, "#3a3f70");
    for (let k = 0; k < 3; k += 1) {
      const x = ((k * 17 + (i % 2 ? -f : f) * 4 + i * 5 + W) % (W + 8)) - 6;
      p(x, y + 1, 9, 5, [RED, BLUE, ORANGE][(i + k) % 3]);
      p(x + 3, y + 1, 4, 5, GREEN);
      p(x + 6, y + 2, 1, 1, WHITE);
      p(x + 6, y + 4, 1, 1, WHITE);
    }
  }
  p(21, 34 - (f % 2), 5, 4, WHITE);
  p(20, 1, 1, 6, WHITE);
  p(21, 1, 5, 3, PINK);
};
const snake = (p: Px, f: number) => {
  p(0, 0, W, 1, PINK);
  p(0, H - 1, W, 1, PINK);
  p(0, 0, 1, H, PINK);
  p(W - 1, 0, 1, H, PINK);
  const way: [number, number][] = [];
  for (let x = 6; x <= 36; x += 4) way.push([x, 30]);
  for (let y = 26; y >= 8; y -= 4) way.push([36, y]);
  for (let x = 32; x >= 12; x -= 4) way.push([x, 10]);
  way.push([12, 14], [12, 18], [16, 18], [20, 18], [24, 18]);
  const hues = [GREEN, CYAN, BLUE, VIOLET, PINK];
  way.slice(f, f + 17).forEach(([x, y], i) => p(x, y, 3, 3, hues[i % 5]));
  const [x, y] = way[f + 17] ?? way[way.length - 1];
  p(x - 1, y - 1, 5, 5, WHITE);
  if (f % 2) p(29, 21, 3, 3, YELLOW);
};
const space = (p: Px, f: number) => {
  const hues = [PINK, YELLOW, CYAN];
  for (let r = 0; r < 3; r += 1)
    for (let c = 0; c < 5; c += 1) {
      const x = 4 + c * 8 + (f < 2 ? f : 4 - f) * 2;
      const y = 3 + r * 8;
      p(x + 2, y, 1, 1, hues[r]);
      p(x + 1, y + 1, 3, 1, hues[r]);
      p(x, y + 2, 5, 1, hues[r]);
      p(x + 1, y + 3, 3, 2, WHITE);
      p(x + (f % 2), y + 5, 1, 1, hues[r]);
      p(x + 4 - (f % 2), y + 5, 1, 1, hues[r]);
    }
  p(20, 35, 7, 3, GREEN);
  p(22, 33, 3, 2, GREEN);
  p(21, 30 - f * 2, 5, 1, YELLOW);
};
const platform = (p: Px, f: number) => {
  p(0, 0, W, H, "#1c1450");
  p(4, 5, 9, 3, "#7a6be0");
  p(24, 9, 11, 3, "#7a6be0");
  p(0, 33, 27, 7, GREEN);
  p(0, 35, 27, 5, "#8a4a2a");
  p(35, 33, 13, 7, GREEN);
  p(35, 35, 13, 5, "#8a4a2a");
  for (let i = 0; i < 3; i += 1)
    p(6 + i * 5, 17, 4, 4, i === 1 ? PINK : YELLOW);
  p(20, 26, 5, 7, ORANGE);
  p(19, 26, 7, 2, ORANGE);
  p(42, 2, 1, 31, WHITE);
  p(36, 2, 6, 4, f % 2 ? RED : PINK);
  const up = [0, 6, 8, 5][f];
  p(8 + f * 3, 29 - up, 7, 3, RED);
  p(9 + f * 3, 27 - up, 4, 2, WHITE);
};
const bricks = (p: Px, f: number) => {
  const hues = [RED, ORANGE, YELLOW, GREEN, BLUE];
  for (let r = 0; r < 5; r += 1)
    for (let c = 0; c < 6; c += 1)
      if (!(r > 2 && c > 1 && c < 4) && !(r === 2 && c === 3))
        p(1 + c * 8, 3 + r * 4, 7, 3, hues[r]);
  p(18 + f * 2, 36, 11, 2, WHITE);
  const [x, y] = [
    [24, 32],
    [27, 27],
    [30, 22],
    [28, 28],
  ][f];
  p(x, y, 2, 2, PINK);
  p(x - 9, y - 4, 2, 2, CYAN);
};
const maze = (p: Px, f: number) => {
  PLAN.forEach((row, r) =>
    [...row].forEach((q, c) => {
      const [x, y] = [c * 3 - 1, r * 3 + 1];
      if (q === "#") p(x, y, 3, 3, "#2a3cc8");
      else p(x + 1, y + 1, 1, 1, "#ffd9a0");
    })
  );
  const at = (c: number, r: number, hue: string) =>
    p(c * 3 - 1, r * 3 + 1, 3, 3, hue);
  at(5 + f, 3, WHITE);
  at(1 + f, 3 - (f < 2 ? 0 : 0), "#000");
  at(8, 6, RED);
  at(7 + (f % 2), 5, ORANGE);
  at(13 - f, 9, GREEN);
  at(3 + f, 11, PINK);
};
/** The old one, put right: a car, very pleased. */
const free = (p: Px, f: number) => {
  const hues = [RED, ORANGE, YELLOW, GREEN, CYAN, VIOLET];
  for (let i = 0; i < 10; i += 1) p(0, i * 4, W, 4, hues[(i + f) % 6]);
  p(9, 14, 30, 16, WHITE);
  p(13, 8, 22, 7, WHITE);
  p(15, 10, 8, 5, BLUE);
  p(25, 10, 8, 5, BLUE);
  p(17, 18, 3, 4, "#10142c");
  p(28, 18, 3, 4, "#10142c");
  p(16, 25, 16, 2, "#10142c");
  p(15, 23, 2, 2, "#10142c");
  p(31, 23, 2, 2, "#10142c");
  p(12, 30, 6, 4, "#10142c");
  p(30, 30, 6, 4, "#10142c");
};
const GAMES = [frogs, snake, space, platform, bricks, maze, free];

export function screens(into: Group) {
  const map = painted(W * GAMES.length, H * FRAMES, (c) => {
    c.fillStyle = "#04050f";
    c.fillRect(0, 0, W * GAMES.length, H * FRAMES);
    GAMES.forEach((draw, i) => {
      for (let f = 0; f < FRAMES; f += 1) {
        c.save();
        c.beginPath();
        c.rect(i * W, f * H, W, H);
        c.clip();
        c.translate(i * W, f * H);
        draw((x, y, w, h, hue) => {
          c.fillStyle = hue;
          c.fillRect(x, y, w, h);
        }, f);
        c.restore();
      }
    });
  });
  map.magFilter = NearestFilter;
  map.generateMipmaps = false;
  map.minFilter = NearestFilter;
  const m = new MeshBasicMaterial({ map, color: new Color(1.25, 1.25, 1.25) });
  const quads = (
    list: readonly { i: number; k: number; at: typeof DEAD }[]
  ) => {
    const p: number[] = [];
    const uv: number[] = [];
    for (const { i, k, at } of list) {
      const cos = Math.cos(at.yaw);
      const sin = Math.sin(at.yaw);
      const put = (side: number, isTop: boolean) => {
        const [x, y] = isTop ? GLASS.top : GLASS.foot;
        const [u, w] = [(x + 0.1) * k, side * GLASS.half * k];
        p.push(at.x + u * cos - w * sin, y * k, at.z + u * sin + w * cos);
        // Looked at from in front, +z is on the left.
        uv.push(
          (i + (side > 0 ? 0.01 : 0.99)) / GAMES.length,
          (isTop ? 1 : 0.0) / FRAMES + 1 - 1 / FRAMES
        );
      };
      put(1, false);
      put(-1, false);
      put(-1, true);
      put(1, false);
      put(-1, true);
      put(1, true);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    into.add(mesh);
    return mesh;
  };
  const all = quads(
    CABINETS.map((c, i) => ({ i, k: 1, at: c as unknown as typeof DEAD }))
  );
  const old = quads([{ i: 6, k: 0.72, at: DEAD }]);
  return {
    update(t: number, isFree: boolean) {
      map.offset.y = -Math.floor((t * 5) % FRAMES) / FRAMES;
      // It thinks about coming on, all by itself: somebody might see.
      const n = Math.floor(t * 14);
      old.visible = isFree || (t % 5 < 0.5 && (n * 7) % 3 === 0);
    },
    dispose() {
      map.dispose();
      m.dispose();
      all.geometry.dispose();
      old.geometry.dispose();
    },
  };
}
