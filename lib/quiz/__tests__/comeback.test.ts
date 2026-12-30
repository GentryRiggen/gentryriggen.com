import { comebackOf } from "../comeback";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2030, 0, 20);
const last = (result: "knew" | "learned" | "not_yet", days = 7) => ({
  result,
  at: now - days * DAY,
});

it("says what a child can do now that they couldn't", () => {
  expect(comebackOf(last("not_yet", 1), "knew", now)).toBe("got");
  expect(comebackOf(last("not_yet", 1), "learned", now)).toBe("got");
  expect(comebackOf(last("learned", 2), "knew", now)).toBe("alone");
  expect(comebackOf(last("knew"), "knew", now)).toBe("still");
});

it("says nothing when it went no better, or for the first time", () => {
  expect(comebackOf(undefined, "knew", now)).toBeNull();
  expect(comebackOf(last("not_yet"), "not_yet", now)).toBeNull();
  expect(comebackOf(last("not_yet"), "needs_parent", now)).toBeNull();
  expect(comebackOf(last("learned"), "learned", now)).toBeNull();
  expect(comebackOf(last("knew"), "learned", now)).toBeNull();
  // Yesterday's is hardly something that stayed.
  expect(comebackOf(last("knew", 1), "knew", now)).toBeNull();
});
