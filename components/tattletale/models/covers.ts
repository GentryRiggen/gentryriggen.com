import type { SpotKind } from "@/lib/tattletale/types";
import {
  ball,
  block,
  cloth,
  Craft,
  drape,
  felt,
  knit,
  paint,
  rod,
  tube,
  wood,
} from "../craft/mesh";
import { egg, limb, melt, sculpt } from "../craft/sculpt";

/** Big things that stand in a room, and that somebody fits behind. */

export interface Cover {
  craft: Craft;
  /** From the middle of its place. */
  at: [number, number, number];
}

/** Flour and potatoes, three sacks deep. */
function sacks(c: Craft): void {
  for (const [x, y, s, color, turn] of [
    [-0.2, 0, 1.15, "#cbb48a", 0.1],
    [0.21, 0, 1.2, "#bfa478", -0.16],
    [0.02, 0.5, 1, "#d6c29a", 0.05],
  ] as const)
    c.add(
      sculpt(
        melt(
          0.08,
          egg(0, 0.2, 0, 0.21, 0.24, 0.18),
          egg(0.03, 0.5, 0, 0.1, 0.06, 0.09)
        ),
        [-0.27, -0.02, -0.24, 0.27, 0.6, 0.24],
        0.032
      ),
      color,
      cloth,
      { at: [x, y, 0], size: s, turn: [0, 0, turn] }
    );
}

/** A high-backed armchair, seen from behind its arm. */
function armchair(c: Craft): void {
  const plum = "#7b3f58";
  c.add(
    sculpt(
      melt(
        0.06,
        limb(-0.2, 0.9, 0, 0.16, 0.2, 0.9, 0, 0.16),
        egg(0, 0.52, 0, 0.36, 0.46, 0.15)
      ),
      [-0.46, 0, -0.26, 0.46, 1.16, 0.26],
      0.04
    ),
    plum,
    felt,
    { at: [0, 0.06, -0.12] }
  );
  c.add(block(0.68, 0.3, 0.46, 0.05), plum, felt, { at: [0, 0.1, 0.06] });
  for (const s of [-1, 1]) {
    c.add(
      sculpt(
        limb(0, 0.5, -0.16, 0.1, 0, 0.5, 0.2, 0.1),
        [-0.14, 0.34, -0.32, 0.14, 0.66, 0.36],
        0.035
      ),
      plum,
      felt,
      { at: [s * 0.36, 0, 0] }
    );
    c.add(ball(0.045, 10), "#4a2c1e", wood, { at: [s * 0.3, 0.05, 0.2] });
  }
  c.add(block(0.34, 0.3, 0.1, 0.045), "#e0a94c", knit, {
    at: [0.02, 0.4, 0.08],
    turn: [-0.16, 0, 0.1],
  });
}

/** Two broom handles and a blanket: open at the front, and always was. */
function den(c: Craft): void {
  // Behind you it is dark; the sides fan out from the top.
  for (const turn of [-0.2, 0, 0.2])
    c.add(drape(0.28, 1, 2, 0.02), "#3b2c4f", cloth, {
      at: [Math.sin(turn), 0.06, -0.12],
      turn: [0, 0, turn],
    });
  for (const s of [-1, 1]) {
    for (const [i, lean] of [0.43, 0.32].entries())
      c.add(
        drape(0.22 - i * 0.05, 1.3, 2, 0.02),
        s < 0 ? "#c4473a" : "#3f7f88",
        cloth,
        {
          at: [s * Math.sin(lean) * 1.3, 0, i * 0.02],
          turn: [0, 0, s * lean],
        }
      );
    c.add(
      tube(
        [
          [s * 0.56, 0, 0.05],
          [s * -0.06, 1.3, 0.02],
        ],
        0.017,
        2,
        7
      ),
      "#b98a52",
      wood
    );
  }
  c.add(ball(0.05, 10), "#ffcf7a", felt, { at: [0, 1.24, 0.05] });
}

/** A theatre for puppets: the stage is up where a face would be. */
function theatre(c: Craft): void {
  const red = "#a33850";
  c.add(block(0.94, 0.66, 0.06, 0.012), "#2c4b5c", paint, { at: [0, 0, 0] });
  c.add(block(1, 0.06, 0.16, 0.012), "#cfa14e", wood, { at: [0, 0.66, 0.02] });
  for (const s of [-1, 1]) {
    c.add(block(0.07, 0.72, 0.07, 0.012), "#cfa14e", wood, {
      at: [s * 0.46, 0.7, 0],
    });
    c.add(drape(0.24, 0.6, 3, 0.025), red, cloth, {
      at: [s * 0.34, 0.74, -0.02],
    });
    c.add(ball(0.05, 10), "#cfa14e", wood, { at: [s * 0.46, 1.46, 0] });
  }
  c.add(block(1, 0.14, 0.08, 0.02), red, felt, { at: [0, 1.32, 0] });
  for (let i = 0; i < 5; i += 1)
    c.add(ball(0.075, 10), "#e0a94c", felt, {
      at: [(i - 2) * 0.2, 1.32, 0.02],
      size: [1, 0.8, 0.4],
    });
  for (const [x, color] of [
    [-0.22, "#e0a94c"],
    [0.22, "#c4473a"],
  ] as const)
    c.add(rod(0.07, 0.07, 0.012, 5), color, paint, {
      at: [x, 0.33, 0.04],
      turn: [Math.PI / 2, 0, 0.3],
    });
}

const MAKE: Partial<Record<SpotKind, [(c: Craft) => void, number]>> = {
  sacks: [sacks, -0.86],
  armchair: [armchair, -0.8],
  den: [den, -0.78],
  theatre: [theatre, -0.78],
};

export function buildCover(kind: SpotKind): Cover | null {
  const how = MAKE[kind];
  if (!how) return null;
  const craft = new Craft();
  how[0](craft);
  return { craft, at: [0, 0, how[1]] };
}
