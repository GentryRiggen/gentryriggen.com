/**
 * Firestore REST's typed values, both ways, for the nightly roll-up
 * (scripts/hardpoint-rollup.mjs), which talks to Firestore with fetch and
 * a short-lived token instead of an SDK. Pure.
 *
 * What comes back is plain data for a parser (`parseRecord`), never
 * trusted as it is: an unknown type becomes undefined, and map keys are
 * set with `Object.fromEntries` (own properties, so "__proto__" is just a
 * key).
 */

export type RestValue = Record<string, unknown>;

/** One REST value as plain data: integers as numbers. */
export function fromRestValue(v: unknown): unknown {
  if (typeof v !== "object" || v === null) return undefined;
  const value = v as RestValue;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("nullValue" in value) return null;
  if ("integerValue" in value) {
    const n = Number(value.integerValue);
    return Number.isSafeInteger(n) ? n : undefined;
  }
  if ("doubleValue" in value) {
    const n = Number(value.doubleValue);
    return Number.isFinite(n) ? n : undefined;
  }
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) {
    const list = (value.arrayValue as { values?: unknown } | null)?.values;
    return Array.isArray(list) ? list.map(fromRestValue) : [];
  }
  if ("mapValue" in value) {
    return fromRestFields(
      (value.mapValue as { fields?: unknown } | null)?.fields
    );
  }
  return undefined;
}

/** A REST doc's `fields` as a plain object. */
export function fromRestFields(fields: unknown): Record<string, unknown> {
  if (typeof fields !== "object" || fields === null) return {};
  return Object.fromEntries(
    Object.entries(fields).map(([key, v]) => [key, fromRestValue(v)])
  );
}

/** Flat fields (strings, whole numbers, booleans) as REST `fields`. */
export function toRestFields(
  data: Record<string, string | number | boolean>
): Record<string, RestValue> {
  return Object.fromEntries(
    Object.entries(data).map(([key, v]) => {
      if (typeof v === "string") return [key, { stringValue: v }];
      if (typeof v === "boolean") return [key, { booleanValue: v }];
      if (!Number.isSafeInteger(v)) {
        throw new Error(`${key} isn't a whole number`);
      }
      return [key, { integerValue: String(v) }];
    })
  );
}
