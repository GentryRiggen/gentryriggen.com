import { Chakra_Petch } from "next/font/google";

/** The hard-edged display font, loaded on /hardpoint routes only. */
export const hpDisplay = Chakra_Petch({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-hp-display",
  display: "swap",
});
