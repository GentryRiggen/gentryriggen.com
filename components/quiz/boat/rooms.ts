import type { Doodle } from "@/lib/quiz/doodles";
import type { SkillId } from "@/lib/quiz/types";
import type { Felt, RoomDrawing } from "../ink/doodles";

// Where every room is on the boat, and what is on its door.

export interface RoomInfo {
  id: SkillId;
  name: string;
  /** As it fits on the door. */
  door: readonly [string, string?];
  drawing: Doodle | RoomDrawing;
  /** What goes on in there, for somebody of seven. */
  about: string;
  felt: Felt;
}

const deck = (felt: Felt, rooms: Omit<RoomInfo, "felt" | "name">[]) =>
  rooms.map((room): RoomInfo => ({
    ...room,
    felt,
    name: room.door.filter(Boolean).join(" "),
  }));

export const WORLD_DECK = deck("world", [
  {
    id: "science",
    door: ["Science"],
    drawing: "sprout",
    about: "How the world works",
  },
  {
    id: "places-people",
    door: ["Places and", "people"],
    drawing: "globe",
    about: "Where people live, and how",
  },
]);

export const STORY_DECK = deck("story", [
  {
    id: "word-reading",
    door: ["Word", "reading"],
    drawing: "letters",
    about: "Working out what the letters say",
  },
  {
    id: "read-aloud",
    door: ["Reading", "aloud"],
    drawing: "horn",
    about: "Reading a bit out loud",
  },
  {
    id: "key-details",
    door: ["Finding", "details"],
    drawing: "glass",
    about: "Spotting what a story told you",
  },
  {
    id: "main-idea",
    door: ["Main idea"],
    drawing: "target",
    about: "What a story is mostly about",
  },
  {
    id: "vocabulary",
    door: ["Word", "meaning"],
    drawing: "book",
    about: "What words mean",
  },
  {
    id: "inference",
    door: ["Working", "it out"],
    drawing: "paw",
    about: "Using clues the story gives you",
  },
]);

export const NUMBER_DECK = deck("number", [
  {
    id: "add-subtract",
    door: ["Adding and", "subtracting"],
    drawing: "frame",
    about: "Putting together and taking away",
  },
  {
    id: "place-value",
    door: ["Place value"],
    drawing: "blocks",
    about: "Tens and ones",
  },
  {
    id: "multiply-divide",
    door: ["Multiplying", "and dividing"],
    drawing: "rows",
    about: "Rows, groups and sharing out",
  },
  {
    id: "word-problems",
    door: ["Story", "problems"],
    drawing: "bus",
    about: "Numbers hiding in a story",
  },
  {
    id: "time-money",
    door: ["Time and", "money"],
    drawing: "clock",
    about: "Clocks and coins",
  },
  {
    id: "fractions",
    door: ["Fractions"],
    drawing: "pie",
    about: "Halves, and other fair parts",
  },
]);

export const ALL_ROOMS = [...WORLD_DECK, ...STORY_DECK, ...NUMBER_DECK];

export const roomInfo = (id: SkillId): RoomInfo =>
  ALL_ROOMS.find((room) => room.id === id)!;
