import type { Ship } from "../model/types";
import { parseShip } from "./schema";

/**
 * Reading what Ship Builder stores, without touching storage: the game's
 * load functions (`local.ts`) and its account save (`../cloudSave.ts`) both
 * read through here, so the account sees a save exactly as the game would.
 */

export interface SavedShip {
  id: string;
  name: string;
  savedAt: number;
  ship: Ship;
  /** Parts that no longer fit and were removed from `ship` on load. */
  dropped: number;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The autosave's stored value read; "invalid" when this build can't. */
export type ParsedAutosave =
  | { kind: "ok"; ship: Ship; savedId: string | null; dropped: number }
  | { kind: "invalid" };

export function parseAutosave(raw: unknown): ParsedAutosave {
  const parsed = isRecord(raw) ? parseShip(raw.ship) : null;
  if (!isRecord(raw) || !parsed?.ok) return { kind: "invalid" };
  const savedId = typeof raw.savedId === "string" ? raw.savedId : null;
  return { kind: "ok", ship: parsed.ship, savedId, dropped: parsed.dropped };
}

/**
 * Validation happens only here, on read. Writers work on the raw stored
 * entries so that anything this build can't parse (a newer deploy's format,
 * or data tripped by a rules bug) survives untouched.
 */
export function parseShipList(raw: unknown): SavedShip[] {
  if (!Array.isArray(raw)) return [];
  const newestById = new Map<string, SavedShip>();
  for (const entry of raw) {
    const parsed = parseEntry(entry);
    if (!parsed) continue;
    const existing = newestById.get(parsed.id);
    if (existing && existing.savedAt >= parsed.savedAt) continue;
    newestById.set(parsed.id, parsed);
  }
  return [...newestById.values()].sort((a, b) => b.savedAt - a.savedAt);
}

export function parseEntry(entry: unknown): SavedShip | null {
  if (!isRecord(entry) || typeof entry.id !== "string") return null;
  const parsed = parseShip(entry.ship);
  if (!parsed.ok) return null;
  return {
    id: entry.id,
    // The validated ship name is length-checked; entry.name is not.
    name: parsed.ship.name,
    savedAt: finiteSavedAt(entry.savedAt),
    ship: parsed.ship,
    dropped: parsed.dropped,
  };
}

/** A bad timestamp sorts the entry last rather than hiding a good ship. */
function finiteSavedAt(savedAt: unknown): number {
  return typeof savedAt === "number" && Number.isFinite(savedAt) ? savedAt : 0;
}
