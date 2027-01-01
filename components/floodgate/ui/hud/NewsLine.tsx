import type {
  FindId,
  FloodKind,
  Goal,
  Rank,
  Wish,
} from "@/lib/floodgate/types";
import { findWords } from "../findWords";
import { LEGIBLE, PersonIcon, TYPE } from "./kit";
import { goalNews } from "./names";

/** What it did for the town. */
export interface Grew {
  readonly brings: string;
  readonly more: number;
}
export type Item =
  | { readonly kind: "goal"; readonly goal: Goal; readonly grew?: Grew }
  | { readonly kind: "find"; readonly id: FindId; readonly grew?: Grew }
  | { readonly kind: "granted"; readonly wish: Wish; readonly grew?: Grew }
  /** The town asks for something new. */
  | { readonly kind: "wish"; readonly wish: Wish }
  /** A milestone: it has a place of its own on the screen (`RankTitle`). */
  | { readonly kind: "rank"; readonly rank: Rank; readonly brings: string }
  /** Large over the valley too. */
  | { readonly kind: "year"; readonly year: number; readonly flood: FloodKind };
/** What has a line, and not the middle of the screen. */
export type LineItem = Exclude<Item, { kind: "rank" | "year" }>;

const textOf = (item: LineItem): string => {
  switch (item.kind) {
    case "goal":
      return goalNews(item.goal);
    case "find":
      return findWords(item.id).name;
    case "granted":
      return item.wish.thanks;
    case "wish":
      return item.wish.ask;
  }
};

/** What has just happened, and what the town has of it, under the name. */
export default function NewsLine({ item }: { item: LineItem }) {
  const grew = item.kind === "wish" ? undefined : item.grew;
  // Thanks are said once: the folk who come are news enough beside them.
  const brings = item.kind === "granted" ? "" : grew?.brings;
  return (
    <div
      role="status"
      data-testid="news"
      className={`mt-1 flex flex-col items-center gap-0.5 px-4 fg-phone:mt-0 text-center text-[#f4eee0] fg-phone:px-1 fg-phone:gap-0 ${grew || item.kind === "wish" ? "fg-news-long" : "fg-news"} ${LEGIBLE}`}
    >
      <p className={`flex items-center gap-2 text-balance ${TYPE.line}`}>
        {item.kind === "wish" && <PersonIcon className="size-4 shrink-0" />}
        {textOf(item)}
      </p>
      {grew && (
        <p
          className={`flex flex-wrap items-center justify-center gap-x-2 ${TYPE.small} opacity-90`}
        >
          {brings && <span>{brings}</span>}
          <span
            className="flex items-center gap-1 whitespace-nowrap text-[#d3f0fa]"
            data-testid="news-folk"
          >
            <span aria-hidden="true">+{grew.more}</span>
            <PersonIcon className="size-3.5" />
            <span className="sr-only">{grew.more} move in</span>
          </span>
        </p>
      )}
    </div>
  );
}
