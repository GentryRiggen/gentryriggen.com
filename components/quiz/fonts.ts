import localFont from "next/font/local";

/** Headings, buttons, names and questions: a plain, modern face made to be read easily. */
export const dunnoDisplay = localFont({
  src: "../../fonts/lexend-latin.woff2",
  weight: "400 800",
  variable: "--font-dunno-display",
  display: "swap",
});

/** What they read by themselves: letters made for people learning to. */
export const dunnoReading = localFont({
  src: [
    { path: "../../fonts/andika-400-latin.woff2", weight: "400" },
    { path: "../../fonts/andika-700-latin.woff2", weight: "700" },
  ],
  variable: "--font-dunno-reading",
  display: "swap",
});
