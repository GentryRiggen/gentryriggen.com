import localFont from "next/font/local";

/** Chunky hand-cut letters for names, titles and buttons. */
export const bugDisplay = localFont({
  src: "../../fonts/londrina-solid-900-latin.woff2",
  weight: "900",
  variable: "--font-bug-display",
  display: "swap",
});

/** Neat handwriting for everything written in the notebook. */
export const bugHand = localFont({
  src: "../../fonts/patrick-hand-latin.woff2",
  weight: "400",
  variable: "--font-bug-hand",
  display: "swap",
});
