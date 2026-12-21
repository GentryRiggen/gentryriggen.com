/**
 * What changed in each Wingworks release, newest first. Shown on the Versions
 * page.
 *
 * Every bump of WINGWORKS_VERSION needs a new entry at the top (a test
 * enforces it), in plain words a young pilot or their parent would follow.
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
    version: "0.1.1",
    date: "2026-12-20",
    title: "Propellers point the right way",
    highlights: [
      "Propellers on the wings now point forward and pull the plane along",
      "A propeller on the tail pushes the plane forward. Tap it, then Rotate, to turn it round",
      "Wheels, tanks and cargo boxes stay the right way up wherever you put them",
      "Wings and tail pieces only go where they can lie flat",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-12-20",
    title: "First flight",
    highlights: [
      "Build a plane from parts: wings, engines, tail and more",
      "See why it flies, or why it does not, before you take off",
      "Fly around the home island",
      "Crashes send parts flying, and your plane is never lost",
    ],
  },
];
