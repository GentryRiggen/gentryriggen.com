import localFont from "next/font/local";

/** Fat, soft and a little crooked: the letters on an old mystery's poster. */
export const tattleDisplay = localFont({
  src: "../../fonts/fraunces-900-latin.woff2",
  weight: "900",
  variable: "--font-tattle-display",
  display: "swap",
});

/** The same hand, for everything to read. */
export const tattleText = localFont({
  src: "../../fonts/fraunces-600-latin.woff2",
  weight: "600",
  variable: "--font-tattle-text",
  display: "swap",
});
