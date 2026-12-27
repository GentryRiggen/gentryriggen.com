/**
 * The parents' choice of the people shown (1.78): nobody at all, those in
 * the lifeboats, those who come off her into the water too, or everybody
 * jumping in (1.80, how the game comes). Whoever is in the water is always
 * picked up.
 */
export type PeopleMode = "off" | "boats" | "splash" | "everyone";
export const PEOPLE_MODES: readonly PeopleMode[] = [
  "off",
  "boats",
  "splash",
  "everyone",
];
