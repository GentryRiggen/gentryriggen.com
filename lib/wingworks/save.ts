// The versioned save. Damaged saves are salvaged and backed up, never wiped.
import { hasOwn } from "@/lib/game-kit/compat";
import { ROOT_UID, type PlaneDesign } from "./build/design";
import type { PlacedPart } from "./build/layout";
import { JOB_IDS, type JobId } from "./jobs/jobs";
import { PARTS } from "./parts/catalog";
import type { PartId } from "./parts/types";
import { DISCOVERY_IDS, type DiscoveryId } from "./progress/discovery";
import { MAX_STARS, STARTING_KIT } from "./progress/unlocks";
import { starterPlane } from "./starter";

export const SAVE_KEY = "wingworks:v1";
export const BACKUP_PREFIX = "wingworks:backup:";
export const BACKUPS_KEPT = 3;
export const MAX_NAME_LENGTH = 24;
const MAX_PLANES = 50;
const MAX_PARTS = 400;

export interface Settings {
  sound: boolean;
  mirror: boolean;
}
/** What 0.1 to 0.3 saved. */
export interface SaveDataV1 {
  schema: 1;
  settings: Settings;
  planes: PlaneDesign[];
  current: string | null;
}
export interface SaveData extends Omit<SaveDataV1, "schema"> {
  schema: 2;
  /** Best stars per job (1 to 3); a job with none is missing. */
  stars: Partial<Record<JobId, 1 | 2 | 3>>;
  /** Discoveries made, each once. */
  found: DiscoveryId[];
  /** Parts that stay open whatever the stars (grandfathered from 0.3). */
  extraParts: PartId[];
  /** The star total last shown on the unlock card. */
  shownStars: number;
}

/** A 0.3 save keeps every part its planes use: none is ever locked away. */
export function migrate1to2(v1: SaveDataV1): SaveData {
  const kit = new Set<PartId>(STARTING_KIT);
  const extra = new Set<PartId>();
  for (const plane of v1.planes)
    for (const p of plane.parts) if (!kit.has(p.part)) extra.add(p.part);
  return {
    ...v1,
    schema: 2,
    stars: {},
    found: [],
    extraParts: [...extra],
    shownStars: 0,
  };
}

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function emptySave(now: number): SaveData {
  const starter = starterPlane("starter", now);
  return {
    schema: 2,
    settings: { sound: true, mirror: true },
    planes: [starter],
    current: starter.id,
    stars: {},
    found: [],
    extraParts: [],
    shownStars: 0,
  };
}

function parseName(v: unknown): string {
  const s = typeof v === "string" ? v.trim() : "";
  return (s || "My plane").slice(0, MAX_NAME_LENGTH);
}

/** Returns the design, or null when it has no cockpit root. */
function parseDesign(v: unknown, now: number): PlaneDesign | null {
  if (!isObj(v) || typeof v.id !== "string" || !v.id || v.id.length > 64) {
    return null;
  }
  const raw = Array.isArray(v.parts) ? v.parts.slice(0, MAX_PARTS) : [];
  const root = raw.find(
    (p) =>
      isObj(p) &&
      p.uid === ROOT_UID &&
      typeof p.part === "string" &&
      hasOwn(PARTS, p.part) &&
      PARTS[p.part as PlacedPart["part"]].cockpit === true &&
      p.parent === null
  );
  if (!root) return null;
  // Keep a part only when its id is known and its parent was kept: unknown
  // parts take their subtrees with them. Parents come before children in a
  // design, but loop to a fixed point so an odd order still works.
  const kept = new Map<string, PlacedPart>();
  const entries = raw.filter(isObj);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of entries) {
      if (typeof p.uid !== "string" || !p.uid || kept.has(p.uid)) continue;
      if (typeof p.part !== "string" || !hasOwn(PARTS, p.part)) continue;
      const isRoot = p.uid === ROOT_UID;
      if (isRoot ? p !== root : typeof p.parent !== "string") continue;
      if (!isRoot && !kept.has(p.parent as string)) continue;
      kept.set(p.uid, {
        uid: p.uid,
        part: p.part as PlacedPart["part"],
        parent: isRoot ? null : (p.parent as string),
        socket: typeof p.socket === "string" ? p.socket : null,
        pose:
          typeof p.pose === "number" && Number.isFinite(p.pose) ? p.pose : 0,
        ...(typeof p.twin === "string" ? { twin: p.twin } : {}),
      });
      grew = true;
    }
  }
  const parts = [...kept.values()].map((p) => {
    if (p.twin === undefined || kept.has(p.twin)) return p;
    const { twin: _gone, ...rest } = p;
    void _gone;
    return rest;
  });
  const updatedAt =
    typeof v.updatedAt === "number" && Number.isFinite(v.updatedAt)
      ? v.updatedAt
      : now;
  return { id: v.id, name: parseName(v.name), parts, updatedAt };
}

