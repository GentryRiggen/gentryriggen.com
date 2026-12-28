import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { TapKind, Turn } from "@/lib/shipwreck/toys/taps";

/**
 * What a tapped toy says (1.90): every kind its own voice, each turn a
 * different take on it, and the pitch never quite the same. Tuned for an
 * iPad's speakers (little below 150 Hz is heard), peaks as every cue's.
 */
export function playToyTap(e: VoiceEngine, kind: TapKind, turn: Turn): void {
  const t = e.ctx.currentTime + 0.01;
  const p = 0.92 + 0.18 * Math.random();
  const clack = (at: number, f: number, gain = 0.08) => {
    tone(e, {
      type: "square",
      start: t + at,
      duration: 0.045,
      freq: f * p,
      freqEnd: f * 0.7 * p,
      gain: gain * 0.6,
      attack: 0.001,
    });
    noise(e, {
      buffer: e.white,
      start: t + at,
      duration: 0.04,
      filter: "bandpass",
      freq: f * 2.6,
      q: 1.5,
      gain,
      attack: 0.001,
    });
  };
  const hiss = (at: number, dur: number, from: number, to: number, g = 0.07) =>
    noise(e, {
      buffer: e.white,
      start: t + at,
      duration: dur,
      filter: "bandpass",
      freq: from * p,
      freqEnd: to * p,
      q: 0.9,
      gain: g,
      attack: 0.03,
    });
  const slide = (
    at: number,
    dur: number,
    from: number,
    to: number,
    gain = 0.07,
    type: OscillatorType = "triangle"
  ) =>
    tone(e, {
      type,
      start: t + at,
      duration: dur,
      freq: from * p,
      freqEnd: to * p,
      gain,
      attack: 0.012,
      ...(type === "sawtooth"
        ? {
            filter: { type: "bandpass" as const, freq: from * 1.9 * p, q: 1.4 },
          }
        : {}),
    });

  switch (kind) {
    case "brick":
    case "square": {
      const f = kind === "brick" ? 760 : 1050;
      const beats = [
        [0, 0.95],
        [0, 0.12, 0.24, 0.9],
        [0, 0.09, 0.5, 0.6],
      ][turn];
      beats.forEach((at, i) => clack(at, f * (1 + 0.14 * (i % 3))));
      return;
    }
    case "octopus":
      // Blub, blub, and a squirt.
      for (let i = 0; i < 3 + turn; i += 1)
        slide(i * 0.13, 0.11, 240 + 60 * ((i + turn) % 3), 520, 0.07, "sine");
      hiss(0.5, turn === 1 ? 0.8 : 0.45, 1500, 3400);
      return;
    case "dragon":
      // A little growl, then a puff (or three).
      slide(0, 0.4, 190, turn === 2 ? 330 : 150, 0.09, "sawtooth");
      for (let i = 0; i < (turn === 1 ? 3 : 1); i += 1)
        hiss(0.35 + i * 0.3, turn === 1 ? 0.24 : 0.8, 900, 320, 0.09);
      if (turn === 2) slide(1, 0.12, 420, 760, 0.06);
      return;
    case "flower":
      (
        [
          [784, 988, 1175],
          [1175, 988, 1568],
          [880, 1319, 1760],
        ] as const
      )[turn].forEach((f, i) => slide(i * 0.13, 0.5, f, f, 0.05, "sine"));
      return;
    case "flipper":
      for (let i = 0; i < 2 + turn; i += 1) {
        hiss(i * 0.2, 0.09, 900, 420, 0.1);
        slide(i * 0.2, 0.08, 260, 170, 0.07);
      }
      return;
    case "raft":
      // Boi-oi-oing.
      for (let i = 0; i < 5; i += 1)
        slide(
          i * (0.15 + 0.02 * turn),
          0.16,
          (turn === 1 ? 420 : 210) * (1 + 0.1 * i),
          (turn === 1 ? 230 : 430) * (1 + 0.1 * i),
          0.09 * (1 - i * 0.16)
        );
      return;
    case "duck": {
      const f = 900 + 160 * turn;
      slide(0, 0.13, f, f * 1.6, 0.075, "sawtooth");
      slide(0.16, 0.12, f * 1.45, f * 0.95, 0.055, "sawtooth");
      if (turn > 0) slide(0.42, 0.1, f * 1.1, f * 1.8, 0.05, "sawtooth");
      if (turn > 1) slide(0.56, 0.1, f * 1.2, f * 1.9, 0.045, "sawtooth");
      return;
    }
    case "giant": {
      // A ship's horn that is really a squeak: HOOONK, and the air going
      // back in.
      const f = 165 + 15 * turn;
      const honks = turn === 1 ? [0, 0.62] : [0];
      for (const at of honks) {
        const long = turn === 1 ? 0.5 : 1.25;
        for (const [k, g] of [
          [1, 0.1],
          [1.5, 0.08],
          [2.02, 0.07],
        ] as const)
          slide(at, long, f * k, f * k * 1.22, g, "sawtooth");
        slide(at, 0.3, f * 1.5, f * 2.4, 0.08);
      }
      const end = turn === 1 ? 1.3 : 1.4;
      slide(end, 0.5, f * 3.4, f * 2, 0.07, "sawtooth");
      if (turn === 2) slide(end + 0.65, 0.18, 950, 1550, 0.06, "sawtooth");
      hiss(0.9, 1.1, 500, 1500, 0.05);
      return;
    }
  }
}
