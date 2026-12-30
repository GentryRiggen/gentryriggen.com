import { encodeWav, louder, resample } from "../wav";

it("writes a plain 16 kHz mono WAV", () => {
  const bytes = encodeWav(new Float32Array([0, 0.5, -1, 2]));
  const view = new DataView(bytes);
  const text = (at: number) =>
    String.fromCharCode(...new Uint8Array(bytes, at, 4));
  expect([text(0), text(8), text(12), text(36)]).toEqual([
    "RIFF",
    "WAVE",
    "fmt ",
    "data",
  ]);
  expect(view.getUint32(4, true)).toBe(bytes.byteLength - 8);
  expect(view.getUint16(20, true)).toBe(1);
  expect(view.getUint16(22, true)).toBe(1);
  expect(view.getUint32(24, true)).toBe(16_000);
  expect(view.getUint32(28, true)).toBe(32_000);
  expect(view.getUint16(32, true)).toBe(2);
  expect(view.getUint16(34, true)).toBe(16);
  expect(view.getUint32(40, true)).toBe(8);
  expect(view.getInt16(48, true)).toBe(-32_767);
  // Too loud is cut off, never wrapped round.
  expect(view.getInt16(50, true)).toBe(32_767);
});

it("keeps a tone's length and loudness when it resamples", () => {
  const rate = 48_000;
  const tone = Float32Array.from(
    { length: rate / 2 },
    (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate)
  );
  const out = resample({
    length: tone.length,
    numberOfChannels: 2,
    sampleRate: rate,
    getChannelData: () => tone as Float32Array<ArrayBuffer>,
  });
  expect(out).toHaveLength(8_000);
  const middle = out.slice(1_000, 7_000);
  expect(Math.max(...middle)).toBeCloseTo(0.5, 1);
});

describe("a quiet voice", () => {
  const second = 16_000;
  const tone = (loud: number) =>
    Float32Array.from(
      { length: second },
      (_, i) => loud * Math.sin((2 * Math.PI * 300 * i) / second)
    );
  const peak = (samples: Float32Array) =>
    samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);

  it("is made louder", () => {
    expect(peak(louder(tone(0.02)))).toBeCloseTo(0.14, 1);
  });

  it("never gets so loud that it breaks", () => {
    const knock = tone(0.02);
    knock[10] = 0.5;
    expect(peak(louder(knock))).toBeCloseTo(0.95, 2);
  });

  it("is left alone when it is loud already, or isn't there", () => {
    for (const sound of [tone(0.9), tone(0.0005), new Float32Array(0)]) {
      expect(louder(sound)).toBe(sound);
    }
  });
});
