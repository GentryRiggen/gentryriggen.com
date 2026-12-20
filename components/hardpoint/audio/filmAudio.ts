import type { VoiceEngine } from "@/components/game-audio/primitives";
import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";
import { createSpeaker, type Speaker } from "./commanderVoice";

/**
 * The opening's sound (0.87.0): its own recorded score, four cues in
 * `public/hardpoint/film/`, and the narrator. The synth score is off while
 * the film is up (Hardpoint passes it no setting). Music follows the Music
 * switch; the narrator follows Sound effects and the film's own speaker
 * button (`narratorSetting`), never the commanders' chatter. Nothing here
 * ever holds a beat up: a cue or a line that can't load is simply not
 * heard.
 */

export type FilmCue = "war" | "after" | "salt" | "wake";

export const FILM_MUSIC: Readonly<Record<FilmCue, string>> = {
  war: "/hardpoint/film/war.mp3",
  after: "/hardpoint/film/after.mp3",
  salt: "/hardpoint/film/salt.mp3",
  wake: "/hardpoint/film/wake.mp3",
};

/** The score's loudness under the narrator: it shares the voices' bus. */
export const MUSIC_GAIN = 0.55;
/** A cue starts again before it ends, the two overlapping this long. */
export const LOOP_FADE_S = 3;
/** How long before the next copy is due its start is scheduled. */
const LOOP_LEAD_S = 1;
/** A fade when none is given. */
const FADE_S = 1.5;

export interface FilmAudio {
  /**
   * Crossfades to a cue at `level` (1 is full), looping it so a held beat
   * never goes quiet; the cue already playing only changes level. null
   * fades out; a fade of 0 cuts dead.
   */
  music(cue: FilmCue | null, fadeS?: number, level?: number): void;
  /**
   * Says a line after `delayS` seconds, if it was recorded and the
   * narrator may talk: how long it lasts as it is heard (at the talking
   * pace), or null.
   */
  narrate(text: string, delayS?: number): { seconds: number } | null;
  /** Stops the narrator now. */
  hush(): void;
  /** Fetches the cues and lines ahead, so they start on time. */
  preload(cues: readonly FilmCue[], lines: readonly string[]): void;
}

/** The film's speaker button: on unless turned off, remembered. */
export const narratorSetting = createStoredSetting<boolean>({
  key: "hardpoint:ui:narrator",
  parse: (raw) => raw !== "off",
  serialize: (on) => (on ? null : "off"),
  fallback: true,
});

interface FilmOptions {
  hasMusic: boolean;
  hasVoice: boolean;
  /** The film's own speaker; one is made when none is given. */
  speaker?: Speaker;
}

interface Track {
  cue: FilmCue;
  ctx: AudioContext;
  out: GainNode;
  sources: Set<AudioBufferSourceNode>;
  timer: number | null;
  level: number;
}

interface Wanted {
  cue: FilmCue;
  level: number;
}

let engineNow: (() => VoiceEngine | null) | null = null;
let hasMusic = false;
let hasVoice = false;
let speaker: Speaker | null = null;
let stopListening: (() => void) | null = null;
/** What the film asked for, heard or not (the Music switch may be off). */
let wanted: Wanted | null = null;
let track: Track | null = null;
/** Only the newest cue may start: an older one may still be decoding. */
let turn = 0;

const bytes = new Map<FilmCue, Promise<ArrayBuffer>>();
const decoded = new WeakMap<
  BaseAudioContext,
  Map<FilmCue, Promise<AudioBuffer>>
>();

function bytesOf(cue: FilmCue): Promise<ArrayBuffer> {
  const known = bytes.get(cue);
  if (known) return known;
  const loading = fetch(FILM_MUSIC[cue]).then((response) => {
    if (!response.ok) throw new Error(`film ${response.status}`);
    return response.arrayBuffer();
  });
  // It may work the next time.
  loading.catch(() => bytes.delete(cue));
  bytes.set(cue, loading);
  return loading;
}

function bufferOf(ctx: AudioContext, cue: FilmCue): Promise<AudioBuffer> {
  let cues = decoded.get(ctx);
  if (!cues) {
    cues = new Map();
    decoded.set(ctx, cues);
  }
  const known = cues.get(cue);
  if (known) return known;
  const decoding = bytesOf(cue).then(
    (data) =>
      new Promise<AudioBuffer>((resolve, reject) => {
        // Decoding empties what it is given: hand it a copy.
        void ctx
          .decodeAudioData(data.slice(0), resolve, reject)
          ?.catch(() => undefined);
      })
  );
  const mine = cues;
  decoding.catch(() => mine.delete(cue));
  cues.set(cue, decoding);
  return decoding;
}

/** Moves a gain to `to` over `seconds` from now, from wherever it is. */
function rampTo(
  ctx: AudioContext,
  gain: GainNode,
  to: number,
  seconds: number
) {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + Math.max(0.01, seconds));
}

