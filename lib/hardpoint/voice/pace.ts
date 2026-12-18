/**
 * How fast everyone talks (0.65.1): every voice and every line typed out on
 * screen goes 10% quicker than it was recorded or first timed. Voices keep
 * their pitch (`components/hardpoint/audio/stretch.ts`). Not a setting.
 */
export const TALK_PACE = 1.1;

/** A dialogue duration in ms (or seconds) at the talking pace. */
export function paced(duration: number): number {
  return duration / TALK_PACE;
}
