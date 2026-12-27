import type { PlaybackState } from "@/lib/shipwreck/playback";
import { isAtRunEnd } from "@/lib/shipwreck/story";
import { sampleTrack } from "@/lib/shipwreck/sim/track";
import { CUES } from "../next/score";

/**
 * The film's own music in the game itself (1.84): which stretch of the score
 * goes with what is on the stage. The night runs at any speed and stops
 * anywhere, so each stretch simply goes round by the wall clock, and changes
 * when the story does.
 */

export type MusicMood =
  "calm" | "boats" | "sea" | "jump" | "plunge" | "lost" | "deep" | "rescue";

/** Each mood's stretch of the score (film seconds). */
export const MUSIC: Record<MusicMood, readonly [from: number, to: number]> = {
  calm: [CUES.open, CUES.boats],
  boats: [CUES.boats, CUES.sea],
  sea: [CUES.sea, CUES.run],
  jump: [CUES.run, CUES.breaks],
  plunge: [CUES.rises, CUES.gone],
  lost: [CUES.calm, CUES.deep],
  deep: [CUES.deep, CUES.rescue],
  rescue: [CUES.rescue, CUES.end],
};

/** She leans this far for each (degrees). */
const LEANS = { sea: 5, plunge: 30 } as const;
/** From the last of them hitting the water to the end of a splash window. */
const BOBS_S = 26;

type Heard = Pick<
  PlaybackState,
  | "track"
  | "rammerTrack"
  | "t"
  | "done"
  | "preview"
  | "playing"
  | "dive"
  | "float"
  | "rescue"
  | "splashWindows"
>;

/** What to play now, or null for silence (paused, or no run). */
export function musicMood(s: Heard): MusicMood | null {
  if (!s.track || s.track.frames.length === 0 || s.preview) return null;
  if (s.dive.phase !== "off") return "deep";
  const { rescue, t } = s;
  // (The last of the tune plays out under the end card.)
  if (!s.playing && !s.float.on && !isAtRunEnd(s)) return null;
  if (rescue && t >= rescue.from && t <= rescue.to + 1) return "rescue";
  if (
    s.splashWindows.some(
      (w) => t >= w.from && t <= w.to - (w.to === rescue?.to ? 0 : BOBS_S)
    )
  )
    return "jump";
  const { sankAtT } = s.track;
  if (sankAtT !== null && t >= sankAtT)
    return t < sankAtT + 90 ? "lost" : "deep";
  if (t < 0) return "calm";
  const f = sampleTrack(s.track, t);
  const b = f.bodies.find((q) => q.part === "stern") ?? f.bodies[0];
  const lean =
    (Math.acos(
      Math.max(-1, Math.min(1, Math.cos(b.pitch) * Math.cos(b.roll)))
    ) *
      180) /
    Math.PI;
  if (lean >= LEANS.plunge || f.bodies.length > 1) return "plunge";
  if (lean >= LEANS.sea) return "sea";
  return s.track.events.some((e) => e.t <= t) ? "boats" : "calm";
}
