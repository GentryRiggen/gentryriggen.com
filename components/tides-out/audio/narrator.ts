import type { VoiceEngine } from "@/components/game-audio/primitives";
import { ALL_CLIPS, clipsOf } from "@/lib/tides-out/voice/clips";

/**
 * The narrator's recorded lines, one at a time: a new one cuts the old one
 * short. A line that was never recorded, or can't be fetched, is only on the
 * screen; the device's own voice is never used.
 */
const LEVEL = 0.95;
/** Not ready this long after its words went up, it stays quiet. */
const LATE_MS = 1500;
/** Between the sentences of a line that was recorded in parts. */
const BREATH_S = 0.06;
const CUT_S = 0.03;

export interface Narrator {
  /** False if there is nothing recorded for it, or no sound yet. */
  say: (text: string, onEnd: () => void) => boolean;
  hush: () => void;
  /** Fetches every line in the background, so none is late or offline. */
  loadAll: () => void;
}

export function createNarrator(engineNow: () => VoiceEngine | null): Narrator {
  const files = new Map<string, Promise<ArrayBuffer>>();
  let turn = 0;
  let playing: {
    ctx: BaseAudioContext;
    gain: GainNode;
    sources: AudioBufferSourceNode[];
  } | null = null;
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

  const hush = () => {
    turn += 1;
    const was = playing;
    playing = null;
    if (!was) return;
    const { ctx, gain } = was;
    gain.gain.setTargetAtTime(0, ctx.currentTime, CUT_S / 3);
    for (const s of was.sources) {
      s.onended = null;
      try {
        s.stop(ctx.currentTime + CUT_S * 2);
      } catch {
        // Not begun yet: then it never will.
      }
    }
  };

  return {
    say(text, onEnd) {
      hush();
      const clips = clipsOf(text);
      const engine = engineNow();
      if (!clips || !engine) return false;
      const { ctx } = engine;
      const mine = turn;
      const asked = Date.now();
      Promise.all(
        clips.map((file) =>
          load(file).then(
            (bytes) =>
              // Older Safari only knows the callbacks; it eats what it is given.
              new Promise<AudioBuffer>((done, fail) => {
                ctx.decodeAudioData(bytes.slice(0), done, fail);
              })
          )
        )
      )
        .then((buffers) => {
          if (mine !== turn) return;
          if (Date.now() - asked > LATE_MS) return onEnd();
          const gain = ctx.createGain();
          gain.gain.value = LEVEL;
          gain.connect(engine.bus);
          let at = ctx.currentTime + 0.02;
          const sources = buffers.map((buffer) => {
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(gain);
            source.start(at);
            at += buffer.duration + BREATH_S;
            return source;
          });
          playing = { ctx, gain, sources };
          sources[sources.length - 1].onended = () => {
            gain.disconnect();
            if (mine !== turn) return;
            playing = null;
            onEnd();
          };
        })
        .catch(() => {
          if (mine === turn) onEnd();
        });
      return true;
    },
    hush,
    loadAll() {
      if (isLoading) return;
      isLoading = true;
      const todo = [...ALL_CLIPS];
      // A few at a time, behind everything else the page is fetching.
      const next = (): Promise<void> => {
        const file = todo.shift();
        return file ? load(file).then(next, next) : Promise.resolve();
      };
      for (let i = 0; i < 3; i += 1) void next();
    },
  };
}
