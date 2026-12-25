/**
 * What ending the battle in progress costs, in words (0.95.0). Asked on the
 * way out of a battle, and by the title's button for one left behind, which
 * may already be over: the game was closed after the last blow and before
 * its result was counted. It then counts as it ended (`handleForfeit`).
 */

import type { Match } from "./match";

export interface GiveUpCopy {
  /** The title's button. */
  button: string;
  title: string;
  body: string;
  confirm: string;
  cancel: string;
  /** Something is being thrown away: the confirm wears the warning colour. */
  isLoss: boolean;
}

/** `isDuel`: a Practice match against a shared or house deck. */
export function giveUpCopy(
  { mode, battle: { winner } }: Match,
  isDuel: boolean
): GiveUpCopy {
  if (winner !== null) {
    const isWin = winner === "player";
    const result = isWin ? "win" : "loss";
    const counts =
      mode === "ranked"
        ? `It counts as a ranked ${result}, for you and your deck.`
        : mode === "drill"
          ? isWin
            ? "It counts, and training moves on."
            : "Training never counts against you. You can fight it again any time."
          : mode === "draft"
            ? `It counts as a ${result} in this Scrapyard run.`
            : isDuel
              ? `It counts as a ${result} in Duels.`
              : `It counts as a ${result}, for you and for your deck.`;
    return {
      button: isWin ? "Collect the win" : "Finish battle",
      title: isWin ? "You already won this one" : "This battle is over",
      body: `${isWin ? "Their Walker is down." : "Your Walker is down."} ${counts}`,
      confirm: isWin ? "Collect the win" : "Finish it",
      cancel: "Not yet",
      isLoss: false,
    };
  }
  return {
    button: "Forfeit battle",
    title: "Give up this battle?",
    body:
      mode === "ranked"
        ? "It counts as a ranked loss, for you and your deck, and pays no Scrap."
        : mode === "drill"
          ? "Training never counts against you. You can fight it again any time."
          : mode === "draft"
            ? "It counts as a loss in this Scrapyard run."
            : "It counts as a loss, for you and for your deck.",
    confirm: "Give up",
    cancel: "Keep fighting",
    isLoss: true,
  };
}
