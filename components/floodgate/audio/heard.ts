import { LINE_IDS, type LineId } from "@/lib/floodgate/voice/lines";

/**
 * When each line was last heard, kept on the device: or every visit would
 * begin with the same few of many.
 */
const KEY = "floodgate:ui:heard";
/** Kept in minutes; enough to know which was longest ago. */
const MINUTE = 60_000;

export function heardBefore(): Map<LineId, number> {
  const heard = new Map<LineId, number>();
  const now = Date.now();
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (typeof kept !== "object" || kept === null) return heard;
    for (const [id, at] of Object.entries(kept))
      // A clock that was put back would keep her quiet for years.
      if (typeof at === "number" && LINE_IDS.includes(id) && at * MINUTE < now)
        heard.set(id, at * MINUTE);
  } catch {
    // A private window: then it starts from none.
  }
  return heard;
}

export function noteHeard(
  heard: Map<LineId, number>,
  id: LineId,
  now: number
): void {
  heard.set(id, now);
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(
        Object.fromEntries(
          [...heard].map(([one, at]) => [one, Math.floor(at / MINUTE)])
        )
      )
    );
  } catch {
    // Full, or not allowed: she may repeat herself.
  }
}
