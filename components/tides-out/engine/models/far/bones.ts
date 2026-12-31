import type { BONES_MARKS } from "@/lib/tides-out/far/bones";
import { ball, plain, Sculpt, type Model } from "../kit";

const stub = (): Model => {
  const s = new Sculpt();
  s.add(ball(), plain(0x888888));
  return { body: s.done() };
};

/** What stands there. */
export const BONES_MODELS: Readonly<
  Record<(typeof BONES_MARKS)[number], () => Model>
> = {
  trexbones: stub,
  longneckbones: stub,
  dinoskull: stub,
  dinonest: stub,
};
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const BONES_PROPS: Readonly<Record<"fern" | "dinoegg", () => Model>> = {
  fern: stub,
  dinoegg: stub,
};
