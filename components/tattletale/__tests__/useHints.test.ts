import { act, renderHook } from "@testing-library/react";
import type { TattleSound } from "../audio/tattleSound";
import { told } from "../options";
import { useHints } from "../useHints";

const say = jest.fn();
const sound = { say, isSpeaking: false };
const begin = () =>
  renderHook(() => useHints(sound as unknown as TattleSound)).result;

beforeEach(() => {
  jest.useFakeTimers();
  say.mockClear();
  sound.isSpeaking = false;
  told.set([]);
});
afterEach(() => jest.useRealTimers());

describe("what you can do with yourself in a room", () => {
  it("is said one at a time, each of them once, ever", () => {
    const hints = begin();
    const frame = () => act(() => hints.current.byHand(true, null));
    frame();
    frame();
    expect(hints.current.hint).toBe("how-slide");
    act(() => void jest.advanceTimersByTime(6000));
    expect(hints.current.hint).toBeNull();
    frame();
    expect(hints.current.hint).toBe("how-turn");
    act(() => void jest.advanceTimersByTime(6000));
    frame();
    expect(hints.current.hint).toBeNull();
    expect(say.mock.calls).toEqual([["how-slide"], ["how-turn"]]);
  });

  it("goes as soon as it is done, and never comes for what you know", () => {
    const hints = begin();
    act(() => hints.current.byHand(true, null));
    act(() => hints.current.byHand(true, "slide"));
    expect(told.get()).toContain("how-slide");
    act(() => hints.current.byHand(true, "turn"));
    act(() => hints.current.byHand(true, null));
    expect(hints.current.hint).toBeNull();
  });

  it("waits while somebody speaks, and is kept for later when she comes in", () => {
    const hints = begin();
    sound.isSpeaking = true;
    act(() => hints.current.byHand(true, null));
    expect(hints.current.hint).toBeNull();
    sound.isSpeaking = false;
    act(() => hints.current.byHand(true, null));
    act(() => hints.current.byHand(false, null));
    expect(hints.current.hint).toBeNull();
    expect(told.get()).toEqual([]);
  });
});
