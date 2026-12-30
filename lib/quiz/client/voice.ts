import {
  createResilientAudioContext,
  UNLOCK_EVENTS,
  type ResilientAudio,
} from "@/components/game-audio/resilientAudio";
import { applyAudioSession } from "@/components/game-audio/audioSession";
import { DEFAULT_VOICE, type VoiceId } from "../voice/cast";
import {
  clipsFor,
  fileFor,
  LEAD_S,
  type Clip,
  type ClipList,
} from "../voice/clips";
import { sessionNow } from "./session";
import {
  createDeviceVoice,
  primeDeviceVoice,
  type Said,
  type Voice,
} from "./speech";
import { voiceFor } from "./voiceChoice";

// Dunno's own voice: clips made ahead of time (scripts/quiz/voices.ts), one
// for every sentence there is. A text is played from its clips or, if a single
// one is missing or late, read by the iPad's voice from the first word to the
// last. It never changes voice halfway.

/** By then all of a text is ready to play, or the iPad's voice reads it. */
export const LATE_MS = 1_500;
/** A breath between two sentences. */
export const GAP_S = 0.42;
/** What is over here may still be on its way to a loudspeaker. */
const AFTER_S = 0.12;
const LOOK_MS = 40;
/** The clock hasn't moved for this long: a call, or Siri. */
const STALLED_MS = 500;
const GONE_MS = 4_000;
/** No clip takes longer to arrive than this, so it is asked for again. */
const STUCK_MS = 10_000;

const LISTS: Record<VoiceId, () => Promise<{ default: unknown }>> = {
  woman: () => import("../voice/woman.json"),
  man: () => import("../voice/man.json"),
};

let shared: ResilientAudio | null = null;

/** One for the whole page, for as long as there is a page. */
function sound(): ResilientAudio {
  if (shared) return shared;
  const audio = createResilientAudioContext({ session: sessionNow });
  shared = audio;
  if (!audio.isSupported()) return audio;
  for (const type of UNLOCK_EVENTS) {
    window.addEventListener(type, () => audio.wake(), {
      capture: true,
      passive: true,
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") audio.pause();
    else audio.resume();
  });
  window.addEventListener("pageshow", () => audio.resume());
  return audio;
}

const pause = (ms: number) =>
  new Promise<void>((done) => {
    setTimeout(done, ms);
  });

/** Every clip that was fetched: a few letters of sound each. */
const files = new Map<string, Promise<ArrayBuffer>>();

function bytesOf(file: string): Promise<ArrayBuffer> {
  const known = files.get(file);
  if (known) return known;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), STUCK_MS);
  const bytes = fetch(file, { signal: stop.signal })
    .then((response) => {
      if (!response.ok) throw new Error(`clip ${response.status}`);
      return response.arrayBuffer();
    })
    .finally(() => clearTimeout(timer));
  // It may work the next time.
  bytes.catch(() => files.delete(file));
  files.set(file, bytes);
  return bytes;
}

const lists = new Map<VoiceId, ClipList>();

async function listOf(id: VoiceId): Promise<ClipList> {
  const known = lists.get(id);
  if (known) return known;
  const list = (await LISTS[id]()).default as ClipList;
  lists.set(id, list);
  return list;
}

const decoded = (ctx: AudioContext, bytes: ArrayBuffer) =>
  new Promise<AudioBuffer>((done, failed) => {
    // It empties what it is given, so it gets a copy.
    void ctx
      .decodeAudioData(bytes.slice(0), done, failed)
      ?.catch(() => undefined);
  });

/**
 * How much of a clip's start to skip, in seconds. Some browsers play the
 * little silence that AAC puts before a sound, and Safari doesn't.
 */
function silence(buffer: AudioBuffer): number {
  const samples = buffer.getChannelData(0);
  let at = 0;
  while (at < samples.length && Math.abs(samples[at]) < 0.003) at += 1;
  return Math.max(0, at / buffer.sampleRate - LEAD_S);
}

interface Talk {
  end: (how: Said) => void;
  /** Ends the sound itself, if it had begun. */
  cut: () => void;
}

