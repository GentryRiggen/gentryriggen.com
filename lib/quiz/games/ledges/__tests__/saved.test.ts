import { newClimber } from "../climber";
import { climbsInMemory, climbsOnThisIPad } from "../saved";

const KEY = "quiz:ledges:v1";
const higher = { ...newClimber(), best: 9, asked: 30 };

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

it("keeps each child’s own, by their id and nothing else about them", () => {
  const keep = climbsOnThisIPad();
  expect(keep.read("robin")).toEqual(newClimber());
  keep.write("robin", higher);
  expect(climbsOnThisIPad().read("robin")).toEqual(higher);
  expect(keep.read("sky").best).toBe(0);
  expect(Object.keys(JSON.parse(localStorage.getItem(KEY)!))).toEqual([
    "robin",
  ]);
});

it("never takes a line down that another tab put higher", () => {
  climbsOnThisIPad().write("robin", higher);
  climbsOnThisIPad().write("robin", { ...higher, best: 4 });
  expect(climbsOnThisIPad().read("robin").best).toBe(9);
});

it("goes on with nothing when what is kept is spoilt", () => {
  for (const bad of [
    "{",
    "3",
    "[]",
    '{"robin":7}',
    '{"robin":{"facts":[1]}}',
  ]) {
    localStorage.setItem(KEY, bad);
    const keep = climbsOnThisIPad();
    expect(keep.read("robin")).toEqual(newClimber());
    keep.write("robin", higher);
    expect(keep.read("robin").best).toBe(9);
  }
});

it("lasts until the page is closed on an iPad that keeps nothing", () => {
  const no = () => {
    throw new DOMException("No", "SecurityError");
  };
  jest.spyOn(Storage.prototype, "getItem").mockImplementation(no);
  const set = jest.spyOn(Storage.prototype, "setItem").mockImplementation(no);
  const keep = climbsOnThisIPad();
  keep.write("robin", higher);
  expect(keep.read("robin")).toEqual(higher);
  expect(set).not.toHaveBeenCalled();
});

it("stores nothing at all for the grown-up’s practice", () => {
  const keep = climbsInMemory();
  keep.write("robin", higher);
  expect(keep.read("robin")).toEqual(higher);
  expect(localStorage).toHaveLength(0);
});
