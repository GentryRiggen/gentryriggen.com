import type { FloodKind, ThingId, YearAsk } from "@/lib/floodgate/types";
import type { MarkId } from "./kit/icons";

/** What is coming, on top of the screen all year. */
export const FLOODS: Record<FloodKind, { name: string; icon: MarkId }> = {
  wave: { name: "One big wave", icon: "wave" },
  long: { name: "A long flood", icon: "long" },
  two: { name: "Two waves", icon: "two" },
};

const SILLY: Partial<Record<ThingId, string>> = {
  picnic: "picnic",
  stall: "stall",
  tent: "tent",
  washing: "washing",
};

export const askWords = (ask: YearAsk): string => {
  if (ask.kind === "fill") return "Fill the pond";
  if (ask.kind === "bridge") return "Save the bridge";
  return `Keep the ${SILLY[ask.of] ?? "picnic"} dry`;
};
export const askIcon = (ask: YearAsk): MarkId =>
  ask.kind === "fill" ? "pond" : ask.kind === "bridge" ? "bridge" : "basket";

/** Where one of the offers lies: 0 up the hill, 2 by the river. */
export const PLACES = ["Up the hill", "On the slope", "By the river"] as const;
