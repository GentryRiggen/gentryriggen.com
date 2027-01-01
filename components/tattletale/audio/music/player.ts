import { disconnectOnEnd } from "@/components/game-audio/primitives";
import type { Played } from "./conductor";
import kit from "./kit.json";
import type { Voice } from "./notes";

/** The instruments: real ones, recorded, cut out of one small file. */

type Sampled = Exclude<Voice, "clock">;
/** [where in the file, how long, what note it is]: seconds, seconds, MIDI. */
type Cut = readonly number[];
const CUTS = kit.cuts as Readonly<Record<Sampled, readonly Cut[]>>;

interface Seat {
  /** How loud in the mix. */
  gain: number;
  pan: number;
  /** How much of the room you hear round it. */
  room: number;
  /** Seconds to die away when a note is let go; drums ring out. */
  off?: number;
}
/** Where everybody sits. */
export const SEATS: Readonly<Record<Sampled, Seat>> = {
  bass: { gain: 1.5, pan: 0, room: 0.05, off: 0.05 },
  vibes: { gain: 1.3, pan: -0.3, room: 0.3, off: 0.16 },
  horn: { gain: 1.25, pan: 0.22, room: 0.3, off: 0.045 },
  reed: { gain: 1.35, pan: -0.14, room: 0.26, off: 0.05 },
  reedShort: { gain: 1.35, pan: -0.14, room: 0.26, off: 0.05 },
  pizz: { gain: 1.25, pan: 0.38, room: 0.24, off: 0.12 },
  trem: { gain: 0.95, pan: 0.42, room: 0.4, off: 0.12 },
  xylo: { gain: 0.8, pan: -0.42, room: 0.25, off: 0.2 },
  glock: { gain: 0.9, pan: -0.36, room: 0.4, off: 0.5 },
  snap: { gain: 1.25, pan: 0.12, room: 0.3 },
  clap: { gain: 1.0, pan: -0.1, room: 0.3 },
  kick: { gain: 0.75, pan: 0, room: 0.04 },
  brush: { gain: 1.15, pan: 0.16, room: 0.12 },
  stir: { gain: 1.2, pan: 0.16, room: 0.05 },
  hat: { gain: 1, pan: 0.24, room: 0.08 },
  ride: { gain: 1.1, pan: 0.3, room: 0.1 },
  splash: { gain: 0.8, pan: -0.26, room: 0.2 },
  tom: { gain: 0.95, pan: -0.2, room: 0.16 },
  wood: { gain: 1, pan: 0.45, room: 0.25 },
};

/** How far apart two of an instrument's recordings are, at most. */
const REACH = 3.6;

/** Which recording to play for a note, and how much faster or slower. */
export function cutFor(
  voice: Sampled,
  midi: number,
  turn: number
): { cut: Cut; rate: number } {
  const cuts = CUTS[voice];
  if (cuts[0].length < 3) {
    const pick = midi > 0 ? midi : 0;
    return { cut: cuts[pick % cuts.length], rate: 1 };
  }
  const near = [...cuts].sort(
    (a, b) => Math.abs(a[2] - midi) - Math.abs(b[2] - midi)
  );
  // The same note twice is never quite the same note: take turns with the
  // next recording, as long as it isn't far off.
  const other = near[1];
  const isOther =
    turn % 2 === 1 && other && Math.abs(other[2] - midi) < REACH * 0.7;
  const cut = isOther ? other : near[0];
  return { cut, rate: Math.pow(2, (midi - cut[2]) / 12) };
}

let loading: Promise<AudioBuffer> | null = null;
/** Seconds the decoder put in front; each browser has its own idea. */
let late = 0;

type Decoder = Pick<BaseAudioContext, "decodeAudioData">;
/**
 * Fetches and decodes the instruments, once for the visit. It needs no tap
 * first, so they are ready by the time there is one.
 */
export function loadKit(make: () => Decoder): Promise<AudioBuffer> {
  loading ??= fetch(kit.file)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    })
    .then(
      (bytes) =>
        // Older Safari only knows the callbacks.
        new Promise<AudioBuffer>((done, fail) => {
          void make().decodeAudioData(bytes, done, fail);
        })
    )
    .then((buffer) => {
      late = lateness(buffer.getChannelData(0), buffer.sampleRate);
      return buffer;
    });
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

/** The file begins with a click: where it is heard says how late it all is. */
export function lateness(data: Float32Array, rate: number): number {
  let best = 0;
  const end = Math.min(data.length, Math.round(rate * 0.1));
  for (let i = 1; i < end; i += 1)
    if (Math.abs(data[i]) > Math.abs(data[best])) best = i;
  return Math.abs(data[best]) > 0.1 ? best / rate - kit.click : 0;
}

/** A small warm room: half a second of soft reflections. */
function roomOf(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.round(ctx.sampleRate * 0.62);
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const d = buffer.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / n;
      // Darker as it dies.
      const k = 0.55 - 0.42 * t;
      soft += ((Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) - soft) * k;
      d[i] = i < ctx.sampleRate * 0.006 ? 0 : soft;
    }
  }
  return buffer;
}

/**
 * A double bass is mostly below what a tablet can play. So its overtones are
 * brought up: pushed until it growls a little, then the boom taken out. Small
 * speakers leave out the note itself and the ear puts it back.
 */
