export const HARDPOINT_VERSION = "0.43.1-full-hands-test";

/**
 * The opening's revision (0.24.0): bumped by any release that changes the
 * early game (first launch, the drills, the first ranks, the unlock
 * ladder). A save started under an older one that has played is offered a
 * fresh start once (`shouldOfferFreshStart` in ./unlocks.ts), and the
 * changelog entry says the start of the game changed.
 */
export const EARLY_GAME_REV = 4;
