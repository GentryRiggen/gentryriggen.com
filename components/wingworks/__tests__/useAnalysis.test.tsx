import { act, renderHook } from "@testing-library/react";
import { newDesign, type PlaneDesign } from "@/lib/wingworks/build/design";
import type { Analysis } from "@/lib/wingworks/sim/verdict";
import useAnalysis, { analysisNow } from "../hangar/useAnalysis";

const mockAnalyse = jest.fn();
jest.mock("@/lib/wingworks/sim/verdict", () => ({
  analyse: (d: unknown) => mockAnalyse(d),
}));

function answer(canFly: boolean): Analysis {
  return {
    verdict: { kind: canFly ? "ready" : "no-push", good: canFly, canFly },
    gauges: { weight: 0, lift: 0, speed: 0, fuel: 0, cargo: 0 },
    markers: { com: { x: 0, y: 0, z: 0 }, col: null, thrust: [], liftSize: 0 },
  };
}

const flies = answer(true);
const grounded = answer(false);

function design(name: string): PlaneDesign {
  return newDesign(`id-${name}`, name, 0);
}

beforeEach(() => {
  jest.useFakeTimers();
  mockAnalyse.mockReset();
});
afterEach(() => jest.useRealTimers());

describe("useAnalysis", () => {
  it("marks an earlier design's answer as settling until this one's lands", () => {
    const a = design("a");
    const b = design("b");
    mockAnalyse.mockImplementation((d: PlaneDesign) =>
      d === a ? flies : grounded
    );
    const { result, rerender } = renderHook(({ d }) => useAnalysis(d), {
      initialProps: { d: a },
    });
    expect(result.current).toEqual({ analysis: null, settling: true });
    act(() => jest.runAllTimers());
    expect(result.current).toEqual({ analysis: flies, settling: false });

    rerender({ d: b });
    // b's answer isn't in: a's stays up, but marked settling.
    expect(result.current).toEqual({ analysis: flies, settling: true });
    act(() => jest.runAllTimers());
    expect(result.current).toEqual({ analysis: grounded, settling: false });

    // Undo back to a: a cache hit, no second analyse.
    rerender({ d: a });
    expect(result.current).toEqual({ analysis: flies, settling: false });
    act(() => jest.runAllTimers());
    expect(mockAnalyse).toHaveBeenCalledTimes(2);
  });

  it("works a design out at once for Fly, and only once", () => {
    const c = design("c");
    mockAnalyse.mockReturnValue(grounded);
    expect(analysisNow(c)).toBe(grounded);
    const { result } = renderHook(() => useAnalysis(c));
    expect(result.current).toEqual({ analysis: grounded, settling: false });
    act(() => jest.runAllTimers());
    expect(mockAnalyse).toHaveBeenCalledTimes(1);
  });

  it("renaming a plane does not analyse it again", () => {
    const a = design("a");
    mockAnalyse.mockReturnValue(flies);
    const { result, rerender } = renderHook(({ d }) => useAnalysis(d), {
      initialProps: { d: a },
    });
    act(() => jest.runAllTimers());
    expect(mockAnalyse).toHaveBeenCalledTimes(1);
    // A rename is a new design object that shares the same parts.
    rerender({ d: { ...a, name: "Zoomer" } });
    act(() => jest.runAllTimers());
    expect(result.current).toEqual({ analysis: flies, settling: false });
    expect(mockAnalyse).toHaveBeenCalledTimes(1);
  });
});
