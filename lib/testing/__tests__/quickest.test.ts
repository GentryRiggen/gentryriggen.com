import { quickestMs } from "../quickest";

const spin = (ms: number) => {
  const from = process.cpuUsage();
  for (;;) {
    const { user, system } = process.cpuUsage(from);
    if (user + system >= ms * 1000) return;
  }
};

it("fails work that is slow every time", () => {
  let goes = 0;
  const ms = quickestMs(
    () => {
      goes++;
      spin(20);
    },
    10,
    3
  );
  expect(ms).toBeGreaterThanOrEqual(20);
  expect(goes).toBe(3);
});

it("forgives a slow start, and stops once it is quick enough", () => {
  let goes = 0;
  const ms = quickestMs(() => {
    if (++goes < 3) spin(60);
  }, 50);
  expect(ms).toBeLessThan(50);
  expect(goes).toBeGreaterThanOrEqual(3);
  expect(goes).toBeLessThan(10);
});

it("doesn't count the time spent waiting", () => {
  const wait = new Int32Array(new SharedArrayBuffer(4));
  const ms = quickestMs(() => void Atomics.wait(wait, 0, 0, 200), 100);
  expect(ms).toBeLessThan(100);
});
