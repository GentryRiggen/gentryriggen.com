import { push } from "../ui/Controls";

describe("how hard the stick is pushed", () => {
  it("lets a resting thumb lie still", () => {
    expect(push(0)).toBe(0);
    expect(push(0.1)).toBe(0);
  });

  it("grows with the push, and is flat out before the edge", () => {
    expect(push(0.3)).toBeGreaterThan(0);
    expect(push(0.5)).toBeGreaterThan(push(0.3));
    expect(push(0.8)).toBe(1);
    expect(push(1.6)).toBe(1);
  });
});
