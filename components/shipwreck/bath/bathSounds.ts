import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";

/** Bath time's sounds: small, wet and silly, all made in code. */
export type BathSound =
  | "plop"
  | "plip"
  | "pop"
  | "tock"
  | "squeak"
  | "scrape"
  | "bonk"
  | "crash"
  | "dive"
  | "hiss"
  | "tip"
  | "snap"
  | "gulp"
  | "clunk"
  | "plug"
  | "drain"
  | "fill"
  | "glug"
  | "meow"
  | "whirr"
  | "ding"
  | "toot"
  | "rain"
  | "run"
  | "chomp"
  | "treasure"
  | "flush"
  | "click"
  | "squirt"
  | "fanfare";

export function playBathSound(
  engine: VoiceEngine,
  sound: BathSound,
  level = 1
): void {
  const t = engine.ctx.currentTime + 0.02;
  const wet = (
    start: number,
    duration: number,
    freq: number,
    freqEnd: number,
    gain: number,
    chop?: number
  ) =>
    noise(engine, {
      buffer: engine.white,
      start,
      duration,
      filter: "bandpass",
      freq,
      freqEnd,
      q: 0.9,
      gain: gain * level,
      attack: 0.01,
      ...(chop ? { chop } : {}),
    });
  const note = (
    start: number,
    duration: number,
    freq: number,
    freqEnd: number,
    gain: number,
    type: OscillatorType = "sine"
  ) =>
    tone(engine, {
      type,
      start,
      duration,
      freq,
      freqEnd,
      gain: gain * level,
      attack: 0.006,
    });
  /** One bubble: a sine sliding up. */
  const blub = (start: number, freq: number, gain = 0.09) =>
    note(start, 0.11, freq, freq * 2.1, gain);
  switch (sound) {
    case "plop":
      note(t, 0.2, 420, 130, 0.13);
      wet(t + 0.02, 0.45, 900, 2600, 0.08);
      blub(t + 0.24, 240);
      blub(t + 0.36, 330, 0.06);
      break;
    case "plip":
      note(t, 0.09, 520, 1250, 0.08);
      wet(t, 0.12, 2200, 3200, 0.02);
      break;
    case "pop":
      note(t, 0.07, 300, 900, 0.13, "triangle");
      wet(t, 0.05, 1500, 900, 0.07);
      break;
    case "tock":
      note(t, 0.08, 620, 380, 0.09, "triangle");
      note(t, 0.05, 1500, 1100, 0.03);
      break;
    case "squeak":
      note(t, 0.13, 760, 1500, 0.07, "triangle");
      note(t + 0.15, 0.2, 1350, 720, 0.07, "triangle");
      break;
    case "scrape":
      wet(t, 0.9, 2600, 900, 0.1, 0.035);
      note(t, 0.25, 180, 90, 0.1);
      break;
    case "bonk":
      note(t, 0.3, 230, 85, 0.17);
      note(t, 0.12, 900, 500, 0.05, "triangle");
      note(t + 0.12, 0.13, 760, 1500, 0.06, "triangle");
      wet(t + 0.03, 0.4, 800, 1800, 0.06);
      break;
    case "dive":
      note(t, 0.35, 300, 60, 0.17);
      wet(t, 1.1, 700, 3000, 0.14);
      break;
    case "crash":
      wet(t, 1.5, 500, 1700, 0.13);
      note(t, 0.5, 120, 50, 0.13);
      break;
    case "hiss":
      wet(t, 1.3, 3400, 1500, 0.06);
      blub(t + 0.3, 260);
      blub(t + 0.5, 340);
      break;
    case "tip":
      note(t, 0.75, 330, 880, 0.045, "triangle");
      break;
    case "snap":
      wet(t, 0.08, 3000, 1200, 0.18);
      note(t, 0.18, 260, 70, 0.17, "triangle");
      wet(t + 0.07, 0.7, 700, 2200, 0.09);
      break;
    case "gulp":
      [0, 0.17, 0.33, 0.52].forEach((d, i) => blub(t + d, 170 + i * 45, 0.12));
      wet(t, 0.9, 600, 300, 0.05);
      break;
    case "clunk":
      note(t, 0.22, 150, 70, 0.17);
      note(t, 0.09, 480, 300, 0.06, "triangle");
      note(t + 0.17, 0.14, 130, 75, 0.09);
      break;
    case "plug":
      note(t, 0.13, 190, 720, 0.16);
      break;
    case "drain":
      wet(t + 0.2, 6.2, 380, 760, 0.075, 0.09);
      for (let i = 0; i < 7; i += 1)
        note(
          t + 5.2 + i * 0.24,
          0.17,
          150 + i * 26,
          90 + i * 12,
          0.1,
          "triangle"
        );
      break;
    case "fill":
      wet(t, 2.5, 1500, 2400, 0.075);
      break;
    case "glug":
      blub(t, 150 + Math.random() * 190, 0.055);
      break;
    case "meow":
      note(t, 0.2, 520, 930, 0.075, "triangle");
      note(t + 0.18, 0.42, 930, 430, 0.075, "triangle");
      note(t + 0.18, 0.38, 1860, 900, 0.018, "sawtooth");
      // And a purr after it.
      for (let i = 0; i < 16; i += 1)
        note(t + 0.85 + i * 0.07, 0.05, 92, 70, 0.05, "triangle");
      break;
    case "whirr":
      [0, 0.32, 0.64, 0.96, 1.28, 1.6, 1.92].forEach((d, i) =>
        note(t + d, 0.29, i % 2 ? 620 : 440, i % 2 ? 440 : 660, 0.028, "square")
      );
      break;
    case "ding":
      note(t, 0.9, 1319, 1319, 0.07);
      note(t + 0.13, 1.1, 1760, 1760, 0.06);
      break;
    case "toot":
      for (const d of [0, 0.5])
        for (const f of [196, 247, 294])
          note(t + d, d ? 1.1 : 0.34, f, f * 0.985, 0.045, "sawtooth");
      break;
    case "rain":
      wet(t, 7, 4200, 5200, 0.045);
      for (let i = 0; i < 22; i += 1)
        blub(
          t + 0.8 + i * 0.27 + Math.random() * 0.2,
          500 + Math.random() * 500,
          0.018
        );
      break;
    case "run":
      wet(t, 5, 1300, 1900, 0.06);
      for (let i = 0; i < 16; i += 1)
        blub(t + 0.3 + i * 0.29, 190 + Math.random() * 170, 0.035);
      break;
    case "chomp":
      // Two low notes everyone knows to worry about, and a snap.
      note(t, 0.2, 82, 82, 0.15, "triangle");
      note(t + 0.24, 0.2, 87, 87, 0.15, "triangle");
      [0.55, 0.78, 1].forEach((d) => {
        wet(t + d, 0.05, 2400, 1200, 0.13);
        note(t + d, 0.07, 420, 160, 0.09, "triangle");
      });
      break;
    case "treasure":
      [784, 988, 1175, 1568, 1976].forEach((f, i) =>
        note(t + i * 0.08, 0.5, f, f, 0.045, "triangle")
      );
      break;
    case "flush":
      wet(t, 0.9, 900, 1800, 0.12);
      wet(t + 0.8, 2.6, 1500, 320, 0.12, 0.07);
      [3.1, 3.32, 3.5].forEach((d, i) => blub(t + d, 210 - i * 40, 0.1));
      break;
    case "click":
      note(t, 0.03, 2400, 1200, 0.07, "square");
      note(t + 0.09, 0.04, 1300, 700, 0.06, "square");
      break;
    case "squirt":
      wet(t, 0.35, 700, 2600, 0.09, 0.03);
      for (let i = 0; i < 9; i += 1)
        blub(t + 0.3 + i * 0.12, 420 + Math.random() * 520, 0.035);
      break;
    case "fanfare":
      [523, 523, 523, 698, 880, 1047].forEach((f, i) =>
        note(
          t + [0, 0.13, 0.26, 0.4, 0.66, 0.92][i],
          i === 5 ? 1 : 0.24,
          f,
          f,
          0.07,
          "triangle"
        )
      );
      break;
  }
}
