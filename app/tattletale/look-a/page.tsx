import type { Metadata } from "next";
import RealRoom from "@/components/tattletale/rooms/real/RealRoom";

export const metadata: Metadata = {
  title: "Gran's living room, look A",
  robots: { index: false, follow: false },
};

export default function LookAPage() {
  return <RealRoom />;
}
