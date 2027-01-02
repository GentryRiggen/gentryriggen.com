import type { Why } from "@/lib/tattletale/types";

/** What was good about your place, or gave it away: what anybody could see. */
export const WHYS: Readonly<Record<Why["is"], string>> = {
  kin: "You stood with more of the same.",
  friends: "You stood by things it goes with.",
  color: "You stood by something the same color.",
  size: "You stood by something the same size.",
  company: "You stood close to other things.",
  crowd: "There were lots of things around you.",
  table: "Up on the table, where it belongs.",
  by: "Snug up against something big.",
  wall: "Close up to the wall.",
  cover: "Only a bit of you showed.",
  dim: "It was dark there.",
  wrong: "It doesn't live in that room.",
  way: "You were right in the way.",
  floor: "It belongs up on a table.",
  alone: "You were all by yourself.",
  gap: "A bit too far from the other things.",
  edge: "You were hanging off the edge.",
  squash: "You were stuck in something else.",
  lamp: "You were right under the lamp.",
  first: "You were the first thing she saw.",
};
