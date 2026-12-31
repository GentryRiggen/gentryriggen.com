import type { CITY_MARKS } from "@/lib/tides-out/far/city";
import { ball, plain, Sculpt, type Model } from "../kit";

const stub = (): Model => {
  const s = new Sculpt();
  s.add(ball(), plain(0x888888));
  return { body: s.done() };
};

/** What stands there. */
export const CITY_MODELS: Readonly<
  Record<(typeof CITY_MARKS)[number], () => Model>
> = {
  colossus: stub,
  citygate: stub,
  arena: stub,
  aqueduct: stub,
};
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const CITY_PROPS: Readonly<Record<"urn" | "columnbit", () => Model>> = {
  urn: stub,
  columnbit: stub,
};
