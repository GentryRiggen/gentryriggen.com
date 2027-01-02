import {
  ball,
  block,
  brass,
  cloth,
  Craft,
  felt,
  paint,
  ring,
  rod,
  wood,
} from "../../craft/mesh";
import type { KindId } from "@/lib/tattletale/types";
import type { Model } from "../things";

/** What only the boat has, in plain shapes until it is modelled. */
export type Aboard = Extract<
  KindId,
  | "lifebelt"
  | "lantern"
  | "rope"
  | "deckchair"
  | "hat"
  | "pelican"
  | "spyglass"
  | "accordion"
>;

const of =
  (
    build: (c: Craft) => void,
    eyes: Model["eyes"],
    lid: string
  ): (() => Model) =>
  () => {
    const craft = new Craft();
    build(craft);
    return { craft, eyes, lid };
  };

export const BOAT_MODELS: Readonly<Record<Aboard, () => Model>> = {
  lifebelt: of(
    (c) => void c.add(ring(0.25, 0.09), "#d8452f", paint, { at: [0, 0.35, 0] }),
    [0.58, 0.09, 0.07],
    "#d8452f"
  ),
  lantern: of(
    (c) => {
      c.add(rod(0.16, 0.16, 0.08, 14), "#cfa14e", brass);
      c.add(rod(0.12, 0.12, 0.28, 14), "#ffd58a", paint, {
        at: [0, 0.08, 0],
        glow: 1,
      });
      c.add(rod(0.17, 0.05, 0.12, 14), "#cfa14e", brass, { at: [0, 0.36, 0] });
    },
    [0.24, 0.13, 0.055],
    "#cfa14e"
  ),
  rope: of(
    (c) => {
      for (let i = 0; i < 4; i += 1)
        c.add(ring(0.25 - i * 0.02, 0.055), "#c9a468", cloth, {
          at: [0, 0.06 + i * 0.09, 0],
          turn: [Math.PI / 2, 0, 0],
        });
    },
    [0.2, 0.28, 0.06],
    "#c9a468"
  ),
  deckchair: of(
    (c) => {
      c.add(block(0.5, 0.9, 0.04, 0.01), "#3f8f88", cloth, {
        at: [0, 0.16, -0.1],
        turn: [-0.35, 0, 0],
      });
      for (const s of [-1, 1])
        c.add(block(0.05, 1, 0.05, 0.01), "#a8683a", wood, {
          at: [s * 0.28, 0, 0],
          turn: [-0.35, 0, 0],
        });
    },
    [0.72, 0, 0.07],
    "#3f8f88"
  ),
  hat: of(
    (c) => {
      c.add(rod(0.03, 0.03, 0.3, 8), "#8a5230", wood);
      c.add(rod(0.17, 0.2, 0.16, 18), "#f4efe2", felt, { at: [0, 0.3, 0] });
      c.add(rod(0.18, 0.18, 0.05, 18), "#1d2b4a", felt, { at: [0, 0.28, 0] });
    },
    [0.38, 0.16, 0.055],
    "#f4efe2"
  ),
  pelican: of(
    (c) => {
      c.add(ball(0.26, 16), "#f4efe6", felt, {
        at: [0, 0.38, 0],
        size: [1, 1, 0.8],
      });
      c.add(rod(0.06, 0.06, 0.35, 10), "#f4efe6", felt, { at: [0, 0.5, 0.06] });
      c.add(ball(0.12, 14), "#f4efe6", felt, { at: [0, 0.84, 0.08] });
      c.add(block(0.09, 0.08, 0.34, 0.03), "#e8a13a", paint, {
        at: [0, 0.72, 0.3],
      });
    },
    [0.87, 0.18, 0.055],
    "#f4efe6"
  ),
  spyglass: of(
    (c) => {
      for (const s of [-1, 0, 1])
        c.add(rod(0.025, 0.02, 1.1, 8), "#8a5230", wood, {
          at: [s * 0.2, 0, s ? 0.05 : -0.15],
          turn: [0, 0, s * 0.18],
        });
      c.add(rod(0.07, 0.1, 0.7, 14), "#cfa14e", brass, {
        at: [0.3, 1.1, 0],
        turn: [0, 0, 1.25],
      });
    },
    [1.2, 0.11, 0.05],
    "#cfa14e"
  ),
  accordion: of(
    (c) => {
      for (const s of [-1, 1])
        c.add(block(0.12, 0.42, 0.24, 0.02), "#a5303a", paint, {
          at: [s * 0.2, 0, 0],
        });
      c.add(block(0.3, 0.36, 0.2, 0.01), "#2a2228", cloth, {
        at: [0, 0.03, 0],
      });
    },
    [0.28, 0.13, 0.06],
    "#a5303a"
  ),
};
