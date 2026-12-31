/**
 * What gives each buried thing away, above the ground: it really stands there
 * (the notes beside `finds` in `valleys/`), so change one with the other.
 */
import type { FindId } from "./types";

export const CLUES: Readonly<Record<FindId, string>> = {
  trex: "A row of small stones, curved like ribs.",
  minecart: "A fence runs at a cliff, and stops.",
  mammoth: "Two long stones lean together. Like tusks.",
  pharaoh: "Four stones in the sand, very square.",
  pot: "A ring of bushes where nothing else grows.",
  rocket: "Somebody put a fence round nothing.",
  submarine: "A straight log, off a jetty to nowhere.",
  stonehead: "Stones in a ring, all looking in.",
  treasure: "Four palms, and an X between them.",
  anchor: "A post with nothing tied to it.",
  whale: "Two rows of stones, like ribs.",
  bottle: "A rowboat, a long way from water.",
};
