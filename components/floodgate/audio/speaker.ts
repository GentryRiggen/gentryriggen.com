import type { VoiceEngine } from "@/components/game-audio/primitives";
import { ALL_CLIPS, clipOf } from "@/lib/floodgate/voice/clips";
import { type Cue, LINES, lineToSay } from "@/lib/floodgate/voice/lines";
import { heardBefore, noteHeard } from "./heard";

/**
 * The narrator. One line at a time: the next waits for the end of this one,
 * and is let go if it has waited too long to make sense. The words are on
 * screen as they are said, and also when there is no sound to say them with.
 */
/** Well over the band, which steps back while she talks. */
const LEVEL = 0.85;
/** Not fetched this long after its words went up, it stays quiet. */
const LATE_MS = 1500;
const CUT_S = 0.03;
/** Between two lines, and how long the words stay after the last one. */
const BREATH_MS = 280;
const STAY_MS = 700;
/** How long a line may wait for its turn. */
const WAIT_MS = 3500;
const WAIT_BIG_MS = 9000;
/** A device that never says a clip has ended gets on with it anyway. */
const MOST_MS = 9000;

const readMs = (words: string) => 1300 + 65 * words.length;

let caption: string | null = null;
const listeners = new Set<() => void>();
export const captionNow = (): string | null => caption;
export function onCaption(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function show(words: string | null) {
  if (words === caption) return;
  caption = words;
  for (const listener of listeners) listener();
}

export interface Speaker {
  say: (cue: Cue, isBig?: boolean) => void;
  hush: () => void;
  /** Fetches every line in the background, so none is late or offline. */
  loadAll: () => void;
}

export function createSpeaker(
  /** Null: only show the words. */
  engineNow: () => VoiceEngine | null,
  onTalking: (isTalking: boolean) => void
): Speaker {
  const files = new Map<string, Promise<ArrayBuffer>>();
  const heardAt = heardBefore();
  let turn = 0;
  let isBusy = false;
  let waiting: { cue: Cue; isBig: boolean; since: number } | null = null;
  let playing: { gain: GainNode; source: AudioBufferSourceNode } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isLoading = false;

  const load = (file: string): Promise<ArrayBuffer> => {
    const had = files.get(file);
    if (had) return had;
    const got = fetch(file).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    });
    files.set(file, got);
    got.catch(() => files.delete(file));
    return got;
  };

  const after = (ms: number, then: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(then, ms);
  };

  const next = (): void => {
    const now = Date.now();
    const asked = waiting;
    waiting = null;
    if (asked) {
      const most = asked.isBig ? WAIT_BIG_MS : WAIT_MS;
      if (now - asked.since < most) return start(asked.cue);
    }
    isBusy = false;
    onTalking(false);
    after(STAY_MS, () => show(null));
  };

  const start = (asked: Cue): void => {
    const now = Date.now();
    const id = lineToSay(asked, heardAt, now);
    if (!id) return next();
    noteHeard(heardAt, id, now);
    turn += 1;
    const mine = turn;
    const words = LINES[id].caption;
    isBusy = true;
    // A dare's words are on the screen as long as it lasts.
    show(asked.startsWith("dare-") ? null : words);
    const file = clipOf(id);
    const engine = file ? engineNow() : null;
    after(readMs(words), next);
    if (!file || !engine) return;
    const { ctx } = engine;
    load(file)
      .then(
        (bytes) =>
          // Older Safari only knows the callbacks; it eats what it is given.
          new Promise<AudioBuffer>((done, fail) => {
            ctx.decodeAudioData(bytes.slice(0), done, fail);
          })
      )
      .then((buffer) => {
        if (mine !== turn || Date.now() - now > LATE_MS) return;
        const gain = ctx.createGain();
        gain.gain.value = LEVEL;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(gain).connect(engine.bus);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          if (mine !== turn) return;
          playing = null;
          after(BREATH_MS, next);
        };
        source.start(ctx.currentTime + 0.02);
        playing = { gain, source };
        onTalking(true);
        after(MOST_MS, next);
      })
      .catch(() => undefined);
  };

  return {
    say(cue, isBig = false) {
      if (!isBusy) return start(cue);
      // A find or a win isn't pushed out of the queue by a hint.
      if (waiting?.isBig && !isBig) return;
      waiting = { cue, isBig, since: Date.now() };
    },
    hush() {
      turn += 1;
      waiting = null;
      isBusy = false;
      clearTimeout(timer);
      show(null);
      onTalking(false);
      const was = playing;
      playing = null;
      if (!was) return;
      const now = was.gain.context.currentTime;
      was.gain.gain.setTargetAtTime(0, now, CUT_S / 3);
      try {
        was.source.stop(now + CUT_S * 2);
      } catch {
        // Not begun yet: then it never will.
      }
    },
    loadAll() {
      if (isLoading) return;
      isLoading = true;
      const todo = [...ALL_CLIPS];
      // A few at a time, behind everything else the page is fetching.
      const one = (): Promise<void> => {
        const file = todo.shift();
        return file ? load(file).then(one, one) : Promise.resolve();
      };
      for (let i = 0; i < 3; i += 1) void one();
    },
  };
}
