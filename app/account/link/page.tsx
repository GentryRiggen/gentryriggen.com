import type { Metadata } from "next";
import LinkPage from "@/components/account/LinkPage";

export const metadata: Metadata = {
  title: "Sign in | gentryriggen.com",
  description: "Sign in to your games on gentryriggen.com.",
  robots: { index: false, follow: false },
  // The address holds a one-time code: pass on the site's name alone (which
  // the Firebase key needs to see).
  referrer: "strict-origin",
};

export default function AccountLinkPage() {
  return <LinkPage />;
}
