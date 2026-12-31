import fs from "node:fs";
import path from "node:path";
import { DARE_IDS, valleyOf } from "@/lib/floodgate/dareIds";
import { dareOf } from "@/lib/floodgate/dares";
import { VALLEYS } from "@/lib/floodgate/valleys";
import spots from "../dareSpots.json";
import { darePins } from "../hud/pinsOf";
import { ALL_PICTURES, darePicture } from "../pictures";

const SPOTS: Record<string, Record<string, number[]>> = spots;
/** The way off the map is far from where the duck is. */
const NOT_SHOWN = ["creek-2 want-0"];

const AGAIN = "run: node scripts/floodgate-pictures.mjs dares";

it.each(DARE_IDS)("%s has its picture, a small one", (id) => {
  const file = path.join(process.cwd(), "public", darePicture(id));
  expect({ id, isThere: fs.existsSync(file), AGAIN }).toEqual({
    id,
    isThere: true,
    AGAIN,
  });
  expect(fs.statSync(file).size).toBeLessThan(45_000);
  // On a trip without a connection too.
  expect(ALL_PICTURES).toContain(darePicture(id));
});

it.each(DARE_IDS)("%s says without words what it is about", (id) => {
  const pins = darePins(VALLEYS[valleyOf(id)], dareOf(id));
  expect(pins.length).toBeGreaterThan(0);
  for (const pin of pins) {
    if (pin.isLoose || NOT_SHOWN.includes(`${id} ${pin.id}`)) continue;
    const [x, y] = SPOTS[id]?.[pin.id] ?? [];
    // Its head and its stem are inside the picture.
    expect({ id, pin: pin.id, x: x > 0.09 && x < 0.91 }).toEqual({
      id,
      pin: pin.id,
      x: true,
    });
    expect(y).toBeGreaterThan(0.29);
    expect(y).toBeLessThan(0.97);
  }
});
