import type { Metadata } from "next";
import AccountPage from "@/components/account/AccountPage";

export const metadata: Metadata = {
  title: "Your account | gentryriggen.com",
  description:
    "One sign-in for every game on gentryriggen.com: keep your progress on any device.",
  robots: { index: false, follow: false },
};

export default function Account() {
  return <AccountPage />;
}
