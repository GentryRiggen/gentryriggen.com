/** Which way each of them likes to look: kept on this device. */
export const VIEW_KEY = "tattletale:inside:view:v1";

export type Views = Record<"hide" | "seek", "out" | "eyes">;

/** Who hides sees the whole house at first, who seeks their own eyes. */
export const FIRST: Views = { hide: "out", seek: "eyes" };

export function parseViews(raw: string | null): Views {
  const out = { ...FIRST };
  try {
    const all: unknown = raw ? JSON.parse(raw) : null;
    if (typeof all !== "object" || all === null) return out;
    for (const role of ["hide", "seek"] as const) {
      const v = (all as Record<string, unknown>)[role];
      if (v === "out" || v === "eyes") out[role] = v;
    }
  } catch {
    // Spoilt: as at first.
  }
  return out;
}
