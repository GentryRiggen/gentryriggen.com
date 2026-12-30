import localFont from "next/font/local";

/** Headings, buttons and names. */
export const dunnoDisplay = localFont({
  src: "../../fonts/bricolage-grotesque-latin.woff2",
  weight: "600 800",
  variable: "--font-dunno-display",
  display: "swap",
});

/** Everything there is to read: letters made for people learning to. */
export const dunnoReading = localFont({
  src: [
    { path: "../../fonts/andika-400-latin.woff2", weight: "400" },
    { path: "../../fonts/andika-700-latin.woff2", weight: "700" },
  ],
  variable: "--font-dunno-reading",
  display: "swap",
});

/** What Dunno writes. */
export const dunnoHand = localFont({
  src: "../../fonts/patrick-hand-latin.woff2",
  weight: "400",
  variable: "--font-dunno-hand",
  display: "swap",
});
