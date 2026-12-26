/** What a bug may wear for its picture. */
export const HAT_IDS = [
  "party",
  "top",
  "crown",
  "cowboy",
  "propeller",
  "wizard",
  "pirate",
  "chef",
  "bow",
  "flower",
  "helmet",
  "duck",
] as const;
export type HatId = (typeof HAT_IDS)[number];

export const HAT_NAMES: Readonly<Record<HatId, string>> = {
  party: "Party hat",
  top: "Top hat",
  crown: "Crown",
  cowboy: "Cowboy hat",
  propeller: "Propeller cap",
  wizard: "Wizard hat",
  pirate: "Pirate hat",
  chef: "Chef's hat",
  bow: "Big bow",
  flower: "Flower",
  helmet: "Space helmet",
  duck: "Rubber duck",
};

/** Said when a hat goes on: one of these, in turn. */
export const HAT_WORDS: readonly string[] = [
  "Ooh, very smart!",
  "Ha ha! That's perfect!",
  "Now that is a good-looking bug!",
  "It fits! How does it fit?",
  "Everybody will want one of those.",
];
