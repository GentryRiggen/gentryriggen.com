import { COLORS, COLOR_IDS, type ColorId } from "@/lib/tides-out/colors";
import type { Livery, ShipSpec } from "./types";

/**
 * Car colours (1.105): the 24 paints of the Tide's Out garage, on every
 * ship. As on a car there are two: her hull's, and the other bits'. Every
 * pair is a paint, so they are made from the id when asked for
 * ("car-cherry-snow"), never listed on her spec: a new ship, or a new
 * colour in the garage, joins with no change here.
 */
export interface CarPaint {
  hull: ColorId;
  bits: ColorId;
}

const ID = /^car-([a-z]+)-([a-z]+)$/;
const isColor = (id: string): id is ColorId =>
  (COLOR_IDS as readonly string[]).includes(id);

export function carPaintId({ hull, bits }: CarPaint): string {
  return `car-${hull}-${bits}`;
}

/** The two colours in a car paint's id, or null for any other paint. */
export function carPaintOf(id: string | null | undefined): CarPaint | null {
  const m = ID.exec(id ?? "");
  if (!m || !isColor(m[1]) || !isColor(m[2])) return null;
  return { hull: m[1], bits: m[2] };
}

const channels = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

/** The garage's colour closest to `c` (sRGB). */
export function nearestColor(c: number): ColorId {
  const want = channels(c);
  const off = (id: ColorId) =>
    channels(COLORS[id].hex).reduce((a, v, i) => a + (v - want[i]) ** 2, 0);
  return COLOR_IDS.reduce((best, id) => (off(id) < off(best) ? id : best));
}

/**
 * The car paint to start from: hers now when it is one, else the two
 * closest to what she wears, so the first tap changes one thing only.
 */
export function carPaintFrom(now: Livery): CarPaint {
  return (
    carPaintOf(now.id) ?? {
      hull: nearestColor(now.look.hull),
      bits: nearestColor(now.look.funnel),
    }
  );
}

/** `c` times `k`: the same paint, darker. */
const shade = (c: number, k: number) =>
  channels(c).reduce((sum, v) => sum * 256 + Math.round(v * k), 0);

/**
 * The last one made for each ship: reading it every frame makes nothing,
 * and a child trying all 576 keeps one.
 */
const made = new WeakMap<ShipSpec, Livery>();

/** Car paint `id` on this ship, or undefined for any other id. */
export function carLivery(
  spec: ShipSpec,
  id: string | null | undefined
): Livery | undefined {
  const pair = carPaintOf(id);
  if (!pair || !spec.liveries || spec.liveries.length < 2) return undefined;
  const last = made.get(spec);
  if (last?.id === id) return last;
  const hull = COLORS[pair.hull];
  const bits = COLORS[pair.bits];
  // Over the livery her fun paints are over (a hull with no dazzle or
  // hospital band), her funnels' tops its own (the Ice Cream Ship's cherry).
  const from = spec.liveries.find((l) => l.fun)?.fun?.from;
  const under =
    spec.liveries.find((l) => (from ? l.id === from : l.default)) ??
    spec.liveries[0];
  const top = under.look.top;
  const livery: Livery = {
    id: carPaintId(pair),
    label:
      pair.hull === pair.bits
        ? `${hull.name} all over`
        : `${hull.name} and ${bits.name.toLowerCase()}`,
    year: spec.year,
    sources: ["Just for fun: the car colours from Tide's Out"],
    swatches: [hull.hex, bits.hex],
    funnelPaint: { funnel: bits.hex, top },
    look: { hull: hull.hex, funnel: bits.hex, top },
    fun: {
      from: under.id,
      paint: {
        topsides: hull.hex,
        bottom: shade(hull.hex, 0.62),
        sheerLine: bits.hex,
        funnel: bits.hex,
        funnelTop: top,
      },
    },
  };
  made.set(spec, livery);
  return livery;
}
