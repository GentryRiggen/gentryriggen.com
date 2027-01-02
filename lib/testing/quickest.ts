/**
 * How long some work takes, for tests that hold it to a budget (never
 * shipped). A busy machine must not fail them, so it counts the processor
 * time this process used, not the clock on the wall, which also counts waiting
 * for a turn; and it takes the quickest of several goes, as the first ones
 * are slow while the code warms up. Work that has really grown slow is slow
 * every time, and still fails.
 *
 *   expect(quickestMs(() => validateShip(ship), 100)).toBeLessThan(100);
 *
 * It stops at the first go within `enoughMs`.
 */
export function quickestMs(
  work: () => void,
  enoughMs: number,
  goes = 10
): number {
  let best = Infinity;
  for (let i = 0; i < goes && best >= enoughMs; i++) {
    const from = process.cpuUsage();
    work();
    const { user, system } = process.cpuUsage(from);
    best = Math.min(best, (user + system) / 1000);
  }
  return best;
}
