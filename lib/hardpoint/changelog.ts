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
