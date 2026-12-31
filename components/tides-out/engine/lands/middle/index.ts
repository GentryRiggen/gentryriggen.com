import { bareLook } from "../bare";
import { fun, soft } from "../../toys/bits";

const box = fun((s) => s.add(soft(4, 16, 4, 0.4), 0xf2571a, [0, 8, 0]));
export const middleLook = {
  ...bareLook(0x8a6bff, 0xcfc2ff),
  models: { post: box, lamp: box },
};
