import type { CANYON_MARKS } from "@/lib/tides-out/far/canyon";
import { ball, plain, Sculpt, type Model } from "../kit";

const stub = (): Model => {
  const s = new Sculpt();
  s.add(ball(), plain(0x888888));
  return { body: s.done() };
};

/** What stands there. */
export const CANYON_MODELS: Readonly<
  Record<(typeof CANYON_MARKS)[number], () => Model>
> = {
  rockarch: stub,
  mesa: stub,
  hoodoos: stub,
  goldmine: stub,
};
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const CANYON_PROPS: Readonly<Record<"redrock" | "cactus", () => Model>> =
  {
    redrock: stub,
    cactus: stub,
  };
