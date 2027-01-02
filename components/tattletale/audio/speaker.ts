import type { VoiceEngine } from "@/components/game-audio/primitives";
import { ALL_CLIPS, clipOf } from "@/lib/tattletale/voice/clips";
import {
  countId,
  type LineId,
  lineFor,
  LINES,
} from "@/lib/tattletale/voice/lines";
import { type Cue, speakerOf } from "@/lib/tattletale/voice/script";

/**
 * Gran, talking to herself, and the house. One line at a time. What Gran says
 * is written small at the bottom as well; what the house says is on its own
 * screen already.
 */

const LATE_MS = 1200;
const BREATH_MS = 200;
const STAY_MS = 600;
const MOST_MS = 7000;
/** A line may wait this long for its turn. */
const WAIT_MS = 2200;
/** Five, four, three: to herself, more than to you. */
const SOFT = 0.65;

const readMs = (words: string) => 1100 + 55 * words.length;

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

/** Where it comes from, and how loud it is there. */
export interface Place2 {
  pan: number;
  gain: number;
  /** How much wall there is between, 0 to 1. */
  wall?: number;
}

/** What is left of a sound behind so much wall. */
export const throughWall = (wall: number): number =>
  18000 * Math.pow(0.05, Math.min(1, wall));

export interface Speaker {
  /** `isBig`: it cuts in on what is being said. */
  say(cue: Cue, isBig?: boolean, version?: number, speed?: number): void;
  count(n: number): void;
  hush(): void;
  /** Fetched ahead of time: all of it, or only these. */
  loadAll(files?: readonly string[]): void;
  readonly isBusy: boolean;
}

export function createSpeaker(
  /** Null: only show the words. */
  engineNow: () => VoiceEngine | null,
  placeOf: (who: "gran" | "house") => Place2,
  onTalking: (isTalking: boolean) => void
): Speaker {
  const files = new Map<string, Promise<ArrayBuffer>>();
  const heardAt = new Map<LineId, number>();
  let turn = 0;
  let isBusy = false;
  let waiting: { cue: Cue; since: number } | null = null;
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

  const cut = () => {
    const was = playing;
    playing = null;
    if (!was) return;
    const now = was.gain.context.currentTime;
    was.gain.gain.setTargetAtTime(0, now, 0.012);
    try {
      was.source.stop(now + 0.07);
    } catch {
      // Not begun yet: then it never will.
    }
  };

  const next = (): void => {
    const asked = waiting;
    waiting = null;
    isBusy = false;
    onTalking(false);
    if (asked && Date.now() - asked.since < WAIT_MS) start(asked.cue);
    else after(STAY_MS, () => show(null));
  };

  const play = (id: LineId, isShown: boolean, loud = 1, speed = 1): void => {
    const asked = Date.now();
    heardAt.set(id, asked);
    turn += 1;
    const mine = turn;
    const { who, say: words } = LINES[id];
    isBusy = true;
    show(isShown ? words : null);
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
        if (mine !== turn || Date.now() - asked > LATE_MS) return;
        const at = placeOf(who);
        const gain = ctx.createGain();
        gain.gain.value = at.gain * loud;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = speed;
        const nodes: AudioNode[] = [source, gain];
        source.connect(gain);
        let last: AudioNode = gain;
        if (at.wall) {
          const low = ctx.createBiquadFilter();
          low.type = "lowpass";
          low.frequency.value = throughWall(at.wall);
          last.connect(low);
          nodes.push(low);
          last = low;
        }
        if (at.pan !== 0 && typeof ctx.createStereoPanner === "function") {
          const pan = ctx.createStereoPanner();
          pan.pan.value = at.pan;
          last.connect(pan);
          nodes.push(pan);
          last = pan;
        }
        last.connect(engine.bus);
        source.onended = () => {
          for (const n of nodes) n.disconnect();
          if (mine !== turn) return;
          playing = null;
          after(BREATH_MS, next);
        };
        source.start(ctx.currentTime + 0.01);
        playing = { gain, source };
        onTalking(true);
        after(MOST_MS, next);
      })
      .catch(() => undefined);
  };

  const start = (cue: Cue, version?: number, speed?: number) =>
    play(
      version ? `${cue}-${version}` : lineFor(cue, heardAt),
      speakerOf(cue) === "gran",
      1,
      speed
    );

  return {
    get isBusy() {
      return isBusy;
    },
    say(cue, isBig = false, version, speed) {
      if (isBig) {
        waiting = null;
        cut();
        start(cue, version, speed);
      } else if (isBusy) waiting = { cue, since: Date.now() };
      else start(cue, version, speed);
    },
    count(n) {
      if (isBusy && !playing) return;
      if (waiting) return;
      cut();
      play(countId(n), false, SOFT);
    },
    hush() {
      turn += 1;
      waiting = null;
      isBusy = false;
      clearTimeout(timer);
      show(null);
      onTalking(false);
      cut();
    },
    loadAll(files = ALL_CLIPS) {
      if (isLoading) return;
      isLoading = true;
      const todo = [...files];
      // A few at a time, behind everything else the page is fetching.
      const one = (): Promise<void> => {
        const file = todo.shift();
        return file ? load(file).then(one, one) : Promise.resolve();
      };
      for (let i = 0; i < 3; i += 1) void one();
    },
  };
}
