/**
 * A valley's ground before anything happened to it. Its shape is a lot of
 * sums and always comes out the same, so it is worked out once, and can be
 * worked out ahead a row at a time while nothing much goes on.
 */
import { N, worldOf } from "../grid";
import type { Valley } from "../types";

type Shape = Valley["shape"];

export interface Bare {
  readonly ground: Float32Array;
  readonly bed: Float32Array;
  readonly hard: Float32Array;
  readonly stuff: Uint8Array;
}

const known = new WeakMap<Shape, { bare: Bare; rows: number }>();

function workOn(shape: Shape, rows: number) {
  const size = N * N;
  let has = known.get(shape);
  if (!has) {
    has = {
      bare: {
        ground: new Float32Array(size),
        bed: new Float32Array(size),
        hard: new Float32Array(size),
        stuff: new Uint8Array(size),
      },
      rows: 0,
    };
    known.set(shape, has);
  }
  const { bare } = has;
  for (const end = Math.min(N, has.rows + rows); has.rows < end; has.rows++)
    for (let x = 0; x < N; x++) {
      const i = has.rows * N + x;
      const at = shape(worldOf(x), worldOf(has.rows));
      bare.ground[i] = at.ground;
      bare.bed[i] = Math.min(at.bed, at.ground);
      bare.hard[i] = at.hard;
      bare.stuff[i] = at.stuff;
    }
  return has;
}

/** Copy it: it is there for the next time too. */
export const bareOf = (shape: Shape): Bare => workOn(shape, N).bare;

/** One more row of it. False once there is nothing left to do. */
export const shapeAhead = (shape: Shape): boolean => workOn(shape, 1).rows < N;
