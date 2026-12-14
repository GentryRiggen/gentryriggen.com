import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";

/**
 * A new sticker slapping into the book (1.58): a soft papery slap (a short
 * burst of filtered noise and a low thump) and three bright notes going up.
 * Played on the engine's own bus, not the night's, so it is heard on the
 * title and in the book too; only while the sound button is on. Every
 * voice well under 0.2 gain, like the night's.
 */
export function playStickerSlap(engine: VoiceEngine): void {
  const t = engine.ctx.currentTime + 0.02;
  noise(engine, {
    buffer: engine.white,
    start: t,
    duration: 0.09,
    filter: "bandpass",
    freq: 1800,
    freqEnd: 900,
    q: 0.8,
    gain: 0.09,
    attack: 0.003,
  });
  tone(engine, {
    type: "sine",
    start: t,
    duration: 0.18,
    freq: 160,
    freqEnd: 70,
    gain: 0.08,
    attack: 0.004,
  });
  // C6, E6, G6: a little "ta-da".
  [1047, 1319, 1568].forEach((freq, i) => {
    tone(engine, {
      type: "triangle",
      start: t + 0.14 + i * 0.09,
      duration: i === 2 ? 0.6 : 0.3,
      freq,
      gain: 0.05,
      attack: 0.008,
    });
  });
}
