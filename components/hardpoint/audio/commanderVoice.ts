import type { VoiceEngine } from "@/components/game-audio/primitives";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { clipFor, type VoiceClip } from "@/lib/hardpoint/voice/clips";
import { stretchClip } from "./stretch";

/**
 * The commanders' recorded lines (0.45.0), one at a time: a new line always
 * cuts the old one short. Clips are small files fetched as their battle
 * starts and kept in memory until you meet someone else; one that can't be
 * fetched, or comes too late, is simply not heard. The words are always on
 * screen too.
 */

/** A clip that isn't ready this long after its words went up stays quiet. */
export const LATE_MS = 1200;
/** A line cut short fades out this fast, so it never clicks. */
const CUT_S = 0.03;
/** Every clip is levelled to the same loudness: this sets them over the mix. */
export const VOICE_GAIN = 0.7;

interface Talking {
  ctx: AudioContext;
  source: AudioBufferSourceNode;
  gain: GainNode;
  /** As recorded. */
  clip: AudioBuffer;
  /** How fast it is being said. */
  pace: number;
  /** Where in the clip it was at `from`. */
  at: number;
  /** On the context's clock. */
  from: number;
  until: number;
}

/** A line being said. */
export interface Spoken extends VoiceClip {
  /** Seconds into it, as you hear it; null until it starts, or once cut. */
  heard: () => number | null;
}

export interface Speaker {
  /**
   * Says a line, if it was recorded, after `delay` seconds; null if it
   * wasn't. Whatever was being said stops either way.
   */
  speak: (id: CommanderId, text: string, delay?: number) => Spoken | null;
  /** Fetches these lines ahead, one after another, and forgets others'. */
  load: (id: CommanderId, texts: readonly string[]) => void;
  /** `fade`: the time constant it fades with, in seconds. */
  hush: (fade?: number) => void;
  /** Says everything this fast from here on, what is being said included. */
  setPace: (pace: number) => void;
  isTalking: () => boolean;
}

/** `engineNow`: the game's audio as it is now, null while it can't play. */
export function createSpeaker(engineNow: () => VoiceEngine | null): Speaker {
  const files = new Map<string, Promise<ArrayBuffer>>();
  let whose: CommanderId | null = null;
  let talking: Talking | null = null;
  /** Only the newest line may start: an older one is still loading. */
  let turn = 0;
  let pace = 1;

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

  /** Says `clip` from `at` seconds into it. */
  const start = (
    { ctx, bus }: VoiceEngine,
    clip: AudioBuffer,
    delay: number,
    at = 0
  ): Talking => {
    const source = ctx.createBufferSource();
    source.buffer = stretchClip(ctx, clip, pace);
    const gain = ctx.createGain();
    gain.gain.value = VOICE_GAIN;
    source.connect(gain).connect(bus);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    const from = ctx.currentTime + delay;
    source.start(from, at / pace);
    const until = from + (clip.duration - at) / pace;
    return { ctx, source, gain, clip, pace, at, from, until };
  };

  /** Seconds into the clip, by the context's clock. */
  const placeOf = (line: Talking, time = line.ctx.currentTime) =>
    line.at + Math.max(0, time - line.from) * line.pace;

  const cut = ({ ctx, source, gain }: Talking, fade = CUT_S) => {
    gain.gain.setTargetAtTime(0, ctx.currentTime, fade);
    source.stop(ctx.currentTime + fade * 5);
  };

  const hush = (fade?: number) => {
    turn += 1;
    if (!talking) return;
    cut(talking, fade);
    talking = null;
  };

  return {
    speak(id, text, delay = 0) {
      hush();
      const clip = clipFor(id, text);
      const engine = engineNow();
      if (!clip || !engine) return null;
      meet(id);
      const mine = turn;
      let line: Talking | null = null;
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
          if (mine === turn && now && Date.now() < latest) {
            line = start(now, buffer, delay);
            talking = line;
          }
        })
        .catch(() => undefined);
      return {
        ...clip,
        heard() {
          if (!line || mine !== turn || line.ctx !== engineNow()?.ctx) {
            return null;
          }
          // What is scheduled now is heard a little later (Bluetooth: a lot).
          const behind = line.ctx.outputLatency || 0;
          return placeOf(line, line.ctx.currentTime - behind);
        },
      };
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

    setPace(next) {
      if (next === pace) return;
      pace = next;
      const engine = engineNow();
      if (!talking || !engine || talking.ctx !== engine.ctx) return;
      const { ctx, from, until, clip } = talking;
      if (ctx.currentTime >= until) return;
      const at = placeOf(talking);
      cut(talking);
      // The same line, carried on: whoever follows it never notices.
      Object.assign(
        talking,
        start(engine, clip, Math.max(0, from - ctx.currentTime), at)
      );
    },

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

/** Says a line out loud if it can, after `delay` seconds; null if not. */
export function speakLine(
  id: CommanderId,
  text: string,
  delay?: number
): Spoken | null {
  return speaker?.speak(id, text, delay) ?? null;
}

/** Gets these lines ready, so they start on time. */
export function loadLines(id: CommanderId, texts: readonly string[]): void {
  speaker?.load(id, texts);
}

/** How fast they talk, until it is set back to 1 (0.62.0). */
export function paceVoice(pace: number): void {
  speaker?.setPace(pace);
}

/** Their words left the screen: so does the voice. */
export function hushLine(fade?: number): void {
  speaker?.hush(fade);
}

/** Whether someone is in the middle of a line. */
export function isSpeaking(): boolean {
  return speaker?.isTalking() ?? false;
}
