import localFont from "next/font/local";

/** Fat 1970s poster letters for names, numbers and shouts. */
export const tideDisplay = localFont({
  src: "../../fonts/shrikhand-latin.woff2",
  weight: "400",
  variable: "--font-tide-display",
  display: "swap",
});

/** Everything to read, and every button. */
export const tideText = localFont({
  src: "../../fonts/rubik-latin.woff2",
  weight: "400 900",
  variable: "--font-tide-text",
  display: "swap",
});
