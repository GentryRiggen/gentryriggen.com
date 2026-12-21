import type { ResilientAudio } from "@/components/game-audio/resilientAudio";
import {
  createSounds,
  humPitch,
  soundAllowed,
  windLook,
} from "../audio/sounds";

function fakeAudio(engine: unknown): ResilientAudio {
  return { engine: jest.fn(() => engine) } as unknown as ResilientAudio;
}

describe("Wingworks sounds", () => {
  it("the hum rises with airspeed and throttle; the wind with speed", () => {
    expect(humPitch(1, 0)).toBeGreaterThan(humPitch(0.5, 0));
    expect(humPitch(0.5, 0)).toBeGreaterThan(humPitch(0, 0));
    expect(humPitch(0.5, 1)).toBeGreaterThan(humPitch(0.5, 0));
    expect(humPitch(Number.NaN, 5)).toBe(humPitch(0, 1));
    const slow = windLook(0.1);
    const fast = windLook(0.9);
    expect(fast.gain).toBeGreaterThan(slow.gain);
    expect(fast.freq).toBeGreaterThan(slow.freq);
    expect(windLook(9).gain).toBe(windLook(1).gain);
  });

  it("stays quiet before a gesture has unlocked the audio", () => {
    const audio = fakeAudio(null);
    const s = createSounds(audio);
    expect(() => {
      s.attach();
      s.remove();
      s.tear(20);
      s.crash();
      s.splash();
      s.touch(2);
      s.boost(4);
      s.chute();
      s.balloon(true);
      s.balloon(false);
      s.splashSoft();
      s.fly(0.5, 1);
      s.hush();
    }).not.toThrow();
  });

  it("asks for no audio at all while sound is off", () => {
    const audio = fakeAudio(null);
    const s = createSounds(audio);
    s.setEnabled(false);
    s.attach();
    s.fly(0.5, 1);
    expect(audio.engine).not.toHaveBeenCalled();
    s.setEnabled(true);
    s.attach();
    expect(audio.engine).toHaveBeenCalled();
  });

  it("is silent in a browser driven by tests, whatever the setting", () => {
    expect(soundAllowed(true, { webdriver: true })).toBe(false);
    expect(soundAllowed(true, { webdriver: false })).toBe(true);
    expect(soundAllowed(true, undefined)).toBe(true);
    expect(soundAllowed(false, { webdriver: false })).toBe(false);
  });
});
