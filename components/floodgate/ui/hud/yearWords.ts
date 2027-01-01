import type {
  FloodKind,
  Goal,
  Offer,
  ThingId,
  WantId,
} from "@/lib/floodgate/types";
import type { MarkId } from "./kit/icons";

/** What is coming, on top of the screen all year. */
export const FLOODS: Record<FloodKind, { name: string; icon: MarkId }> = {
  wave: { name: "One big wave", icon: "wave" },
  long: { name: "A long flood", icon: "long" },
  two: { name: "Two waves", icon: "two" },
};

/** What wants something of the river: who it is, and what it is. */
export const WANTS: Record<WantId, { who: string; ask: string }> = {
  pond: { who: "A pond", ask: "Fill the pond" },
  wheel: { who: "A mill", ask: "Turn the mill" },
  fountain: { who: "A fountain", ask: "Fill the fountain" },
  field: { who: "A farm", ask: "Water the field" },
  moat: { who: "A castle", ask: "Fill the moat" },
  oasis: { who: "Palm trees", ask: "Water the palms" },
  bridge: { who: "A bridge", ask: "Bridge the river" },
};
/** How each is drawn in the other valleys; the bridge has a sign of its own. */
export const drawnAs = (want: WantId): Goal["drawn"] | null =>
  want === "bridge" ? null : want;

const WHO: Partial<Record<ThingId, string>> = {
  house: "A house",
  bakery: "A bakery",
  shop: "A shop",
  school: "A school",
  museum: "A museum",
  bandstand: "A bandstand",
  greenhouse: "A greenhouse",
  windmill: "A windmill",
  clocktower: "A clock tower",
  barn: "A barn",
  bigwheel: "A big wheel",
};
export const whoOf = ({ thing, want }: Offer): string =>
  want ? WANTS[want].who : (WHO[thing ?? "house"] ?? "A house");
/** What it means to have them. */
export const needOf = ({ want }: Offer): string =>
  want ? WANTS[want].ask : "Keep it dry";
