export const HARDPOINT_VERSION = "0.100.0";

/**
 * The icons' version, in their file names: raise it here, in
 * public/hardpoint.webmanifest and in scripts/hardpoint-paint/icons.mjs together
 * (hardpointHomeScreen.test.ts checks the page, the manifest and the files).
 */
export const HARDPOINT_ICON_VERSION = 6;
export const HARDPOINT_TAB_ICON = `/hardpoint-icons/icon-v${HARDPOINT_ICON_VERSION}.svg`;

/**
 * The opening's revision (0.24.0): bumped by any release that changes the
 * early game (first launch, training, the first ranks, the unlock
 * ladder). A save started under an older one that has played is offered a
 * fresh start once (`shouldOfferFreshStart` in ./unlocks.ts), and the
 * changelog entry says the start of the game changed.
 */
export const EARLY_GAME_REV = 8;
