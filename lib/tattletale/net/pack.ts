import type { Json } from "./types";

/**
 * Small words for the wire. What a device sees is sent as the difference from
 * the last thing it said it had, so a still room costs next to nothing and a
 * lost word costs nothing at all: the next one doesn't build on it.
 */

const isBag = (v: Json): v is { [key: string]: Json } =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A copy with no number finer than a thousandth. */
export function slim<T>(v: T): T & Json {
  return slimmed(v as Json) as T & Json;
}
function slimmed(v: Json): Json {
  if (typeof v === "number") return Math.round(v * 1000) / 1000;
  if (Array.isArray(v)) return v.map(slimmed);
  if (!isBag(v)) return v;
  const out: { [key: string]: Json } = {};
  for (const k of Object.keys(v))
    if (v[k] !== undefined) out[k] = slimmed(v[k]);
  return out;
}

/**
 * From one to another. `[v]` is "this instead"; `{k: …}` is "the same but for
 * these", of a list or a bag; under "" are the keys that are gone.
 */
export type Patch = [Json] | { [key: string]: Patch | string[] };

/** undefined: nothing is different. */
export function diff(a: Json, b: Json): Patch | undefined {
  if (a === b) return undefined;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    const out: { [key: string]: Patch } = {};
    let is = 0;
    for (let i = 0; i < b.length; i += 1) {
      const d = diff(a[i], b[i]);
      if (d) {
        out[i] = d;
        is += 1;
      }
    }
    return is === 0 ? undefined : is === b.length ? [b] : out;
  }
  if (!isBag(a) || !isBag(b)) return [b];
  const out: { [key: string]: Patch | string[] } = {};
  let is = false;
  for (const k of Object.keys(b)) {
    const d = Object.prototype.hasOwnProperty.call(a, k)
      ? diff(a[k], b[k])
      : ([b[k]] as Patch);
    if (d) {
      out[k] = d;
      is = true;
    }
  }
  const gone = Object.keys(a).filter(
    (k) => !Object.prototype.hasOwnProperty.call(b, k)
  );
  if (gone.length) out[""] = gone;
  return is || gone.length ? out : undefined;
}

/** Throws on anything `diff` couldn't have said. */
export function patched(a: Json, by: unknown): Json {
  if (by === undefined) return a;
  if (Array.isArray(by)) {
    if (by.length !== 1) throw new Error("not a patch");
    return by[0] as Json;
  }
  if (typeof by !== "object" || by === null || typeof a !== "object" || !a)
    throw new Error("not a patch");
  const changes = by as Record<string, unknown>;
  if (Array.isArray(a)) {
    const out = [...a];
    for (const k of Object.keys(changes)) {
      if (!/^\d{1,5}$/.test(k) || Number(k) >= a.length)
        throw new Error("not a patch");
      out[Number(k)] = patched(a[Number(k)], changes[k]);
    }
    return out;
  }
  const out = { ...a };
  for (const k of Object.keys(changes)) {
    if (k === "__proto__") throw new Error("not a patch");
    if (k === "") {
      const gone = changes[k];
      if (!Array.isArray(gone)) throw new Error("not a patch");
      for (const g of gone) delete out[String(g)];
    } else
      out[k] = patched(
        Object.prototype.hasOwnProperty.call(a, k) ? a[k] : null,
        changes[k]
      );
  }
  return out;
}

/** What somebody did, tick by tick, with the repeats counted. */
export type Runs = [number, Json][];

export function runsOf(inputs: readonly Json[]): Runs {
  const out: Runs = [];
  let last = "";
  for (const input of inputs) {
    const now = JSON.stringify(input);
    if (out.length && now === last) out[out.length - 1][0] += 1;
    else out.push([1, input]);
    last = now;
  }
  return out;
}

/** And back; no more than `most`, whatever it says. */
export function inputsOf(runs: unknown, most: number): Json[] {
  const out: Json[] = [];
  if (!Array.isArray(runs)) return out;
  for (const run of runs as unknown[]) {
    if (!Array.isArray(run) || !Number.isInteger(run[0])) break;
    for (let n = run[0] as number; n > 0 && out.length < most; n -= 1)
      out.push(run[1] as Json);
  }
  return out;
}

/** One of ours says about 30 quick words a second, and hardly any sure ones. */
const A_SECOND = 100;
/** What may come at once, when a wire or a device has been held up. */
const AT_ONCE = 600;
/** What one sure word counts for: each may be told to everybody. */
const SURE = 20;
/** And so many letters count for one more. */
const LETTERS = 2000;
const MOST_TEXT = 20_000;

/** Somebody saying far more than any of ours would. */
export class Flood {
  private much = 0;
  private at = 0;
  /** True: enough of that. */
  hears(text: string, isSure: boolean, now: number): boolean {
    this.much = Math.max(0, this.much - ((now - this.at) / 1000) * A_SECOND);
    this.at = now;
    this.much +=
      text.length > MOST_TEXT
        ? AT_ONCE
        : (isSure ? SURE : 1) + text.length / LETTERS;
    return this.much > AT_ONCE;
  }
}

/** Reads a word from the wire; null if it isn't one. */
export function heard(text: string): { [key: string]: Json } | null {
  try {
    const v = JSON.parse(text) as Json;
    return isBag(v) ? v : null;
  } catch {
    return null;
  }
}
