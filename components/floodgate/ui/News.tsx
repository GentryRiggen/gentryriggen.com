import type { FindId, Goal } from "@/lib/floodgate/types";
import { DISPLAY, Plate } from "./kit";
import { findWords } from "./Finds";
import { DamIcon, FindIcon, GoalIcon } from "./placeIcons";

export type Item =
  | { readonly kind: "goal"; readonly goal: Goal }
  | { readonly kind: "find"; readonly id: FindId }
  | { readonly kind: "held"; readonly held: number };

const AWAKE: Record<Goal["drawn"], string> = {
  wheel: "The mill turns!",
  fountain: "The fountain plays!",
  pond: "The pond is full!",
  field: "The field is green!",
  oasis: "The oasis is awake!",
  moat: "The moat is full!",
  lamp: "The lamp is lit!",
  steps: "Steps over the sea!",
  rockpool: "The rock pool is full!",
};

/** What has just happened, on a small plate; it goes by itself. */
export default function News({ item }: { item: Item }) {
  return (
    <div data-testid="news" className="fg-news">
      <Plate className="flex items-center gap-3 py-2 pr-6 pl-3 sm:gap-4 sm:py-3 sm:pr-8 sm:pl-4 short:py-1.5">
        {item.kind === "goal" && (
          <GoalIcon
            drawn={item.goal.drawn}
            className="size-10 sm:size-14 short:size-9"
          />
        )}
        {item.kind === "find" && (
          <FindIcon
            id={item.id}
            className="size-10 text-[#ffd36b] sm:size-14 short:size-9"
          />
        )}
        {item.kind === "held" && (
          <DamIcon className="size-10 sm:size-14 short:size-9" />
        )}
        <span
          className={`${DISPLAY} text-3xl leading-none sm:text-5xl short:text-3xl`}
        >
          {item.kind === "goal" && AWAKE[item.goal.drawn]}
          {item.kind === "find" && `${findWords(item.id).name}!`}
          {item.kind === "held" && `Held ${item.held}!`}
        </span>
      </Plate>
    </div>
  );
}
