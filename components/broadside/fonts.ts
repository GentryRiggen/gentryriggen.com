import { Cinzel } from "next/font/google";

/** The brass-plaque display font, loaded on /broadside routes only. */
export const bsDisplay = Cinzel({
  subsets: ["latin"],
  weight: ["700", "900"],
  variable: "--font-bs-display",
  display: "swap",
});
