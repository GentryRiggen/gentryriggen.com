import type { FindId } from "@/lib/floodgate/types";
import { captionOf } from "@/lib/floodgate/voice/lines";

const NAMES: Readonly<Record<FindId, string>> = {
  trex: "T. rex",
  minecart: "Mine cart",
  mammoth: "Mammoth",
  pharaoh: "Pharaoh",
  pot: "Very old pot",
  rocket: "Rocket",
  submarine: "Submarine",
  stonehead: "Stone head",
  treasure: "Treasure",
  anchor: "Anchor",
  whale: "Whale bones",
  bottle: "Bottle",
};

/** What it is called, and what is said about it. */
export const findWords = (id: FindId): { name: string; line: string } => ({
  name: NAMES[id],
  // "A T. rex. Teeth as long as bananas.": the name is there already.
  line: captionOf(`find-${id}`).replace(/^.*?\w{2}[.!?] /, ""),
});
