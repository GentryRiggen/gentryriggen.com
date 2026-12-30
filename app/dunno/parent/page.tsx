import type { Metadata } from "next";
import ParentApp from "@/components/quiz/parent/ParentApp";
import { QUIZ_NAME } from "@/lib/quiz/name";

export const metadata: Metadata = {
  title: `${QUIZ_NAME} for grown-ups`,
  description: "A spoken learning game for one family.",
  // Not the home page's: this one is found only by being told the address.
  alternates: { canonical: null },
  robots: { index: false, follow: false },
};

export default function DunnoParentPage() {
  return <ParentApp />;
}
