import { cueOn, newLesson } from "../lesson";
import { QUIET_IDS } from "../quiet";

describe("being shown how", () => {
  it.each(QUIET_IDS)("%s: the hand keeps it in, and soon", (id) => {
    const lesson = newLesson(id);
    const cues = new Set<string>();
    let t = 0;
    while (!lesson.isDone && t < 12) {
      lesson.step(1 / 60);
      cues.add(cueOn(lesson.q));
      t += 1 / 60;
    }
    expect(lesson.isDone).toBe(true);
    expect(lesson.q.strain).toBeLessThan(0.5);
    expect(t).toBeLessThan(7);
    expect(cues.size).toBeGreaterThanOrEqual(id === "balance" ? 1 : 2);
  });
});
