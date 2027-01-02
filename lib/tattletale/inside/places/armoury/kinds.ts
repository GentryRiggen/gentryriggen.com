import type { Kind } from "../types";
import { ARMOURY_BODIES } from "./room";

/** Ten things to be in the armoury, every one of them kept in a row. */
const KINDS: Readonly<Record<string, Omit<Kind, "bodies" | "size">>> = {
  helmet: { habit: { on: ["table", "shelf"] }, name: "A helmet" },
  shield: { habit: { on: ["shelf", "floor"] }, name: "A shield" },
  greaves: { habit: { on: ["seat", "shelf"] }, name: "A pair of metal boots" },
  goblet: { habit: { on: ["table"], isRound: true }, name: "A goblet" },
  drum: { habit: { on: ["floor"], isRound: true }, name: "A drum" },
  barrel: { habit: { on: ["floor"], isRound: true }, name: "A barrel" },
  banner: { habit: { on: ["floor"] }, name: "A banner" },
  lute: { habit: { on: ["shelf"] }, name: "A lute" },
  lantern: { habit: { on: ["shelf", "floor"] }, name: "A lantern" },
  jug: { habit: { on: ["shelf", "table"] }, name: "A jug" },
};

export const ARMOURY_KINDS: Readonly<Record<string, Kind>> = Object.fromEntries(
  Object.entries(KINDS).map(([kind, of]): [string, Kind] => [
    kind,
    { ...of, size: 1, bodies: ARMOURY_BODIES[kind] },
  ])
);
