/**
 * The parents' choice of the people shown (1.78): nobody at all, those in
 * the lifeboats, or those who come off her into the water too (and are
 * always picked up).
 */
export type PeopleMode = "off" | "boats" | "splash";
export const PEOPLE_MODES: readonly PeopleMode[] = ["off", "boats", "splash"];
