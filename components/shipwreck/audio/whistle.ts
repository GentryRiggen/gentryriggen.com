import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";

/** A lifejacket's whistle: two blasts, the pea in it warbling. */
export function playWhistle(e: VoiceEngine): void {
  const at = e.ctx.currentTime + 0.01;
  for (const [start, long] of [
    [0, 0.28],
    [0.36, 0.62],
  ]) {
    for (let i = 0; i * 0.045 < long; i += 1)
      tone(e, {
        type: "sine",
        start: at + start + i * 0.045,
        duration: 0.06,
        freq: i % 2 ? 2350 : 2120,
        gain: 0.05,
        attack: 0.008,
      });
    noise(e, {
      buffer: e.white,
      start: at + start,
      duration: long,
      filter: "bandpass",
      freq: 2300,
      gain: 0.012,
    });
  }
}
