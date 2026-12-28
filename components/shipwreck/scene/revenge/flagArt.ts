import { SKULL, SKULL_HOLES } from "@/components/shipwreck/model/revengeRecipe";
import type { FlagId } from "@/lib/shipwreck/pirates/flags";

/** Her five flags, drawn (ours): on her flag's cloth and on the buttons. */

const BLACK = "#0d0d10";
const BONE = "#ece6d6";
const RED = "#c8352b";

type G = CanvasRenderingContext2D;

export function drawFlag(g: G, w: number, h: number, id: FlagId): void {
  g.save();
  g.fillStyle = BLACK;
  g.fillRect(0, 0, w, h);
  // From here: the middle is (0, 0), up is up, and the flag is 1 tall.
  g.translate(w / 2, h / 2);
  g.scale(h, -h);
  g.lineCap = "round";
  g.lineJoin = "round";
  if (id === "bones") {
    bones(g, -0.1, 0.36);
    skull(g, 0, 0.1, 0.56);
  } else if (id === "hourglass") {
    skull(g, -0.3, 0, 0.6);
    hourglass(g, 0.36, 0);
  } else if (id === "octopus") {
    skull(g, 0, -0.14, 0.58);
    octopus(g, 0, 0.16);
  } else if (id === "duck") {
    bones(g, -0.24, 0.34);
    skull(g, 0, -0.12, 0.52);
    duck(g, 0, 0.2);
  } else skull(g, 0, 0, 0.64);
  g.restore();
}

function poly(g: G, pts: readonly (readonly [number, number])[]): void {
  g.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
  g.fill();
}

function disc(g: G, x: number, y: number, rx: number, ry = rx): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

function skull(g: G, x: number, y: number, size: number): void {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.fillStyle = BONE;
  poly(g, SKULL);
  g.fillStyle = BLACK;
  for (const hole of SKULL_HOLES) poly(g, hole);
  g.restore();
}

function bones(g: G, y: number, out: number): void {
  for (const s of [-1, 1]) {
    const x = out * 1.3;
    const r = 0.24;
    // A black edge, so they part from each other and from the skull.
    for (const [color, w, k] of [
      [BLACK, 0.115, 0.062],
      [BONE, 0.07, 0.045],
    ] as const) {
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(-x, y - r * s);
      g.lineTo(x, y + r * s);
      g.stroke();
      for (const e of [-1, 1])
        for (const d of [-1, 1])
          disc(
            g,
            e * (x + 0.015) - d * 0.018 * s * e,
            y + e * r * s + d * 0.042,
            k
          );
    }
  }
}

function hourglass(g: G, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = BONE;
  g.fillRect(-0.17, 0.25, 0.34, 0.06);
  g.fillRect(-0.17, -0.31, 0.34, 0.06);
  for (const s of [-1, 1])
    poly(g, [
      [-0.14, 0.25 * s],
      [0.14, 0.25 * s],
      [0.02, 0],
      [-0.02, 0],
    ]);
  g.fillStyle = BLACK;
  for (const s of [-1, 1])
    poly(g, [
      [-0.1, 0.225 * s],
      [0.1, 0.225 * s],
      [0.0, 0.03 * s],
    ]);
  // The sand, half run through.
  g.fillStyle = RED;
  poly(g, [
    [-0.055, 0.14],
    [0.055, 0.14],
    [0, 0.03],
  ]);
  poly(g, [
    [-0.095, -0.22],
    [0.095, -0.22],
    [0, -0.12],
  ]);
  g.restore();
}

/** Sat on the skull like a hat, its arms hanging down round it. */
function octopus(g: G, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.strokeStyle = "#e8622c";
  g.fillStyle = "#e8622c";
  g.lineWidth = 0.052;
  for (const s of [-1, 1])
    for (const [out, down] of [
      [0.1, 0.06],
      [0.24, 0.19],
      [0.35, 0.13],
      [0.43, 0.02],
    ] as const) {
      g.beginPath();
      g.moveTo(s * 0.07, 0.02);
      g.quadraticCurveTo(s * out, 0.07, s * out, -down);
      g.quadraticCurveTo(
        s * out,
        -down - 0.075,
        s * (out + 0.065),
        -down - 0.035
      );
      g.stroke();
    }
  disc(g, 0, 0.12, 0.15, 0.165);
  g.fillStyle = "#ffffff";
  for (const s of [-1, 1]) disc(g, s * 0.058, 0.1, 0.043);
  g.fillStyle = BLACK;
  for (const s of [-1, 1]) disc(g, s * 0.05, 0.095, 0.021);
  g.restore();
}

/** A rubber duck, sat on top. */
function duck(g: G, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = "#ffd21f";
  disc(g, -0.02, 0.0, 0.18, 0.095);
  poly(g, [
    [-0.17, 0.02],
    [-0.255, 0.12],
    [-0.08, 0.075],
  ]);
  disc(g, 0.09, 0.14, 0.088);
  g.fillStyle = "#f08a17";
  poly(g, [
    [0.165, 0.165],
    [0.265, 0.125],
    [0.165, 0.105],
  ]);
  g.fillStyle = "#e0ac0c";
  disc(g, -0.045, 0.005, 0.085, 0.044);
  g.fillStyle = BLACK;
  disc(g, 0.115, 0.165, 0.016);
  g.restore();
}
