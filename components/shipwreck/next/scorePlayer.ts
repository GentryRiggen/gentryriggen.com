import type { VoiceEngine } from "@/components/game-audio/primitives";
import { LONGEST_S, SCORE, type Note, type Voice } from "./score";

/**
 * The film's little orchestra: each voice a few oscillators (nothing is
 * recorded), in one hall. It is told where the film is every frame and
 * writes only the next moment ahead, so a pause, a scrub or a switch
 * silences it at once and it takes up again anywhere.
 */

/** Notes are handed to the sound card this far ahead (s). */
const AHEAD_S = 0.3;
/** A frame this far off the last one was a scrub (s). */
const JUMP_S = 0.45;
const LEVEL = 0.85;

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Sources = AudioScheduledSourceNode[];

interface Hall {
  out: GainNode;
  dry: AudioNode;
  sources: Set<AudioScheduledSourceNode>;
}

/** A hall made of noise dying away. */
function hallImpulse(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * 2.4);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const d = b.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      low += (Math.random() * 2 - 1 - low) * (0.65 - 0.5 * u);
      d[i] = low * Math.pow(1 - u, 2.6) * Math.min(1, i / 400);
    }
  }
  return b;
}

/** Plays `notes` (in the order they start), the film's score by default. */
export function createScorePlayer(
  engine: VoiceEngine,
  share = 1,
  notes: readonly Note[] = SCORE
) {
  const longest =
    notes === SCORE ? LONGEST_S : notes.reduce((m, n) => Math.max(m, n.len), 0);
  const ctx: BaseAudioContext = engine.ctx;
  const main = ctx.createGain();
  main.gain.value = LEVEL * share;
  const press = ctx.createDynamicsCompressor();
  press.threshold.value = -16;
  press.ratio.value = 4;
  press.attack.value = 0.01;
  press.release.value = 0.25;
  const hall = ctx.createConvolver();
  hall.buffer = hallImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  hall.connect(wet).connect(press);
  press.connect(main).connect(engine.bus);

  let now: Hall | null = null;
  let next = 0;
  let last = -1;

  const open = (): Hall => {
    const out = ctx.createGain();
    out.connect(press);
    out.connect(hall);
    return { out, dry: out, sources: new Set() };
  };
  const hush = () => {
    const h = now;
    now = null;
    if (!h) return;
    const t = ctx.currentTime;
    h.out.gain.setTargetAtTime(0, t, 0.06);
    for (const s of h.sources) {
      try {
        s.stop(t + 0.4);
      } catch {
        // Already over.
      }
    }
    setTimeout(() => h.out.disconnect(), 600);
  };

  return {
    /** The film is at `film`; `level` 0..1 (0: silence). */
    update(film: number, isPlaying: boolean, level = 1): void {
      if (!isPlaying || level <= 0) {
        hush();
        last = -1;
        return;
      }
      if (!now || last < 0 || Math.abs(film - last) > JUMP_S) {
        hush();
        now = open();
        // Long notes already sounding come in part way.
        next = notes.findIndex((n) => n.at > film - longest);
        if (next < 0) next = notes.length;
        while (next < notes.length && notes[next].at < film) {
          const n = notes[next];
          const left = n.at + n.len - film;
          if (left > 0.7 && HOLDS.has(n.voice))
            play(ctx, engine, now, { ...n, len: left }, ctx.currentTime + 0.03);
          next += 1;
        }
      }
      last = film;
      while (next < notes.length && notes[next].at < film + AHEAD_S) {
        const n = notes[next];
        const at = ctx.currentTime + Math.max(0.005, n.at - film);
        play(ctx, engine, now, n, at);
        next += 1;
      }
    },
    dispose(): void {
      hush();
      setTimeout(() => {
        for (const x of [hall, wet, press, main]) x.disconnect();
      }, 700);
    },
  };
}

export type ScorePlayer = ReturnType<typeof createScorePlayer>;

const HOLDS: ReadonlySet<Voice> = new Set(["strings", "choir", "cello"]);

/** Where each sits, left to right. */
const PLACE: Partial<Record<Voice, number>> = {
  harp: -0.45,
  cello: 0.35,
  horn: -0.25,
  bell: 0.4,
  pulse: 0.15,
  timpani: 0.1,
};

