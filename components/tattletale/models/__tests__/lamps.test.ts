import { HOUSES } from "@/lib/tattletale/house";
import { dressOf } from "../dress";

/** Gran says "right under the lamp" of the lamps that hang there. */
it.each(Object.values(HOUSES))("$id: lamps are where they hang", (house) => {
  const { pendants } = dressOf(house);
  const hung = house.rooms.map(({ id, f }) => ({ f, x: pendants[id].x }));
  expect(house.lamps).toEqual(hung);
});
