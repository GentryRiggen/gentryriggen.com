import type { CASTLE_MARKS } from "@/lib/tides-out/far/castle";
import { ball, plain, Sculpt, type Model } from "../kit";

const stub = (): Model => {
  const s = new Sculpt();
  s.add(ball(), plain(0x888888));
  return { body: s.done() };
};

/** What stands there. */
export const CASTLE_MODELS: Readonly<
  Record<(typeof CASTLE_MARKS)[number], () => Model>
> = {
  sandcastle: stub,
  giantbucket: stub,
  giantspade: stub,
  deckchair: stub,
};
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const CASTLE_PROPS: Readonly<
  Record<"sandpie" | "giantshell", () => Model>
> = {
  sandpie: stub,
  giantshell: stub,
};
