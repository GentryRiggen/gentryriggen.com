import type { VoiceEngine } from "@/components/game-audio/primitives";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { clipFor } from "@/lib/hardpoint/voice/clips";

/**
 * The commanders' recorded lines (0.45.0), one at a time: a new line always
 * cuts the old one short. Clips are small files fetched as their battle
 * starts and kept in memory until you meet someone else; one that can't be
 * fetched, or comes too late, is simply not heard. The words are always on
 * screen too.
 */

/** A clip that isn't ready this long after its words went up stays quiet. */
const LATE_MS = 1200;
/** A line cut short fades out this fast, so it never clicks. */
const CUT_S = 0.03;
/** Every clip is levelled to the same loudness: this sets them over the mix. */
export const VOICE_GAIN = 0.7;

interface Talking {
  ctx: AudioContext;
  source: AudioBufferSourceNode;
  gain: GainNode;
  /** On the context's clock. */
  until: number;
}

export interface Speaker {
  /**
   * Says a line, if it was recorded: how many seconds it takes, or null.
   * Whatever was being said stops either way.
   */
  speak: (id: CommanderId, text: string) => number | null;
  /** Fetches these lines ahead, one after another, and forgets others'. */
  load: (id: CommanderId, texts: readonly string[]) => void;
  hush: () => void;
  isTalking: () => boolean;
}

/** `engineNow`: the game's audio as it is now, null while it can't play. */
export function createSpeaker(engineNow: () => VoiceEngine | null): Speaker {
  const files = new Map<string, Promise<ArrayBuffer>>();
  let whose: CommanderId | null = null;
  let talking: Talking | null = null;
  /** Only the newest line may start: an older one is still loading. */
  let turn = 0;

  const bytesOf = (file: string): Promise<ArrayBuffer> => {
    const known = files.get(file);
    if (known) return known;
    const bytes = fetch(file).then((response) => {
      if (!response.ok) throw new Error(`voice ${response.status}`);
      return response.arrayBuffer();
    });
    // It may work the next time.
    bytes.catch(() => files.delete(file));
    files.set(file, bytes);
    return bytes;
  };

  const meet = (id: CommanderId) => {
    if (whose !== id) files.clear();
    whose = id;
  };

  const start = ({ ctx, bus }: VoiceEngine, buffer: AudioBuffer) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = VOICE_GAIN;
    source.connect(gain).connect(bus);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    talking = { ctx, source, gain, until: ctx.currentTime + buffer.duration };
  };

  const hush = () => {
    turn += 1;
    if (!talking) return;
    const { ctx, source, gain } = talking;
    talking = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, CUT_S);
    source.stop(ctx.currentTime + CUT_S * 5);
  };

  return {
    speak(id, text) {
      hush();
      const clip = clipFor(id, text);
      const engine = engineNow();
      if (!clip || !engine) return null;
      meet(id);
      const mine = turn;
      const latest = Date.now() + LATE_MS;
      bytesOf(clip.file)
        // Decoding empties what it is given: hand it a copy.
        .then(
          (bytes) =>
            new Promise<AudioBuffer>((resolve, reject) => {
              void engine.ctx
                .decodeAudioData(bytes.slice(0), resolve, reject)
                ?.catch(() => undefined);
            })
        )
        .then((buffer) => {
          const now = engineNow();
          if (mine === turn && now && Date.now() < latest) start(now, buffer);
        })
        .catch(() => undefined);
      return clip.seconds;
    },

    load(id, texts) {
      meet(id);
      void (async () => {
        for (const text of texts) {
          if (whose !== id) return;
          const clip = clipFor(id, text);
          if (clip) await bytesOf(clip.file).catch(() => undefined);
        }
      })();
    },

    hush,

    isTalking() {
      // By the clock: after iOS takes the sound away, `onended` never comes.
      return (
        talking !== null &&
        talking.ctx === engineNow()?.ctx &&
        talking.ctx.currentTime < talking.until
      );
    },
  };
}

let speaker: Speaker | null = null;

/** Who talks; null while sound effects or the commanders' chatter are off. */
export function setSpeaker(next: Speaker | null): void {
  speaker?.hush();
  speaker = next;
}

/** Says a line out loud if it can: its length in seconds, or null. */
export function speakLine(id: CommanderId, text: string): number | null {
  return speaker?.speak(id, text) ?? null;
}

/** Gets these lines ready, so they start on time. */
export function loadLines(id: CommanderId, texts: readonly string[]): void {
  speaker?.load(id, texts);
}

/** Their words left the screen: so does the voice. */
export function hushLine(): void {
  speaker?.hush();
}
