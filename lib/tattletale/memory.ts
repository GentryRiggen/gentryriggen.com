import { nookOf } from "./eye";
import type { ClueKind, KindId, Memory, Place, Round, Trust } from "./types";

/** What Gran takes from one round into the next. */

export const CLUE_KINDS: readonly ClueKind[] = [
  "wrong",
  "place",
  "many",
  "moved",
  "again",
  "hunch",
  "door",
  "prints",
  "dog",
  "noise",
  "stir",
  "giggle",
  "lost",
  "feet",
];

export const newTrust = (): Trust =>
  Object.fromEntries(CLUE_KINDS.map((k) => [k, 1])) as Trust;

export const newMemory = (): Memory => ({
  trust: newTrust(),
  been: {},
  hid: {},
  knowsSecret: false,
  pocket: [],
});

const FADES = 0.55;
/** Seconds. Shorter than this it was only trying one on. */
const A_WHILE = 6;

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
  if (last) been[last.kind] = (been[last.kind] ?? 0) + 1;
  // Everywhere you were something for a while, and not only the last of them.
  const folds = r.log.flatMap(({ event, t }) =>
    event.is === "fold" || event.is === "hid" ? [{ event, t }] : []
  );
  const nooks = new Set(
    folds.flatMap(({ event, t }, i) =>
      (event.is === "hid" || event.kind) &&
      (folds[i + 1]?.t ?? Infinity) - t > A_WHILE
        ? [nookOf(event.at)]
        : []
    )
  );
  for (const nook of nooks) hid[nook] = (hid[nook] ?? 0) + 1;
  return {
    trust,
    been,
    hid,
    knowsSecret: memory.knowsSecret,
    // What you had last, and not the night when you had nothing.
    pocket: r.pocket.length > 0 ? r.pocket.map((o) => o.kind) : memory.pocket,
  };
}

/** What you were when it ended, or last before that, and where. */
export function lastGuise(r: Round): { kind: KindId; at: Place } | null {
  const { kid } = r;
  if (!kid.as && kid.spot) return null;
  if (kid.as) return { kind: kid.as, at: { f: kid.at.f, x: kid.at.x } };
  for (let i = r.log.length - 1; i >= 0; i -= 1) {
    const { event } = r.log[i];
    if (event.is === "hid") return null;
    if (event.is === "fold" && event.kind)
      return { kind: event.kind, at: event.at };
  }
  return null;
}
