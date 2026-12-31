import type { Valley, ValleyId } from "@/lib/floodgate/types";
import { BEACH } from "./beach";
import { CANYON } from "./canyon";
import { CREEK } from "./creek";
import { VOLCANO } from "./volcano";

export const VALLEYS: Record<ValleyId, Valley> = {
  creek: CREEK,
  canyon: CANYON,
  volcano: VOLCANO,
  beach: BEACH,
};
