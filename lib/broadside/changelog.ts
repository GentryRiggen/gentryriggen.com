/**
 * What changed in each Broadside release, newest first. Shown on the
 * Versions page.
 *
 * Every bump of BROADSIDE_VERSION needs a new entry at the top (a test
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
    version: "0.1.0",
    date: "2026-12-12",
    title: "Raise the flag",
    highlights: [
      "Broadside has a home: a title screen, a home-screen icon and this page",
      "Coming next: your first battle. Three lanes, a hidden fleet and a flagship to sink",
    ],
  },
];
