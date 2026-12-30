import { BARS, shapeOf, startWait, type Wait } from "../wait";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function start(clipMs: number | null) {
  const changes: Partial<Wait>[] = [];
  const waiting = startWait({
    clipMs,
    voice: null,
    now: Date.now,
    onChange: (change) => changes.push(change),
  });
  return { waiting, changes };
}

it("has its words sent before long, when nobody says how that goes", () => {
  const { changes } = start(2_000);
  jest.advanceTimersByTime(1_100);
  expect(changes).toEqual([]);
  jest.advanceTimersByTime(200);
  expect(changes).toEqual([{ at: "listening" }]);
});

it("believes what it is told over that", () => {
  const { waiting, changes } = start(2_000);
  waiting.onSent(0.5);
  jest.advanceTimersByTime(20_000);
  expect(changes).toEqual([]);
  waiting.onSent(1);
  waiting.onSent(1);
  jest.advanceTimersByTime(0);
  expect(changes).toEqual([{ at: "listening" }]);
});

it("listens longer to more of it", () => {
  const thinksAfter = (clipMs: number) => {
    const { waiting, changes } = start(clipMs);
    waiting.onSent(1);
    let ms = 0;
    while (changes.length < 2 && ms < 60_000) {
      jest.advanceTimersByTime(100);
      ms += 100;
    }
    waiting.stop();
    return ms;
  };
  expect(thinksAfter(40_000)).toBeGreaterThan(thinksAfter(2_000) + 4_000);
});

it("does nothing more once it is stopped", () => {
  const { waiting, changes } = start(null);
  jest.advanceTimersByTime(100);
  expect(waiting.stop()).toBe(300);
  jest.advanceTimersByTime(60_000);
  expect(changes).toEqual([]);
});

it("keeps the shape of a voice, however quiet it was", () => {
  const shape = shapeOf([0, 0, 0.1, 0.2, 0.2, 0.1, 0, 0])!;
  expect(shape).toHaveLength(BARS);
  expect(Math.max(...shape)).toBe(1);
  expect(shape[0]).toBeCloseTo(0.12);
  expect(shapeOf([])).toBeNull();
  expect(shapeOf([0, 0, 0, 0])).toBeNull();
});
