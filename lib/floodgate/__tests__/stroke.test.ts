import { heightAt, levelAt, waterAt } from "../sim";
import { newSession, setGate, stepSession, useTool as applyTool } from "../session";
import type { Session, Tool, ValleyId } from "../types";
import { VALLEYS } from "../valleys";

const run = (s: Session, seconds: number, until?: () => boolean): number => {
  for (let i = 0; i < seconds * 60; i++) {
    stepSession(s);
    if (until?.()) return i / 60;
  }
  return Infinity;
};

/** One swipe in half a second, straight, as a child draws it. */
function swipe(
  s: Session,
  tool: Tool,
  from: readonly [number, number],
  to: readonly [number, number]
) {
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    applyTool(
      s,
      tool,
      from[0] + (to[0] - from[0]) * k,
      from[1] + (to[1] - from[1]) * k,
      1 / 60,
      i === 0
    );
    stepSession(s);
  }
}

/** The nearest running river that lies higher than a place. */
function riverBy(s: Session, x: number, z: number): [number, number] {
  const above = heightAt(s.field, x, z) + 1;
  let best: [number, number] = [0, 0];
  let least = Infinity;
  for (let a = -60; a < 60; a += 1)
    for (let b = -60; b < 50; b += 1) {
      const far = Math.hypot(a - x, b - z);
      if (
        far < least &&
        far > 6 &&
        waterAt(s.field, a, b) > 0.35 &&
        levelAt(s.field, a, b) > above
      ) {
        least = far;
        best = [a, b];
      }
    }
  return best;
}

const CASES: readonly [ValleyId, string][] = (
  ["creek", "canyon", "beach"] as const
).flatMap((id) =>
  VALLEYS[id].goals
    .filter((g) => g.kind === "water")
    .map((g): [ValleyId, string] => [id, g.id])
);

describe("a stroke of the finger", () => {
  it.each(CASES)("%s: one line brings the river to the %s", (id, goalId) => {
    const s = newSession(id, "play", { goals: [], finds: [] });
    setGate(s, 1);
    run(s, 16);
    const now = s.goals.find((g) => g.goal.id === goalId)!;
    if (now.isDone) return;
    const { x, z } = now.goal;
    const from = riverBy(s, x, z);
    let took = Infinity;
    // Round the mesas or through them: the canyon may take a few goes.
    for (let go = 1; go <= (id === "canyon" ? 3 : 1) && !now.isDone; go++) {
      swipe(s, "dig", from, [x, z]);
      took = run(s, 25, () => now.isDone);
    }
    expect(took).toBeLessThan(25);
  });

  it("makes a dam in one swipe across a river bed", () => {
    const s = newSession("creek", "play", { goals: [], finds: [] });
    const at = VALLEYS.creek.things.find((t) => t.kind === "bridge")!;
    swipe(s, "stone", [at.x - 14, at.z - 8], [at.x + 14, at.z - 8]);
    setGate(s, 1);
    run(s, 25);
    // The river stands behind it, and hardly any is below.
    expect(waterAt(s.field, at.x, at.z + 10)).toBeLessThan(0.3);
  });
});
