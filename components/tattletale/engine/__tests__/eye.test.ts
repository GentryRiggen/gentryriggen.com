import { Eye } from "../eye";
import { floorY, STOREY } from "../layout";

/** Two rows of pictures, and the most that is ever written over them. */
const WORDS = 196 + 84;

test.each([
  [390, 844],
  [375, 667],
])("on a phone of %i by %i no floor is behind the words", (w, h) => {
  const eye = new Eye();
  eye.resize(w, h);
  for (const f of [0, 1, 2]) {
    for (const close of [0, 1]) {
      eye.cut(eye.play(9, floorY(f), close));
      expect(eye.toScreen(9, 0, 0).y).toBeLessThanOrEqual(h - WORDS + 1);
    }
    // And the attic isn't behind the clock.
    eye.cut(eye.play(9, floorY(f), 0));
    expect(eye.toScreen(9, 3 * STOREY, 0).y).toBeGreaterThanOrEqual(40);
  }
});