/** Progress fields of a schema 2 save; true in `ok` when nothing was cut. */
function parseProgress(json: Json): {
  progress: Pick<SaveData, "stars" | "found" | "extraParts" | "shownStars">;
  ok: boolean;
} {
  let ok = true;
  const stars: SaveData["stars"] = {};
  if (isObj(json.stars)) {
    for (const [k, v] of Object.entries(json.stars)) {
      const id = JOB_IDS.find((j) => j === k);
      if (!id || typeof v !== "number" || !Number.isFinite(v)) {
        ok = false;
        continue;
      }
      const n = Math.min(3, Math.floor(v));
      if (n < 1) {
        if (v !== 0) ok = false;
        continue;
      }
      if (n !== v) ok = false;
      stars[id] = n as 1 | 2 | 3;
    }
  } else if (json.stars !== undefined) ok = false;
  const found: DiscoveryId[] = [];
  if (Array.isArray(json.found)) {
    for (const v of json.found) {
      const id = DISCOVERY_IDS.find((d) => d === v);
      if (id && !found.includes(id)) found.push(id);
      else ok = false;
    }
  } else if (json.found !== undefined) ok = false;
  const extraParts: PartId[] = [];
  if (Array.isArray(json.extraParts)) {
    for (const v of json.extraParts) {
      if (typeof v === "string" && hasOwn(PARTS, v)) {
        if (!extraParts.includes(v as PartId)) extraParts.push(v as PartId);
      } else ok = false;
    }
  } else if (json.extraParts !== undefined) ok = false;
  let shownStars = 0;
  if (typeof json.shownStars === "number" && Number.isFinite(json.shownStars)) {
    shownStars = Math.max(0, Math.min(MAX_STARS, Math.floor(json.shownStars)));
    if (shownStars !== json.shownStars) ok = false;
  } else if (json.shownStars !== undefined) ok = false;
  return { progress: { stars, found, extraParts, shownStars }, ok };
}

export function parseSave(
  raw: string | null,
  now: number
): { data: SaveData; salvaged: boolean } {
  if (raw === null) return { data: emptySave(now), salvaged: false };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { data: emptySave(now), salvaged: true };
  }
  if (!isObj(json)) return { data: emptySave(now), salvaged: true };

  // A 0.3 save is backed up before it is first written as schema 2.
  let salvaged = json.schema !== 2;
  const planes: PlaneDesign[] = [];
  const rawPlanes = Array.isArray(json.planes) ? json.planes : [];
  if (!Array.isArray(json.planes)) salvaged = true;
  for (const p of rawPlanes.slice(0, MAX_PLANES)) {
    const d = parseDesign(p, now);
    if (!d || planes.some((q) => q.id === d.id)) {
      salvaged = true;
      continue;
    }
    const rawD = p as Json;
    if (
      d.name !== rawD.name ||
      d.parts.length !== (rawD.parts as unknown[]).length
    ) {
      salvaged = true;
    }
    planes.push(d);
  }
  if (planes.length === 0) {
    if (rawPlanes.length > 0) salvaged = true;
    planes.push(starterPlane("starter", now));
  }
  const s = isObj(json.settings) ? json.settings : {};
  const current =
    typeof json.current === "string" &&
    planes.some((p) => p.id === json.current)
      ? json.current
      : (planes[0]?.id ?? null);
  if (current !== json.current) salvaged = true;
  const v1: SaveDataV1 = {
    schema: 1,
    settings: {
      sound: typeof s.sound === "boolean" ? s.sound : true,
      mirror: typeof s.mirror === "boolean" ? s.mirror : true,
    },
    planes,
    current,
  };
  if (json.schema === 1) return { data: migrate1to2(v1), salvaged };
  const { progress, ok } = parseProgress(json);
  if (!ok) salvaged = true;
  return { data: { ...v1, schema: 2, ...progress }, salvaged };
}

/** True when the raw value is safe in a backup slot (new or already there). */
function backUp(raw: string, storage: Storage, now: number): boolean {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(BACKUP_PREFIX)) keys.push(k);
    }
    if (keys.some((k) => storage.getItem(k) === raw)) return true;
    storage.setItem(`${BACKUP_PREFIX}${now}`, raw);
    keys.push(`${BACKUP_PREFIX}${now}`);
    const stamp = (k: string) => Number(k.slice(BACKUP_PREFIX.length)) || 0;
    keys.sort((a, b) => stamp(b) - stamp(a));
    for (const k of keys.slice(BACKUPS_KEPT)) storage.removeItem(k);
    return true;
  } catch {
    // Storage is full or blocked: the raw value stays where it is.
    return false;
  }
}

/**
 * Reads the save; a damaged raw value is backed up first, never wiped.
 * `writable` is false when the read failed or the damaged value could not be
 * backed up: the game then plays in memory and never overwrites the main key.
 */
export function loadSaveChecked(
  storage: Storage,
  now: number
): { data: SaveData; writable: boolean } {
  let raw: string | null = null;
  try {
    raw = storage.getItem(SAVE_KEY);
  } catch {
    return { data: emptySave(now), writable: false };
  }
  const { data, salvaged } = parseSave(raw, now);
  const backedUp = !(salvaged && raw !== null) || backUp(raw, storage, now);
  return { data, writable: backedUp };
}

export function loadSave(storage: Storage, now: number): SaveData {
  return loadSaveChecked(storage, now).data;
}

/** Writes the save; returns false (never throws) if storage refuses. */
export function writeSave(storage: Storage, data: SaveData): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