export function createVoice(device: Voice = createDeviceVoice()): Voice {
  const audio = sound();
  let id: VoiceId = DEFAULT_VOICE;
  let current: Talk | null = null;
  let isPrimed = false;

  /** The context, once its clock really moves. null if it doesn't in time. */
  async function running(
    isWanted: () => boolean
  ): Promise<AudioContext | null> {
    let seen = null as { ctx: AudioContext; time: number } | null;
    for (let looks = 0; isWanted(); looks += 1) {
      const ctx = audio.engine()?.ctx;
      if (ctx?.state === "running") {
        if (seen?.ctx === ctx && ctx.currentTime > seen.time) return ctx;
        if (seen?.ctx !== ctx) seen = { ctx, time: ctx.currentTime };
      } else if (looks % 6 === 0) {
        audio.resume();
      }
      await pause(20);
    }
    return null;
  }

  /** Everything `text` needs, or null if it can't all be had. */
  async function prepare(text: string, isWanted: () => boolean) {
    const [ctx, found] = await Promise.all([
      running(isWanted),
      listOf(id).then(async (list) => {
        const clips = clipsFor(text, list, id);
        if (!clips) throw new Error("not recorded");
        const bytes = await Promise.all(clips.map(({ file }) => bytesOf(file)));
        return { clips, bytes };
      }),
    ]);
    if (!ctx) return null;
    const buffers = await Promise.all(
      found.bytes.map((bytes) => decoded(ctx, bytes))
    );
    return { ctx, clips: found.clips, buffers };
  }

  function play(
    talk: Talk,
    ctx: AudioContext,
    clips: Clip[],
    buffers: AudioBuffer[],
    onWord?: (index: number) => void
  ) {
    const level = ctx.createGain();
    level.connect(ctx.destination);
    let time = ctx.currentTime + 0.03;
    const marks: { word: number; at: number }[] = [];
    const sources = clips.map((clip, i) => {
      const source = ctx.createBufferSource();
      source.buffer = buffers[i];
      source.connect(level);
      source.start(time, silence(buffers[i]));
      clip.starts.forEach((start, word) =>
        marks.push({ word: clip.at + word, at: time + start })
      );
      time += clip.seconds + GAP_S;
      return source;
    });
    const until = time - GAP_S;
    let next = 0;
    let last = { time: ctx.currentTime, at: Date.now() };

    talk.cut = () => {
      clearInterval(watch);
      try {
        // Not at once, or it clicks.
        level.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
        for (const source of sources) source.stop(ctx.currentTime + 0.04);
      } catch {
        // The context has gone, and the sound with it.
      }
    };
    const watch = setInterval(() => {
      // What is played now is heard a little later, by Bluetooth a lot.
      const heard = ctx.currentTime - (ctx.outputLatency || 0);
      let word = -1;
      while (next < marks.length && marks[next].at <= heard) {
        word = marks[next].word;
        next += 1;
      }
      if (word >= 0) onWord?.(word);
      // Not a moment earlier: the microphone may open next.
      if (heard >= until + AFTER_S) return talk.end("finished");
      const now = Date.now();
      if (ctx.currentTime > last.time) {
        last = { time: ctx.currentTime, at: now };
      } else if (now - last.at > GONE_MS || ctx.state === "closed") {
        talk.end("stopped");
      } else if (now - last.at > STALLED_MS) {
        audio.resume();
      }
    }, LOOK_MS);
  }

  function hush() {
    const old = current;
    current = null;
    old?.cut();
    device.hush();
    old?.end("stopped");
  }

  function say(text: string, onWord?: (index: number) => void): Promise<Said> {
    hush();
    if (!isPrimed) {
      isPrimed = true;
      primeDeviceVoice();
    }
    // Known at once, so the iPad's voice may still start from this very tap.
    const list = lists.get(id);
    if (!audio.isSupported() || (list && !clipsFor(text, list, id))) {
      return device.say(text, onWord);
    }
    applyAudioSession(sessionNow());
    audio.resume();
    return new Promise((resolve) => {
      let isOver = false;
      const talk: Talk = {
        cut: () => undefined,
        end: (how) => {
          if (isOver) return;
          isOver = true;
          talk.cut();
          if (current === talk) current = null;
          resolve(how);
        },
      };
      current = talk;
      let isLate = false;
      const isWanted = () => current === talk && !isLate;
      void Promise.race([
        prepare(text, isWanted).catch(() => null),
        pause(LATE_MS).then(() => null),
      ]).then((made) => {
        isLate = true;
        if (current !== talk) return;
        if (made) {
          return play(talk, made.ctx, made.clips, made.buffers, onWord);
        }
        void device.say(text, onWord).then(talk.end);
      });
    });
  }

  function ready(texts: readonly string[]) {
    if (!audio.isSupported()) return;
    void listOf(id)
      .then((list) => {
        for (const text of texts) {
          for (const { file } of clipsFor(text, list, id) ?? []) {
            bytesOf(file).catch(() => undefined);
          }
        }
      })
      .catch(() => undefined);
  }

  function meet(wanted: VoiceId) {
    id = wanted;
    if (!audio.isSupported()) return;
    void listOf(id)
      .then(async ({ often, clips }) => {
        // One by one: whatever is wanted now goes first.
        for (const key of often) {
          if (id !== wanted) return;
          const file = fileFor(id, key, clips);
          if (file) await bytesOf(file).catch(() => undefined);
        }
      })
      .catch(() => undefined);
  }

  meet(id);
  return {
    say,
    hush,
    ready,
    forKid: (kidId) => {
      const wanted = voiceFor(kidId);
      if (wanted !== id) meet(wanted);
    },
  };
}
