/**
 * What changed in each Hardpoint release, newest first. Shown on the
 * Versions page.
 *
 * Every bump of HARDPOINT_VERSION needs a new entry at the top (a test
 * enforces it).
 */
export interface Release {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG: readonly Release[] = [
  {
    version: "0.3.0",
    date: "2026-12-13",
    title: "First battle",
    highlights: [
      "Tap Deploy to fight a computer commander across three lanes",
      "Your mechs land cloaked: the enemy sees only what they cost until they fire or get hit",
      "Scouts, Brawlers, Lancers, Artillery and Holo Decoys, each hitting different slots (the little grid on every card shows where)",
      "Front mechs guard the back row, hit mechs shoot back if they can reach, and an open lane lets you hit their Command Walker",
      "Your Command Walker's gun can plink any revealed mech once a turn",
      "Tap a target to see the damage before you fire. Topple their Walker to win",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-12-13",
    title: "Mechs, not ships",
    highlights: [
      "The game is now Hardpoint: walking war machines instead of warships, with a new icon",
      "Coming next: your first battle. Three lanes, cloaked mechs and a Command Walker to topple",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-12-12",
    title: "Raise the flag",
    highlights: [
      "A title screen, a home-screen icon and this page (back when it was called Broadside)",
      "Coming next: your first battle",
    ],
  },
];
