// What there is to see while an answer is worked on. The function answers once,
// at the end, so only the sending is measured: how long it then listens is what
// it usually takes, and nothing here ever says that it is finished.

export type Stage =
  /** Their words are on the way up. */
  | "sending"
  /** They are being turned into writing. */
  | "listening"
  /** They are being thought about. */
  | "thinking";

export interface Wait {
  /** What this answer goes through: a tap has nothing to listen to. */
  stages: readonly Stage[];
  at: Stage;
  /** It has taken longer than usual. */
  isLong: boolean;
  /** Their own voice, as it went up and down. null when nobody could tell. */
  voice: readonly number[] | null;
}

const SPOKEN: readonly Stage[] = ["sending", "listening", "thinking"];
const TOLD: readonly Stage[] = ["thinking"];

/** Long enough to see what a stage is. */
const SEEN_MS = 400;
/** When nobody says how the sending goes, it has mostly gone by now. */
const SENT_BY_MS = 1_200;
/** Hearing takes this, and a bit more for each second there is to hear. */
const HEARD_MS = 3_500;
const HEARD_A_SECOND_MS = 150;
/** Thinking rarely takes longer. */
const LONG_MS = 7_000;

export interface Waiting {
  first: Wait;
  onSent: (part: number) => void;
  /** Stops it, and says how much longer the stage on the screen should stay. */
  stop: () => number;
}

/** Runs through the stages of one try. */
export function startWait({
  clipMs,
  voice,
  now,
  onChange,
}: {
  /** null: nothing was recorded. */
  clipMs: number | null;
  voice: readonly number[] | null;
  now: () => number;
  onChange: (change: Partial<Wait>) => void;
}): Waiting {
  const stages = clipMs === null ? TOLD : SPOKEN;
  let at = stages[0];
  let since = now();
  let isMeasured = false;
  let isLeaving = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (ms: number, go: () => void) => timers.add(setTimeout(go, ms));

  const left = () => Math.max(0, SEEN_MS - (now() - since));
  function begin(stage: Stage) {
    at = stage;
    since = now();
    if (stage === "listening") {
      const seconds = (clipMs ?? 0) / 1000;
      later(HEARD_MS + seconds * HEARD_A_SECOND_MS, () => {
        begin("thinking");
        onChange({ at });
      });
    }
    if (stage === "thinking") later(LONG_MS, () => onChange({ isLong: true }));
  }
  function sent() {
    if (at !== "sending" || isLeaving) return;
    isLeaving = true;
    later(left(), () => {
      begin("listening");
      onChange({ at });
    });
  }

  begin(at);
  if (at === "sending") {
    later(SENT_BY_MS, () => {
      if (!isMeasured) sent();
    });
  }
  return {
    first: { stages, at, isLong: false, voice },
    onSent(part) {
      isMeasured = true;
      if (part >= 1) sent();
    },
    stop() {
      timers.forEach(clearTimeout);
      return left();
    },
  };
}

/** How many pieces a voice is drawn in: few enough to see each. */
export const BARS = 11;

/** The shape of what was said, however quietly, in as many bars as there are. */
export function shapeOf(levels: readonly number[]): number[] | null {
  const top = Math.max(0, ...levels);
  if (levels.length < 3 || top === 0) return null;
  return Array.from({ length: BARS }, (_, i) => {
    const from = Math.floor((i * levels.length) / BARS);
    const to = Math.max(from + 1, ((i + 1) * levels.length) / BARS);
    return Math.max(0.12, Math.max(...levels.slice(from, to)) / top);
  });
}