function stopTrack(fadeS: number): void {
  const was = track;
  track = null;
  if (!was) return;
  if (was.timer !== null) window.clearTimeout(was.timer);
  const end = () => {
    for (const source of was.sources) {
      try {
        source.stop();
      } catch {
        // Not started yet, or already stopped.
      }
      source.disconnect();
    }
    was.sources.clear();
    was.out.disconnect();
  };
  if (fadeS <= 0) {
    end();
    return;
  }
  rampTo(was.ctx, was.out, 0, fadeS);
  window.setTimeout(end, fadeS * 1000 + 100);
}

/** Plays a copy of the cue from `at`; the next is set going before it ends. */
function playCopy(
  playing: Track,
  buffer: AudioBuffer,
  at: number,
  isFirst: boolean
): void {
  const { ctx } = playing;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  source.connect(gain).connect(playing.out);
  const end = at + buffer.duration;
  const canLoop = buffer.duration > LOOP_FADE_S * 3;
  if (canLoop) {
    if (!isFirst) {
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(1, at + LOOP_FADE_S);
    }
    gain.gain.setValueAtTime(1, end - LOOP_FADE_S);
    gain.gain.linearRampToValueAtTime(0, end);
  }
  source.onended = () => {
    playing.sources.delete(source);
    source.disconnect();
    gain.disconnect();
  };
  playing.sources.add(source);
  source.start(at);
  if (!canLoop) return;
  const next = end - LOOP_FADE_S;
  playing.timer = window.setTimeout(
    () => {
      if (track === playing) playCopy(playing, buffer, next, false);
    },
    Math.max(0, (next - LOOP_LEAD_S - ctx.currentTime) * 1000)
  );
}

function startTrack(cue: FilmCue, level: number, fadeS: number): void {
  const engine = engineNow?.();
  if (!engine || !hasMusic) return;
  const mine = turn;
  bufferOf(engine.ctx, cue)
    .then((buffer) => {
      const now = engineNow?.();
      if (mine !== turn || !now || now.ctx !== engine.ctx || !hasMusic) return;
      const { ctx, bus } = engine;
      const out = ctx.createGain();
      out.gain.value = 0;
      out.connect(bus);
      const playing: Track = {
        cue,
        ctx,
        out,
        sources: new Set(),
        timer: null,
        level,
      };
      track = playing;
      rampTo(ctx, out, level * MUSIC_GAIN, fadeS);
      playCopy(playing, buffer, ctx.currentTime, true);
    })
    .catch(() => undefined);
}

const film: FilmAudio = {
  music(cue, fadeS = FADE_S, level = 1) {
    wanted = cue ? { cue, level } : null;
    const engine = engineNow?.();
    if (
      cue &&
      track &&
      track.cue === cue &&
      engine &&
      track.ctx === engine.ctx &&
      hasMusic
    ) {
      // The same cue: only its level moves.
      if (track.level !== level) {
        track.level = level;
        rampTo(track.ctx, track.out, level * MUSIC_GAIN, fadeS);
      }
      return;
    }
    turn += 1;
    stopTrack(fadeS);
    if (cue) startTrack(cue, level, fadeS);
  },

  narrate(text, delayS = 0) {
    if (!hasVoice || !speaker || !narratorSetting.get()) return null;
    if (!engineNow?.()) return null;
    const said = speaker.speak("narrator", text, delayS);
    return said ? { seconds: said.seconds } : null;
  },

  hush() {
    speaker?.hush();
  },

  preload(cues, lines) {
    if (!engineNow) return;
    if (hasMusic) for (const cue of cues) bytesOf(cue).catch(() => undefined);
    if (hasVoice && narratorSetting.get()) speaker?.load("narrator", lines);
  },
};

/** The film's sound; safe to call with no sound at all (it does nothing). */
export function filmAudio(): FilmAudio {
  return film;
}

/**
 * Where the film's sound goes (`useHardpointSound`): the game's audio as it
 * is now, and what may be heard. null while there is no audio.
 */
export function setFilmEngine(
  next: (() => VoiceEngine | null) | null,
  opts: FilmOptions
): void {
  stopListening?.();
  stopListening = null;
  if (!next) {
    turn += 1;
    stopTrack(0.3);
    speaker?.hush();
    engineNow = null;
    speaker = null;
    hasMusic = false;
    hasVoice = false;
    return;
  }
  if (speaker && speaker !== opts.speaker) speaker.hush();
  engineNow = next;
  speaker = opts.speaker ?? speaker ?? createSpeaker(next);
  hasVoice = opts.hasVoice;
  if (!hasVoice) speaker.hush();
  // The speaker button, turned off mid-line: the voice stops at once.
  stopListening = narratorSetting.subscribe(() => {
    if (!narratorSetting.get()) speaker?.hush();
  });
  const hadMusic = hasMusic;
  hasMusic = opts.hasMusic;
  if (!hasMusic) {
    turn += 1;
    stopTrack(0.5);
  } else if (!hadMusic && wanted && !track) {
    turn += 1;
    startTrack(wanted.cue, wanted.level, 1);
  }
}
