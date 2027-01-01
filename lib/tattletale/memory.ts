import type { ClueKind, KindId, Memory, Round, Trust } from "./types";

/** What Gran takes from one round into the next. */

export const CLUE_KINDS: readonly ClueKind[] = [
  "wrong",
  "many",
  "moved",
  "again",
  "door",
  "prints",
  "dark",
  "dog",
  "noise",
  "stir",
  "giggle",
  "lost",
];

export const newTrust = (): Trust =>
  Object.fromEntries(CLUE_KINDS.map((k) => [k, 1])) as Trust;

export const newMemory = (): Memory => ({
  trust: newTrust(),
  been: {},
  hid: {},
  knowsSecret: false,
});

const FADES = 0.55;

/** She saw what you were: you came out, or she pulled you out. */
export function learn(r: Round): Memory {
  const { memory } = r.gran.mind;
  const trust = { ...memory.trust };
  for (const k of CLUE_KINDS)
    trust[k] +=
      Math.sign(1 - trust[k]) * Math.min(0.14, Math.abs(1 - trust[k]));
  const been: Memory["been"] = {};
  for (const [kind, n] of Object.entries(memory.been) as [KindId, number][])
    if (n * FADES > 0.15) been[kind] = n * FADES;
  const hid: Memory["hid"] = {};
  for (const [spot, n] of Object.entries(memory.hid))
    if (n * FADES > 0.15) hid[spot] = n * FADES;
  const last = lastGuise(r);
  if (last?.kind) been[last.kind] = (been[last.kind] ?? 0) + 1;
  if (last?.spot) hid[last.spot] = (hid[last.spot] ?? 0) + 1;
  return { trust, been, hid, knowsSecret: memory.knowsSecret };
}

/** What you were when it ended, or last before that. */
export function lastGuise(r: Round): { kind?: KindId; spot?: string } | null {
  if (r.kid.as) return { kind: r.kid.as };
  if (r.kid.spot) return { spot: r.kid.spot };
  for (let i = r.log.length - 1; i >= 0; i -= 1) {
    const { event } = r.log[i];
    if (event.is === "fold" && event.kind) return { kind: event.kind };
    if (event.is === "hid") return { spot: event.spot };
  }
  return null;
}
