import type { Tally } from "@/lib/hardpoint/duel/client";

const times = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** "3 wins, 1 loss", for your shared deck. */
export const tallyLine = ({ held, lost }: Tally): string =>
  `${times(held, "win", "wins")}, ${times(lost, "loss", "losses")}`;
