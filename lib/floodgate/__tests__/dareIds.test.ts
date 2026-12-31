import { DARE_IDS, nextDare, valleyOf } from "../dareIds";

it("goes on to the next dare, the next valley, and round", () => {
  expect(DARE_IDS).toHaveLength(24);
  expect(nextDare("creek-1")).toBe("creek-2");
  expect(nextDare("creek-6")).toBe("canyon-1");
  expect(nextDare("beach-6")).toBe("creek-1");
  expect(valleyOf("volcano-3")).toBe("volcano");
});
