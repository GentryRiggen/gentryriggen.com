/**
 * Service records (0.77.0): every card you own counts its plays and kills
 * over every ranked battle and duel, and earns chevrons. Looks only: nothing
 * here changes a card's numbers. Pure.
 */

import { isCardId } from "../deck/rules";
import type { CardId } from "../battle/types";
import type { BattleTally, CardService, ServiceByCard } from "./tally";

/** Lifetime service by card (`SaveData.service`). */
export type ServiceRecords = ServiceByCard;

/** Points a tier needs, lowest first: tier 1 is at 10. */
export const SERVICE_TIERS: readonly number[] = [10, 30, 75, 150];

/** Each tier's name, tier 1 first. */
export const TIER_NAMES: readonly string[] = [
  "Blooded",
  "Seasoned",
  "Veteran",
  "Decorated",
];

/** The highest tier. */
export const TOP_TIER = SERVICE_TIERS.length;

/** More than any card will ever reach: a bigger stored count is junk. */
const MAX_COUNT = 1_000_000;

/** A card's points: plays and kills. */
export function servicePoints(record: CardService | undefined): number {
  return record ? record.p + record.k : 0;
}

/** The tier `points` earn: 0 (none) to `TOP_TIER`. */
export function serviceTier(points: number): number {
  return SERVICE_TIERS.filter((at) => points >= at).length;
}

/** A tier's name, or null for tier 0. */
export function tierName(tier: number): string | null {
  return tier >= 1 && tier <= TOP_TIER ? TIER_NAMES[tier - 1] : null;
}

/** The next tier from `points` and what it needs, or null at the top. */
export function nextTier(
  points: number
): { tier: number; name: string; at: number; toGo: number } | null {
  const tier = serviceTier(points) + 1;
  if (tier > TOP_TIER) return null;
  const at = SERVICE_TIERS[tier - 1];
  return { tier, name: TIER_NAMES[tier - 1], at, toGo: at - points };
}

/** A card whose tier rose, and the tier it reached. */
export interface Chevron {
  card: CardId;
  tier: number;
}

/**
 * `service` with a battle's tally added, and the cards whose tier rose
 * (in the order the tally lists them).
 */
export function addTally(
  service: ServiceRecords,
  tally: BattleTally
): { service: ServiceRecords; chevrons: Chevron[] } {
  const next: ServiceRecords = { ...service };
  const chevrons: Chevron[] = [];
  for (const [id, gained] of Object.entries(tally.cards)) {
    if (!gained || !isCardId(id)) continue;
    const was = service[id] ?? { p: 0, k: 0 };
    const now = {
      p: Math.min(MAX_COUNT, was.p + gained.p),
      k: Math.min(MAX_COUNT, was.k + gained.k),
    };
    next[id] = now;
    const tier = serviceTier(servicePoints(now));
    if (tier > serviceTier(servicePoints(was)))
      chevrons.push({ card: id, tier });
  }
  return { service: next, chevrons };
}

const count = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(MAX_COUNT, Math.max(0, Math.floor(v)))
    : 0;

/**
 * Stored service by card: ids this build knows, counts clamped, empty
 * records dropped. Anything unreadable reads as no service yet.
 */
export function parseService(v: unknown): ServiceByCard {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return {};
  const out: ServiceByCard = {};
  for (const [id, raw] of Object.entries(v as Record<string, unknown>)) {
    if (!isCardId(id) || typeof raw !== "object" || raw === null) continue;
    const { p, k } = raw as { p?: unknown; k?: unknown };
    const record = { p: count(p), k: count(k) };
    if (record.p + record.k > 0) out[id] = record;
  }
  return out;
}
