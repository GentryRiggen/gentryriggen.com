import { CLUES } from "../clues";
import { placeName } from "../placeNames";
import { FIND_IDS, VALLEY_IDS } from "../types";
import { VALLEYS } from "../valleys";
import { captionOf } from "../voice/lines";

it("has a name and a want for every place", () => {
  for (const valley of VALLEY_IDS) {
    for (const goal of VALLEYS[valley].goals) {
      const at = `${valley}-${goal.id}`;
      expect([at, placeName(valley, goal)]).not.toEqual([at, ""]);
      expect([at, captionOf(`wants-${valley}-${goal.id}`)]).not.toEqual([
        at,
        "",
      ]);
    }
  }
});

it("gives every buried thing one short clue", () => {
  for (const id of FIND_IDS) {
    expect(CLUES[id].length).toBeGreaterThan(10);
    expect(CLUES[id].split(" ").length).toBeLessThanOrEqual(9);
  }
});
