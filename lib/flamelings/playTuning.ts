/**
 * Speed knobs for the mini-games. Always 1 for players; the test hook turns
 * them so a Playwright run is quick and steady instead of racing a swinging
 * log. (Time scale only: nothing here changes the rules.)
 */
export const playTuning = { toast: 1, logs: 1, comet: 1 };

export function tunePlay(next: Partial<typeof playTuning>): void {
  if (next.toast !== undefined) playTuning.toast = Math.max(0.001, next.toast);
  if (next.logs !== undefined) playTuning.logs = Math.max(0.001, next.logs);
  if (next.comet !== undefined) playTuning.comet = Math.max(0.001, next.comet);
}

export function resetPlayTuning(): void {
  playTuning.toast = 1;
  playTuning.logs = 1;
  playTuning.comet = 1;
}

/** The Comet Home game on screen registers how to skip to its finale. */
let cometFinisher: (() => void) | null = null;

/** Registers the running Comet Home game; returns the cleanup. */
export function setCometFinisher(finish: () => void): () => void {
  cometFinisher = finish;
  return () => {
    if (cometFinisher === finish) cometFinisher = null;
  };
}

/** Jumps a running Comet Home game to its finale (tests only). */
export function finishComet(): boolean {
  if (!cometFinisher) return false;
  cometFinisher();
  return true;
}