function bodyOf(ctx: BaseAudioContext, from: AudioNode): AudioNode {
  const growl = ctx.createWaveShaper();
  const curve = new Float32Array(1025);
  const lean = 0.18;
  const push = 3.2;
  for (let i = 0; i < curve.length; i += 1) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] =
      (Math.tanh(push * (x + lean)) - Math.tanh(push * lean)) / push / 0.62;
  }
  growl.curve = curve;
  growl.oversample = "2x";
  const filter = (type: BiquadFilterType, hz: number, q: number, db = 0) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.gain.value = db;
    return f;
  };
  return [
    growl,
    filter("highpass", 55, 0.7),
    filter("lowshelf", 120, 0.7, -9),
    filter("peaking", 320, 0.7, 7),
    filter("peaking", 1100, 0.8, 9),
  ].reduce((last: AudioNode, next) => last.connect(next), from);
}

interface Live {
  source: AudioBufferSourceNode;
  gain: GainNode;
  t: number;
}

/** Plays what it is handed, on one context. */
export class Player {
  private readonly out: GainNode;
  private readonly room: GainNode;
  private readonly seats = new Map<Sampled, GainNode>();
  private live: Live[] = [];
  private buffer: AudioBuffer | null = null;
  private turn = 0;

  constructor(
    private readonly ctx: BaseAudioContext,
    to: AudioNode
  ) {
    this.out = ctx.createGain();
    this.out.connect(to);
    const hall = ctx.createConvolver();
    hall.buffer = roomOf(ctx);
    this.room = ctx.createGain();
    this.room.gain.value = 0.9;
    this.room.connect(hall).connect(this.out);
  }

  ready(buffer: AudioBuffer): void {
    this.buffer = buffer;
  }
  get isReady(): boolean {
    return this.buffer !== null;
  }

  private seat(voice: Sampled): GainNode {
    const had = this.seats.get(voice);
    if (had) return had;
    const { ctx } = this;
    const { gain, pan, room } = SEATS[voice];
    const g = ctx.createGain();
    g.gain.value = gain;
    let last: AudioNode = g;
    if (voice === "bass") {
      last = bodyOf(ctx, last);
    }
    const send = ctx.createGain();
    send.gain.value = room;
    last.connect(send).connect(this.room);
    if (pan !== 0 && typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      last.connect(p);
      last = p;
    }
    last.connect(this.out);
    this.seats.set(voice, g);
    return g;
  }

  play({ note, t, secs }: Played): void {
    const { ctx, buffer } = this;
    if (!buffer || note.voice === "clock") return;
    const voice = note.voice;
    this.turn += 1;
    const { cut, rate } = cutFor(voice, note.midi, this.turn);
    const [from, long] = cut;
    const { off } = SEATS[voice];
    const start = Math.max(t, ctx.currentTime);
    const whole = long / rate;
    const held = off === undefined ? whole : Math.min(whole, secs);
    const end = Math.min(whole, held + (off ?? 0) * 5);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const { playbackRate } = source;
    if (note.way === "scoop") {
      playbackRate.setValueAtTime(rate * 0.955, start);
      playbackRate.linearRampToValueAtTime(rate, start + 0.085);
    } else playbackRate.setValueAtTime(rate, start);
    if (note.way === "fall") {
      playbackRate.setValueAtTime(rate, start + held * 0.45);
      playbackRate.linearRampToValueAtTime(rate * 0.84, start + held);
    }
    const gain = ctx.createGain();
    // Ears hear loudness in steps, not in volts.
    const loud = Math.pow(note.loud, 1.35);
    gain.gain.setValueAtTime(loud, start);
    if (off !== undefined)
      gain.gain.setTargetAtTime(0, start + Math.max(0.02, held), off);
    const nodes: AudioNode[] = [source, gain];
    if (note.way === "wah") {
      // A hand over the bell, taken away.
      const hand = ctx.createBiquadFilter();
      hand.type = "lowpass";
      hand.Q.value = 3;
      hand.frequency.setValueAtTime(480, start);
      hand.frequency.exponentialRampToValueAtTime(
        3200,
        start + Math.min(0.16, held * 0.5)
      );
      hand.frequency.exponentialRampToValueAtTime(700, start + held);
      source.connect(hand).connect(gain);
      nodes.push(hand);
    } else source.connect(gain);
    gain.connect(this.seat(voice));
    source.start(start, Math.max(0, from + late), long);
    source.stop(start + end + 0.05);
    disconnectOnEnd(source, nodes);
    this.live.push({ source, gain, t: start });
    if (this.live.length > 120) this.live.splice(0, 60);
  }

  /** Everybody, stop. What hasn't begun never does; the rest is choked. */
  stop(at: number): void {
    for (const { source, gain, t } of this.live) {
      try {
        if (t >= at) {
          gain.gain.cancelScheduledValues(0);
          gain.gain.setValueAtTime(0, at);
          source.stop(at);
        } else {
          gain.gain.cancelScheduledValues(at);
          gain.gain.setTargetAtTime(0, at, 0.022);
          source.stop(at + 0.16);
        }
      } catch {
        // Over already.
      }
    }
    this.live = [];
  }
}