function play(
  ctx: BaseAudioContext,
  engine: VoiceEngine,
  hall: Hall,
  n: Note,
  t: number
): void {
  const f = hz(n.midi);
  const amp = ctx.createGain();
  const g = amp.gain;
  const nodes: AudioNode[] = [amp];
  const made: Sources = [];
  let end = t + n.len;

  const osc = (
    type: OscillatorType,
    freq: number,
    to: AudioNode,
    cents = 0
  ) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = cents;
    o.connect(to);
    made.push(o);
    nodes.push(o);
    return o;
  };
  const filter = (type: BiquadFilterType, freq: number, q: number) => {
    const x = ctx.createBiquadFilter();
    x.type = type;
    x.frequency.value = freq;
    x.Q.value = q;
    x.connect(amp);
    nodes.push(x);
    return x;
  };
  const gain = (v: number, to: AudioNode) => {
    const x = ctx.createGain();
    x.gain.value = v;
    x.connect(to);
    nodes.push(x);
    return x;
  };
  /** Swells in, holds, and dies away. */
  const bow = (peak: number, up: number, down: number) => {
    const a = Math.min(up, n.len * 0.5);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(peak, t + a);
    g.setValueAtTime(peak, t + Math.max(a, n.len - down * 0.4));
    end = t + Math.max(a, n.len - down * 0.4) + down;
    g.linearRampToValueAtTime(0, end);
  };
  /** Struck, and left to ring. */
  const strike = (peak: number, ring: number, up = 0.004) => {
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak, t + up);
    g.exponentialRampToValueAtTime(0.0001, t + ring);
    end = t + ring;
  };
  const shake = (rate: number, cents: number, from: number, on: Sources) => {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + from);
    depth.gain.linearRampToValueAtTime(cents, t + from + 0.4);
    lfo.connect(depth);
    for (const o of on) depth.connect((o as OscillatorNode).detune);
    made.push(lfo);
    nodes.push(lfo, depth);
  };

  switch (n.voice) {
    case "strings": {
      const lp = filter(
        "lowpass",
        Math.min(5200, 500 + f * 2 + 1500 * n.vel),
        0.4
      );
      osc("sawtooth", f, lp, -7);
      osc("sawtooth", f, lp, 8);
      bow(0.055 * n.vel * Math.min(1.5, 1 + 60 / f), 0.45, 0.7);
      break;
    }
    case "cello": {
      const lp = filter("lowpass", 700 + 1700 * n.vel, 0.7);
      const a = [osc("sawtooth", f, lp, -4), osc("sawtooth", f, lp, 5)];
      shake(5.2, 13, 0.25, a);
      bow(0.12 * n.vel, 0.12, 0.35);
      break;
    }
    case "pulse": {
      const lp = filter("lowpass", 600 + 2300 * n.vel, 1);
      lp.frequency.setValueAtTime(600 + 2300 * n.vel, t);
      lp.frequency.exponentialRampToValueAtTime(320, t + n.len + 0.1);
      osc("sawtooth", f, lp, -5);
      osc("sawtooth", f, lp, 6);
      strike(0.13 * n.vel, Math.max(0.16, n.len * 1.5), 0.012);
      break;
    }
    case "harp": {
      osc("triangle", f, amp);
      osc("sine", f * 2, gain(0.35, amp));
      osc("sine", f * 3.01, gain(0.1, amp));
      strike(0.2 * n.vel, Math.min(3.2, Math.max(1.2, n.len * 1.5)));
      break;
    }
    case "whistle": {
      // A tin whistle's grace: into the note from just under it.
      const o = osc("sine", f, amp);
      const o2 = osc("triangle", f * 2, gain(0.12, amp));
      o.frequency.setValueAtTime(f * 0.945, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      shake(5.4, 16, 0.3, [o, o2]);
      const air = ctx.createBufferSource();
      air.buffer = engine.white;
      air.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = Math.min(7000, f * 2);
      band.Q.value = 3;
      air.connect(band).connect(gain(0.05, amp));
      made.push(air);
      nodes.push(air, band);
      bow(0.19 * n.vel, 0.07, 0.22);
      break;
    }
    case "choir": {
      // "Ah": two throats' worth, through an open mouth's resonances.
      const mix = gain(1, amp);
      for (const [freq, q, v] of [
        [720, 4, 1],
        [1150, 6, 0.6],
        [2750, 8, 0.2],
      ] as const) {
        const b = ctx.createBiquadFilter();
        b.type = "bandpass";
        b.frequency.value = freq;
        b.Q.value = q;
        b.connect(gain(v, mix));
        nodes.push(b);
        const a = [osc("sawtooth", f, b, -9), osc("sawtooth", f, b, 7)];
        if (v === 1) shake(4.7, 11, 0.2, a);
      }
      osc("sine", f, gain(0.35, amp));
      bow(0.15 * n.vel, 0.3, 0.6);
      break;
    }
    case "horn": {
      const lp = filter("lowpass", 400, 0.8);
      lp.frequency.setValueAtTime(320, t);
      lp.frequency.linearRampToValueAtTime(500 + 1900 * n.vel, t + 0.09);
      lp.frequency.linearRampToValueAtTime(420 + 900 * n.vel, t + n.len);
      osc("sawtooth", f, lp, -3);
      osc("sawtooth", f, lp, 4);
      osc("sine", f, gain(0.5, amp));
      bow(0.15 * n.vel, 0.05, 0.3);
      break;
    }
    case "timpani": {
      const o = osc("sine", f, amp);
      o.frequency.setValueAtTime(f * 1.35, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      osc("sine", f * 1.5, gain(0.35, amp));
      // Phones and tablets have no bottom: a skin sound carries the beat.
      osc("triangle", f * 2.01, gain(0.3, amp));
      strike(0.5 * n.vel, 0.7 + n.len * 0.5);
      break;
    }
    case "cymbal": {
      const a = ctx.createBufferSource();
      a.buffer = engine.white;
      a.loop = true;
      a.connect(filter("highpass", 5200, 0.5));
      made.push(a);
      nodes.push(a);
      // Rolled up to its end, then left to shimmer.
      g.setValueAtTime(0.0001, t);
      g.exponentialRampToValueAtTime(0.075 * n.vel, t + n.len);
      g.exponentialRampToValueAtTime(0.0001, t + n.len + 1.8);
      end = t + n.len + 1.8;
      break;
    }
    case "bell": {
      osc("sine", f, amp);
      osc("sine", f * 2.76, gain(0.3, amp));
      osc("sine", f * 5.4, gain(0.08, amp));
      strike(0.15 * n.vel, 3.4);
      break;
    }
  }

  let tail: AudioNode = amp;
  const pan = PLACE[n.voice];
  if (pan !== undefined && "createStereoPanner" in ctx) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    amp.connect(p);
    nodes.push(p);
    tail = p;
  }
  tail.connect(hall.dry);
  let left = made.length;
  for (const s of made) {
    hall.sources.add(s);
    s.onended = () => {
      hall.sources.delete(s);
      left -= 1;
      if (left === 0) for (const x of nodes) x.disconnect();
    };
    s.start(t);
    s.stop(end + 0.05);
  }
}
