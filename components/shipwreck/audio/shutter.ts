import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";

/**
 * A camera's shutter (1.59, "Snap a photo"): two short clicks of bright
 * noise, the blades opening and closing, and a soft tick under them. Short
 * and quiet, at most the cues' 0.1 peak (VOICE_PEAK_MAX).
 */
export function playShutter(engine: VoiceEngine, level = 1): void {
  const l = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  const t = engine.ctx.currentTime + 0.01;
  noise(engine, {
    buffer: engine.white,
    start: t,
    duration: 0.05,
    filter: "bandpass",
    freq: 3200,
    q: 0.9,
    gain: 0.1 * l,
    attack: 0.002,
  });
  tone(engine, {
    type: "square",
    start: t,
    duration: 0.03,
    freq: 1800,
    freqEnd: 900,
    gain: 0.025 * l,
    attack: 0.001,
  });
  noise(engine, {
    buffer: engine.white,
    start: t + 0.09,
    duration: 0.07,
    filter: "bandpass",
    freq: 2400,
    q: 0.8,
    gain: 0.1 * l,
    attack: 0.002,
  });
}
