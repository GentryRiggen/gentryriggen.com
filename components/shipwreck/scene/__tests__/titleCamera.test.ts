import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { pointsInFrame, type V3 } from "../cameraMath";
import { shipOutline, titleFit } from "../titleCamera";

/** A long box on the sea, as a ship sailing at `x`. */
function ship(length: number, height: number, x = 0): Group {
  const g = new Group();
  const hull = new Mesh(
    new BoxGeometry(length, height, length / 9),
    new MeshBasicMaterial()
  );
  hull.position.y = height / 2 - 8;
  g.add(hull);
  g.position.x = x;
  g.updateMatrixWorld(true);
  return g;
}

describe("the start screen's camera (1.64)", () => {
  const from = { pos: [280, 52, 171], target: [10, 6, 0] };
  const fov = 42;
  const tanY = Math.tan((fov * Math.PI) / 360);

  it.each([
    ["a little ship, a wide stage", 44, 50, 1.6],
    ["a giant, a wide stage", 365, 75, 1.6],
    ["a liner on a phone", 240, 60, 1.1],
    ["a liner on a tall stage", 240, 60, 0.8],
  ])("holds all of her, big: %s", (_, length, height, aspect) => {
    const points = shipOutline(ship(length, height, 30));
    const out = { pos: [0, 0, 0] as V3, target: [0, 0, 0] as V3 };
    expect(titleFit(from, points, aspect, fov, out)).toBe(true);
    expect(out.pos[1]).toBeGreaterThan(0);
    const fits = (share: number) =>
      pointsInFrame(
        out.pos,
        out.target,
        points,
        tanY * aspect * share,
        tanY * share
      );
    expect(fits(1)).toBe(true);
    // And not a small ship in a big sea.
    expect(fits(0.6)).toBe(false);
  });

  it("has nothing to fit with no points", () => {
    const out = { pos: [0, 0, 0] as V3, target: [0, 0, 0] as V3 };
    expect(titleFit(from, [], 1.5, fov, out)).toBe(false);
  });
});
