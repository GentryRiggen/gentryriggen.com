import { TOY_IDS } from "@/lib/tides-out/cars";
import { LANDS } from "@/lib/tides-out/lands";
import { LAND_LOOKS } from "../engine/lands";
import { LAND_PICTURES } from "../pictures";

// What a land's things may be without a model of their own.
const SHARED: readonly string[] = [...TOY_IDS, "ufo", "cheer"];

it.each(LANDS)("$name has a look, a picture and every model", (land) => {
  const look = LAND_LOOKS[land.id]!;
  expect(look).toBeDefined();
  expect(LAND_PICTURES).toContain(land.id);
  const worlds = [land.world(0.3), ...land.levels.map((l) => l.world(0.3))];
  for (const w of worlds)
    for (const { id } of [...w.things, ...w.movers])
      expect([...Object.keys(look.models), ...SHARED]).toContain(id);
});
