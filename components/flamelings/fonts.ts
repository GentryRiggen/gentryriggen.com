import localFont from "next/font/local";

/** The rounded storybook display font, loaded on /flamelings routes only. */
export const flDisplay = localFont({
  src: "../../fonts/fredoka-latin.woff2",
  weight: "500 700",
  variable: "--font-fl-display",
  display: "swap",
});
