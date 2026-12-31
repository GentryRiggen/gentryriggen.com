import type { FindId, Goal } from "@/lib/floodgate/types";
import { findWords } from "../findWords";
import { LEGIBLE, TYPE } from "./kit";
import { goalNews } from "./names";

export type Item =
  | { readonly kind: "goal"; readonly goal: Goal }
  | { readonly kind: "find"; readonly id: FindId };

const textOf = (item: Item): string =>
  item.kind === "goal" ? goalNews(item.goal) : findWords(item.id).name;

/** What has just happened, under the name; the valley itself is the news. */
export default function NewsLine({ item }: { item: Item }) {
  return (
    <p
      role="status"
      data-testid="news"
      className={`fg-news px-4 text-center text-[#f4eee0] ${TYPE.line} ${LEGIBLE}`}
    >
      {textOf(item)}
    </p>
  );
}
