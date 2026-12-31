import localFont from "next/font/local";

/** Tall sign-painter's capitals: names, numbers, every plate. */
export const floodDisplay = localFont({
  src: "../../fonts/league-gothic-latin.woff2",
  weight: "400",
  variable: "--font-flood-display",
  display: "swap",
});

/** Everything to read: the letters old railway signs had. */
export const floodText = localFont({
  src: [
    { path: "../../fonts/cabin-condensed-600-latin.woff2", weight: "600" },
    { path: "../../fonts/cabin-condensed-700-latin.woff2", weight: "700" },
  ],
  variable: "--font-flood-text",
  display: "swap",
});
