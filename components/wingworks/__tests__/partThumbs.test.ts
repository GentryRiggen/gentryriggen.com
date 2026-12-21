const mockRenderer = jest.fn(() => {
  throw new Error("no WebGL just now");
});
jest.mock("three", () => ({
  ...jest.requireActual("three"),
  WebGLRenderer: function WebGLRenderer() {
    return mockRenderer();
  },
}));

import { partThumb, requestPartThumbs } from "../look/partThumbs";

describe("part pictures", () => {
  it("a WebGL failure is tried again by a later request, not given up for good", () => {
    requestPartThumbs(["propeller"]);
    expect(mockRenderer).toHaveBeenCalledTimes(1);
    expect(partThumb("propeller")).toBeNull();
    requestPartThumbs(["propeller"]);
    expect(mockRenderer).toHaveBeenCalledTimes(2);
  });
});
