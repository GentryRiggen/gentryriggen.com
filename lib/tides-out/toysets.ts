import type { ToyId } from "./cars";
import { lerp, TURN, type Dice } from "./math";
import type { SetKind, ToyPut } from "./toybox";
import { TOYS } from "./toys";

/** What can be found standing about, waiting for somebody at full speed. */
export interface SetPlan {
  kind: SetKind;
  r: number;
  toys: readonly ToyPut[];
}
type Make = (roll: Dice) => SetPlan;

const put = (toy: ToyId, x: number, z: number, up = 0, yaw = 0): ToyPut => ({
  toy,
  x,
  z,
  up,
  yaw,
});
const reach = (toys: readonly ToyPut[]) =>
  Math.max(...toys.map((t) => Math.hypot(t.x, t.z) + TOYS[t.toy].long / 2 + 2));
const plan = (kind: SetKind, toys: readonly ToyPut[]): SetPlan => ({
  kind,
  toys,
  r: reach(toys),
});

/** Rows on rows, each one fewer. */
function pyramid(toy: ToyId, wide: number, gap = 1.04): ToyPut[] {
  const t = TOYS[toy];
  const out: ToyPut[] = [];
  for (let j = 0; j < wide; j += 1)
    for (let i = 0; i < wide - j; i += 1)
      out.push(
        put(toy, 0, (i - (wide - j - 1) / 2) * t.wide * gap, j * t.high)
      );
  return out;
}
function wall(toy: ToyId, wide: number, high: number): ToyPut[] {
  const t = TOYS[toy];
  const out: ToyPut[] = [];
  for (let j = 0; j < high; j += 1)
    for (let i = 0; i < wide; i += 1)
      out.push(put(toy, 0, (i - (wide - 1) / 2) * t.wide * 1.03, j * t.high));
  return out;
}
/** Two of every row, turned a little each time. */
function tower(toy: ToyId, high: number, roll: Dice): ToyPut[] {
  const t = TOYS[toy];
  return Array.from({ length: high }, (_, j) =>
    put(toy, 0, 0, j * t.high, roll() * TURN)
  );
}
function ring(toy: ToyId, n: number, r: number): ToyPut[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    return put(toy, Math.cos(a) * r, Math.sin(a) * r, 0, a + Math.PI);
  });
}

/** The ten pins of a lane, by its far end (the lane runs along x). */
export const PINS: readonly ToyPut[] = [0, 1, 2, 3].flatMap((j) =>
  Array.from({ length: j + 1 }, (_, i) =>
    put("pin", 16 + j * 4, (i - j / 2) * 4.2, 0.25)
  )
);

/** A line of dominoes that wanders off to one side. */
export function dominoLine(n: number, roll: Dice): ToyPut[] {
  const bend = lerp(-0.13, 0.13, roll());
  const out: ToyPut[] = [];
  let x = 0;
  let z = 0;
  let yaw = -(bend * n) / 2;
  for (let i = 0; i < n; i += 1) {
    out.push(put("domino", x, z, 0, yaw));
    yaw += bend;
    x += Math.cos(yaw) * 7.2;
    z += Math.sin(yaw) * 7.2;
  }
  const mx = x / 2;
  const mz = z / 2;
  return out.map((t) => ({ ...t, x: t.x - mx, z: t.z - mz }));
}

export const SETS: Readonly<Record<string, Make>> = {
  crates: () => plan("pile", pyramid("crate", 5)),
  cratewall: () => plan("pile", wall("crate", 5, 3)),
  barrels: () => plan("pile", pyramid("barrel", 5)),
  tyres: (roll) =>
    plan("pile", [
      ...tower("tyre", 5, roll).map((t) => ({ ...t, z: -7 })),
      ...tower("tyre", 6, roll),
      ...tower("tyre", 5, roll).map((t) => ({ ...t, z: 7 })),
    ]),
  dominoes: (roll) => plan("dominoes", dominoLine(18, roll)),
  cones: () =>
    plan(
      "pile",
      Array.from({ length: 12 }, (_, i) =>
        put("cone", (i - 5.5) * 8, i % 2 ? 3 : -3)
      )
    ),
  gnomes: () => plan("pile", [...ring("gnome", 7, 9), put("flamingo", 0, 0)]),
  flamingos: (roll) =>
    plan(
      "pile",
      Array.from({ length: 9 }, (_, i) =>
        put(
          "flamingo",
          ((i % 3) - 1) * 7 + 2 * roll(),
          (Math.floor(i / 3) - 1) * 7 + 2 * roll(),
          0,
          roll() * TURN
        )
      )
    ),
  fridges: () =>
    plan(
      "pile",
      Array.from({ length: 6 }, (_, i) => put("fridge", 0, (i - 2.5) * 6))
    ),
  jellies: () => plan("pile", ring("jelly", 6, 10)),
  melons: () =>
    plan("pile", [
      ...ring("melon", 6, 5.4),
      ...ring("melon", 3, 2.9).map((t) => ({ ...t, up: 4.2 })),
      put("melon", 0, 0, 8.2),
    ]),
  ducks: (roll) =>
    plan(
      "pile",
      Array.from({ length: 7 }, (_, i) =>
        put("duck", (i - 3) * 10, 3 * Math.sin(i * 1.4), 0, 0.2 * roll())
      )
    ),
  concert: () =>
    plan("scatter", [
      put("piano", 0, 0, 0, 0.3),
      put("cow", 0, 0, 7, 0.3),
      put("gnome", -10, 5, 0, 0.4),
      put("gnome", -10, -1, 0, 0.1),
      put("gnome", -10, -7, 0, -0.3),
    ]),
  lounge: () =>
    plan("scatter", [
      put("sofa", 0, 0, 0, 0),
      put("pizza", 9, 0, 0, 0),
      put("fridge", 2, 12, 0, 0),
      put("toilet", 3, -12, 0, 0),
    ]),
  loos: () =>
    plan(
      "pile",
      Array.from({ length: 6 }, (_, i) => put("toilet", 0, (i - 2.5) * 8))
    ),
  dinos: (roll) =>
    plan(
      "scatter",
      Array.from({ length: 5 }, (_, i) =>
        put("dino", (i - 2) * 11, (i % 2) * 9 - 4, 0, roll() - 0.5)
      )
    ),
  cows: (roll) =>
    plan(
      "scatter",
      Array.from({ length: 5 }, (_, i) =>
        put("cow", (i - 2) * 12, 14 * roll() - 7, 0, roll() * TURN)
      )
    ),
  pizzas: (roll) =>
    plan("pile", [
      ...tower("pizza", 9, roll),
      put("gnome", 0, 0, 9 * TOYS.pizza.high, 0),
    ]),
  football: (roll) => plan("scatter", [put("ball", 0, 0, 0, roll())]),
};
export const SET_IDS = Object.keys(SETS);
