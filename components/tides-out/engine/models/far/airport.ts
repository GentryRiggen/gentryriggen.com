import type { AIRPORT_MARKS } from "@/lib/tides-out/far/airport";
import { ball, plain, Sculpt, type Model } from "../kit";

const stub = (): Model => {
  const s = new Sculpt();
  s.add(ball(), plain(0x888888));
  return { body: s.done() };
};

/** What stands there. */
export const AIRPORT_MODELS: Readonly<
  Record<(typeof AIRPORT_MARKS)[number], () => Model>
> = {
  jumbojet: stub,
  controltower: stub,
  hangar: stub,
  seaplane: stub,
};
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const AIRPORT_PROPS: Readonly<
  Record<"suitcase" | "runwaylight", () => Model>
> = {
  suitcase: stub,
  runwaylight: stub,
};
