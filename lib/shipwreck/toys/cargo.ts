import {
  TOKIO_DECKS,
  TOKIO_STACKS,
  tokioSheerZ,
} from "@/lib/shipwreck/ships/tokio";

/**
 * The Tokio Express's deck load, box by box (pure data): where each
 * container stands, its colour, and which big wave throws it over the side.
 * The real plan of her deck load is not recorded; ours follows the stacks in
 * her photographs (bays of forty-foot boxes, two to four high, with gaps).
 * About 520 boxes stand on deck here; she carried far more below.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel.
 */

/** A container's breadth and height, m (8 ft by 8 ft 6 in). */
export const BOX_W = 2.44;
export const BOX_H = 2.59;
/** A forty-foot and a twenty-foot box's length, m. */
export const BOX_40 = 12.19;
export const BOX_20 = 6.06;

/** Containers lost overboard in the real storm [BBC]. */
export const BOXES_LOST = 62;
/** Pieces in the one full of toys [IND]. */
export const TOYS_PER_BOX = 4_756_940;
/** Bath toys in the other, 1992 spill (the Friendly Floatees). */
export const DUCKS_SPILLED = 28_800;

export interface CargoBox {
  /** Its middle. */
  x: number;
  y: number;
  z: number;
  /** Its length along the ship, m. */
  length: number;
  /** sRGB. */
  colour: number;
  /**
   * Which big wave throws it off: 1 the real one, 2 and on the pretend ones
   * after it ("Send another wave!"); 0 never.
   */
  wave: number;
  /** The one full of toys in its wave. */
  isToyBox: boolean;
}

/** Bays, aft to forward: the middle of each and how high it is stacked. */
const BAYS: readonly { x: number; tiers: number }[] = [
  { x: -126.5, tiers: 2 },
  { x: -112.7, tiers: 3 },
  { x: -98.9, tiers: 3 },
  { x: -85.1, tiers: 3 },
  { x: -29, tiers: 3 },
  { x: -15.2, tiers: 4 },
  { x: -1.4, tiers: 3 },
  { x: 12.4, tiers: 4 },
  { x: 26.2, tiers: 3 },
  { x: 40, tiers: 4 },
  { x: 53.8, tiers: 3 },
  { x: 67.6, tiers: 3 },
  { x: 81.4, tiers: 2 },
  { x: 95.2, tiers: 2 },
];
const ROW = 2.5;

/** Weathered container paints; no line's name is on any of them. */
const PAINTS = [
  0x8f3b2a, 0xb4511f, 0x2f5f8f, 0x26384f, 0x2f6d4c, 0x8b9094, 0xd8d6cc,
  0xae8a50, 0x9c2a24, 0x3b7f86, 0xc9762b, 0x6b2f2a,
];
/** The toy box: only they are yellow, one to a wave, so a child can find it. */
export const TOY_BOX_COLOUR = 0xf2c21a;

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Half her deck's breadth at x for a stack, m (her narrowing bow). */
function deckHalf(x: number): number {
  if (x <= 62) return 16.15;
  const u = Math.min(1, (x - 62) / 83.5);
  return 16.15 * Math.sqrt(1 - u ** 2.6);
}

/** The toy box is an outside one, high up, a little ahead of midships. */
function toyRank(b: { x: number; y: number; z: number }): number {
  return Math.abs(b.y) + b.z - Math.abs(b.x - 26) / 8;
}

function buildCargo(): readonly CargoBox[] {
  interface Slot extends CargoBox {
    bay: number;
    key: number;
  }
  const out: Slot[] = [];
  let n = 0;
  BAYS.forEach((bay, b) => {
    const half = deckHalf(bay.x + BOX_40 / 2) - 0.9;
    const rows = Math.min(6, Math.floor(half / ROW));
    for (let r = -rows; r < rows; r += 1) {
      const y = (r + 0.5) * ROW;
      // Uneven tops: a column here and there a box short.
      const short = hash(b * 31 + r * 7 + 5) < 0.24 ? 1 : 0;
      const tiers = Math.max(1, bay.tiers - short);
      for (let k = 0; k < tiers; k += 1) {
        const z =
          TOKIO_STACKS.baseZ +
          (tokioSheerZ(bay.x) - tokioSheerZ(0)) +
          (k + 0.5) * BOX_H;
        const isPort = r >= 0;
        // Her port side goes first (she is thrown to port), a slice off
        // every bay at a time: from the outside in and the top down.
        const across = isPort ? rows - 1 - r : r + rows;
        const key =
          (isPort ? 0 : 100) +
          across / rows +
          (0.6 * (tiers - 1 - k)) / tiers +
          0.12 * hash(b * 17 + r * 3 + k);
        const isPair = hash(n * 3.7 + 1) < 0.16;
        const lengths = isPair ? [-1, 1] : [0];
        for (const s of lengths) {
          out.push({
            bay: b,
            key: key + (s > 0 ? 1e-4 : 0),
            x: bay.x + s * ((BOX_40 - BOX_20) / 2),
            y,
            z,
            length: s === 0 ? BOX_40 : BOX_20,
            colour: PAINTS[Math.floor(hash(n * 1.9 + 13) * PAINTS.length)],
            wave: 0,
            isToyBox: false,
          });
          n += 1;
        }
      }
    }
  });
  const inOrder = [...out].sort((a, b) => a.key - b.key);
  const waves = Math.floor(inOrder.length / BOXES_LOST);
  for (let w = 0; w < waves; w += 1) {
    const lost = inOrder.slice(w * BOXES_LOST, (w + 1) * BOXES_LOST);
    for (const box of lost) box.wave = w + 1;
    // The toy box: a full-size one on the outside, high in the first stack.
    const full = lost.filter((box) => box.length === BOX_40);
    const toy = full.reduce((a, b) => (toyRank(b) > toyRank(a) ? b : a));
    toy.isToyBox = true;
    toy.colour = TOY_BOX_COLOUR;
  }
  return out.map((s) => ({
    x: s.x,
    y: s.y,
    z: s.z,
    length: s.length,
    colour: s.colour,
    wave: s.wave,
    isToyBox: s.isToyBox,
  }));
}

export const CARGO: readonly CargoBox[] = buildCargo();

/** How many waves the deck load lasts. */
export const CARGO_WAVES = Math.max(...CARGO.map((b) => b.wave));

/** The boxes wave `n` (1 the real one) takes, by index into `CARGO`. */
export function boxesOfWave(n: number): number[] {
  return CARGO.flatMap((b, i) => (b.wave === n ? [i] : []));
}

/** Her upper deck's height, for what slides across it. */
export const CARGO_DECK_Z =
  TOKIO_DECKS.find((d) => d.name === "Upper")?.z ?? TOKIO_STACKS.baseZ;
