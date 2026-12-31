import { TURN, type Dice } from "../math";
import { FAR, FAR_IDS, type EarnedId, type FarId } from "./places";

/**
 * Five cars are never free: each lies about its own far place in five
 * pieces. Drive into one and it is hers for good; with all five the car is
 * in the garage. Which ones she has is a number, a bit for each.
 */
export const PIECES = 5;
export const ALL_PIECES = 2 ** PIECES - 1;
export type PiecesGot = Partial<Record<EarnedId, number>>;

const CARS: readonly EarnedId[] = FAR_IDS.map((id) => FAR[id].car);

export interface PiecePut {
  car: EarnedId;
  place: FarId;
  /** Which of the five. */
  i: number;
  x: number;
  z: number;
}

export const hasPiece = (got: PiecesGot, car: EarnedId, i: number): boolean =>
  (((got[car] ?? 0) >> i) & 1) === 1;
export const piecesOf = (got: PiecesGot, car: EarnedId): number =>
  Array.from({ length: PIECES }, (_, i) => i).filter((i) =>
    hasPiece(got, car, i)
  ).length;
export const countPieces = (got: PiecesGot): number =>
  CARS.reduce((n, car) => n + piecesOf(got, car), 0);
/** Of the cars to find; whether she may drive one is `hasCar`
 *  (lands/prizes.ts), which knows the ones to win too. */
export const isEarned = (got: PiecesGot, car: string): boolean =>
  !isToEarn(car) || got[car] === ALL_PIECES;
export const withPiece = (
  got: PiecesGot,
  car: EarnedId,
  i: number
): PiecesGot => ({ ...got, [car]: (got[car] ?? 0) | (1 << i) });

export const isToEarn = (car: string): car is EarnedId =>
  (CARS as readonly string[]).includes(car);
export const placeOf = (car: EarnedId): FarId =>
  FAR_IDS.find((id) => FAR[id].car === car)!;

/** Two devices or tabs: whatever either has. */
export function joinPieces(a: PiecesGot, b: PiecesGot): PiecesGot {
  const out: PiecesGot = {};
  for (const id of FAR_IDS) {
    const { car } = FAR[id];
    const n = (a[car] ?? 0) | (b[car] ?? 0);
    if (n) out[car] = n;
  }
  return out;
}
/** From a save, whatever was in it. */
export function cleanPieces(raw: unknown): PiecesGot {
  const out: PiecesGot = {};
  if (typeof raw !== "object" || raw === null) return out;
  for (const id of FAR_IDS) {
    const { car } = FAR[id];
    const n = (raw as Record<string, unknown>)[car];
    if (typeof n === "number" && Number.isInteger(n) && n > 0)
      out[car] = n & ALL_PIECES;
  }
  return out;
}

/** One by each of the place's landmarks, and one off on its own; never twice
 *  in the same spot. */
export function hidePieces(
  marks: readonly { id: string; x: number; z: number; r: number }[],
  roll: Dice,
  isFree: (x: number, z: number, d: number) => boolean
): PiecePut[] {
  return FAR_IDS.flatMap((place) => {
    const { car, marks: own } = FAR[place];
    const by = own.map(([id]) => marks.find((m) => m.id === id)!);
    const put = (m: { x: number; z: number; r: number }, far: number) => {
      for (let k = 0; k < 200; k += 1) {
        const a = roll() * TURN;
        const r = m.r + 12 + (far + k * 0.5) * roll();
        const x = m.x + Math.cos(a) * r;
        const z = m.z + Math.sin(a) * r;
        if (isFree(x, z, 8)) return { x, z };
      }
      return { x: m.x + m.r + 14, z: m.z };
    };
    const lone = { ...by[Math.floor(roll() * by.length)] };
    return [
      ...by.map((m) => put(m, 22)),
      put({ ...lone, r: lone.r + 70 }, 60),
    ].map((p, i) => ({ car, place, i, ...p }));
  });
}
