import localFont from "next/font/local";

/** The rounded display font, loaded on /bug-safari only. */
export const bugDisplay = localFont({
  src: "../../fonts/fredoka-latin.woff2",
  weight: "500 700",
  variable: "--font-bug-display",
  display: "swap",
});
