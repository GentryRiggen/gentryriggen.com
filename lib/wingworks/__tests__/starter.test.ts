import { analyse } from "../sim/verdict";
import { starterPlane } from "../starter";
import { testPlane } from "./fixtures";

describe("starterPlane", () => {
  it("is named Starter and analyses as ready", () => {
    const p = starterPlane("s", 1);
    expect(p.name).toBe("Starter");
    expect(analyse(p).verdict.kind).toBe("ready");
  });

  it("has the same parts as the test plane", () => {
    expect(starterPlane("test", 1).parts).toEqual(testPlane().parts);
  });
});
