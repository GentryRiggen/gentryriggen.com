/**
 * The season clock applied to a save (0.21.0): when the clock has moved
 * past the save's season, that season ends (./seasons.ts `endSeason`):
 * every ladder drops, Warlords earn a mark, the Hall gets a record and the
 * end scene waits to show. Lazy and idempotent: run on every load (and
 * now and then while the game stays open), it only ever changes a save
 * once per new season. A clock set back changes nothing; a season ended
 * is never undone.
 */

import type { SaveData } from "../save";
import { endSeason, seasonAt } from "./seasons";

export function catchUpSeason(save: SaveData, nowMs: number): SaveData {
  const next = seasonAt(nowMs);
  if (next <= save.seasons.current) return save;
  const end = endSeason(
    save.career.ladders,
    save.seasons,
    save.career.unlocked,
    next
  );
  return {
    ...save,
    career: { ...save.career, ladders: end.ladders },
    seasons: end.seasons,
  };
}
