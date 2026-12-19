import localFont from "next/font/local";

/** Names, numbers, headings and buttons; loaded on /hardpoint routes only. */
export const hpDisplay = localFont({
  src: [
    {
      path: "../../fonts/saira-extra-condensed-600-latin.woff2",
      weight: "600",
    },
    {
      path: "../../fonts/saira-extra-condensed-700-latin.woff2",
      weight: "700",
    },
    {
      path: "../../fonts/saira-extra-condensed-800-latin.woff2",
      weight: "800",
    },
  ],
  variable: "--font-hp-display",
  display: "swap",
});

/** Body text. */
export const hpBody = localFont({
  src: "../../fonts/saira-latin.woff2",
  weight: "300 600",
  variable: "--font-hp-body",
  display: "swap",
});
