import { FILLS_IN } from "../tank";
import { playIn } from "./player";

test("flood after flood, the valley keeps its shape", () => {
  const p = playIn("creek");
  const { ground, first } = p.s.field;
  for (let n = 0; n < 5; n++)
    p.pull(0)
      .wait(FILLS_IN + 1)
      .pull(2)
      .wait(10);
  let most = 0;
  for (let i = 0; i < ground.length; i++)
    most = Math.max(most, first[i] - ground[i]);
  expect(most).toBeLessThan(2.1);
});
