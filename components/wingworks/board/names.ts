import type { CargoKind } from "@/lib/wingworks/jobs/jobs";
import type { AirportId } from "@/lib/wingworks/world/world";
import type { IconName } from "../look/icons";

/** What rides: the picture and the word a screen reader hears. */
export const CARGO_LOOK: Record<CargoKind, { icon: IconName; name: string }> = {
  crate: { icon: "cargo-crate", name: "Crate" },
  apples: { icon: "cargo-apples", name: "Apples" },
  glass: { icon: "cargo-glass", name: "Glass" },
  mail: { icon: "cargo-mail", name: "Mail" },
  tools: { icon: "cargo-tools", name: "Tools" },
};

/** Each island's picture and name. */
export const ISLAND_LOOK: Record<AirportId, { icon: IconName; name: string }> =
  {
    home: { icon: "isle-home", name: "Home" },
    palm: { icon: "isle-palm", name: "Palm Key" },
    orchard: { icon: "isle-orchard", name: "Orchard Isle" },
    ridge: { icon: "isle-ridge", name: "Ridge Island" },
  };
