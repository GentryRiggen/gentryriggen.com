import localFont from "next/font/local";

/**
 * The games' own title letters. Not preloaded: a browser fetches one only
 * when that game's name is drawn.
 */
const flood = localFont({
  src: "../../fonts/league-gothic-latin.woff2",
  weight: "400",
  variable: "--font-gc-flood",
  display: "swap",
  preload: false,
});
const tide = localFont({
  src: "../../fonts/shrikhand-latin.woff2",
  weight: "400",
  variable: "--font-gc-tide",
  display: "swap",
  preload: false,
});
const bug = localFont({
  src: "../../fonts/londrina-solid-900-latin.woff2",
  weight: "900",
  variable: "--font-gc-bug",
  display: "swap",
  preload: false,
});
const hard = localFont({
  src: "../../fonts/saira-latin.woff2",
  weight: "300 600",
  variable: "--font-gc-hard",
  display: "swap",
  preload: false,
});
const tattle = localFont({
  src: "../../fonts/fraunces-900-latin.woff2",
  weight: "900",
  variable: "--font-gc-tattle",
  display: "swap",
  preload: false,
});

export const TITLE_FONTS = `${flood.variable} ${tide.variable} ${bug.variable} ${hard.variable} ${tattle.variable}`;
