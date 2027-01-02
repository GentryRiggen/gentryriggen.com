import type { Ground } from "./types";

/**
 * The twenty-four things, as big as they are in a real room. They were made
 * for a doll's house, where a teapot is as big as Gran's head.
 */
export const SIZE = {
  chair: 0.9,
  lamp: 0.95,
  teapot: 0.6,
  umbrellas: 0.78,
  plant: 0.78,
  teddy: 0.58,
  stool: 0.8,
  bin: 0.7,
  clock: 0.66,
  books: 0.64,
  duck: 0.6,
  cushion: 0.9,
  vase: 0.64,
  boots: 0.66,
  pumpkin: 0.62,
  cello: 0.8,
  hatstand: 1,
  globe: 0.58,
  can: 0.7,
  dummy: 0.96,
  horse: 0.85,
  gramophone: 0.6,
  wool: 0.66,
  broom: 0.92,
} as const;

export type Indoor = keyof typeof SIZE;
export const INDOORS = Object.keys(SIZE) as Indoor[];

interface Habit {
  /** Where one is kept, best first. */
  on: readonly Ground[];
  /** The same from every side: nobody can say which way it faces. */
  isRound?: boolean;
  /** What else looks right beside it. */
  with?: readonly Indoor[];
}

export const HABITS: Readonly<Record<Indoor, Habit>> = {
  chair: { on: ["floor"] },
  lamp: { on: ["floor"], isRound: true },
  teapot: { on: ["table", "shelf"], with: ["vase", "clock"] },
  umbrellas: { on: ["floor"], isRound: true, with: ["hatstand", "boots"] },
  plant: { on: ["floor", "table"], isRound: true },
  teddy: { on: ["seat", "shelf", "floor"], with: ["cushion", "horse"] },
  stool: { on: ["floor"], isRound: true, with: ["cello"] },
  bin: { on: ["floor"], isRound: true },
  clock: { on: ["shelf", "table"], with: ["books", "vase"] },
  books: { on: ["shelf", "table"], with: ["clock", "globe"] },
  duck: { on: ["shelf", "floor"], with: ["books", "teddy"] },
  cushion: { on: ["seat"], with: ["teddy"] },
  vase: { on: ["shelf", "table"], isRound: true, with: ["clock", "books"] },
  boots: { on: ["floor"], with: ["umbrellas", "hatstand"] },
  pumpkin: { on: ["floor", "table"], isRound: true, with: ["boots"] },
  cello: { on: ["floor"], with: ["stool", "chair"] },
  hatstand: { on: ["floor"], isRound: true, with: ["umbrellas", "boots"] },
  globe: { on: ["table", "shelf", "floor"], isRound: true, with: ["books"] },
  can: { on: ["floor", "table"], with: ["plant"] },
  dummy: { on: ["floor"] },
  horse: { on: ["floor"], with: ["teddy"] },
  gramophone: { on: ["table", "floor"], with: ["books"] },
  wool: {
    on: ["seat", "floor", "table", "shelf"],
    isRound: true,
    with: ["cushion"],
  },
  broom: { on: ["floor"], with: ["umbrellas", "hatstand"] },
};
