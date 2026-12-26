import { movieChapters } from "@/lib/shipwreck/movie";
import { stageSpec, type PlaybackState } from "@/lib/shipwreck/playback";
import {
  firstHitS,
  sinceText,
  storyClockText,
  storyOf,
} from "@/lib/shipwreck/story";
import { finalName, type ShipStyle } from "@/lib/shipwreck/style";

/**
 * What a photo says under the picture (1.59, "Snap a photo"): her name (or
 * the player's own name for her), the time the game shows, and a few words
 * of what is happening. All from data the game already has; nothing typed
 * ever leaves the device (the picture only goes where the player shares it).
 */
export interface PhotoFacts {
  /** "Titanic", or the name the player gave her in "Make her yours". */
  name: string;
  /** "11:40 PM", "Day 2 · 7:12 AM", or "93 m down" on a dive. */
  when: string;
  /** "Iceberg!", "Lifeboats away", "Diving down to her wreck". */
  caption: string;
}

type FactsState = Pick<
  PlaybackState,
  | "ship"
  | "wreck"
  | "ram"
  | "bowStays"
  | "steeringWorks"
  | "fireNeverStarts"
  | "iceLetsGo"
  | "leaksPlugged"
  | "track"
  | "t"
  | "realT"
  | "openings"
  | "hits"
  | "waveRun"
  | "fireRun"
  | "dive"
  | "float"
>;

/** Her name on the card: the player's own when she has one, else hers. */
export function photoName(shipName: string, style: ShipStyle | null): string {
  const own = style?.name ? finalName(style.name.text) : "";
  return own || shipName;
}

/**
 * How long after a chapter card (shown s) its words still caption a photo;
 * later, the HUD's own line ("22 min after the iceberg") says it better.
 */
export const CAPTION_FRESH_S = 180;

/**
 * The few words for the moment: the movie's chapter card playback has
 * just passed ("Lifeboats away"), else the line under the HUD's clock
 * ("22 min after the iceberg"). A dive says it is a dive.
 */
export function photoCaption(s: FactsState): string {
  if (s.dive.phase !== "off") return "Diving down to her wreck";
  if (s.float.on) return "Afloat on the wreckage";
  const spec = stageSpec(s);
  const hits = Math.max(1, s.hits.length);
  const since = () => {
    const clockT = spec.clockLapse
      ? Math.floor(s.realT)
      : Math.floor(s.realT / 60) * 60;
    return sinceText(clockT, spec, s.hits.length, firstHitS(s.openings));
  };
  if (!s.track) return s.t < 0 ? storyOf(spec, hits).justBefore : since();
  const chapters = movieChapters(s.track, spec, {
    openings: s.openings,
    hits,
    ...(s.waveRun ? { wave: s.waveRun } : {}),
    ...(s.fireRun ? { fire: s.fireRun } : {}),
  });
  let last: { t: number; words: string } | null = null;
  for (const c of chapters) if (c.t <= s.t + 1e-6) last = c;
  if (last && s.t - last.t <= CAPTION_FRESH_S) return last.words;
  return since();
}

/**
 * The card's facts for the moment on the stage. `depthM` is the dive's
 * depth gauge (the scene's), used only while diving.
 */
export function photoFacts(
  s: FactsState,
  style: ShipStyle | null,
  depthM: number | null = null
): PhotoFacts {
  const spec = stageSpec(s);
  const diving = s.dive.phase !== "off";
  const when =
    diving && depthM !== null && Number.isFinite(depthM)
      ? `${Math.max(0, Math.round(depthM))} m down`
      : storyClockText(spec, s.realT);
  return {
    name: photoName(spec.name, style),
    when,
    caption: photoCaption(s),
  };
}
