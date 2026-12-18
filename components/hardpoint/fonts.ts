import { Saira, Saira_Extra_Condensed } from "next/font/google";

/** Names, numbers, headings and buttons; loaded on /hardpoint routes only. */
export const hpDisplay = Saira_Extra_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-hp-display",
  display: "swap",
});

/** Body text. */
export const hpBody = Saira({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-hp-body",
  display: "swap",
});
