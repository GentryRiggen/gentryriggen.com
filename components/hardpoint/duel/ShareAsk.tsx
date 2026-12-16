import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface ShareAskProps {
  onAnswer: (isSharing: boolean) => void;
}

const ANSWER = `${GHOST_BUTTON} ${DISPLAY} min-h-14 text-2xl`;

/**
 * The one question about sharing (0.48.0), the first time Duels is opened.
 * Both answers look the same on purpose, and either goes on to the duels.
 */
export default function ShareAsk({ onAnswer }: ShareAskProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-share-title"
      data-testid="hp-share-ask"
      className={`${BACKDROP} overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} hp-rise my-auto flex h-fit w-full max-w-md flex-col gap-4 text-base leading-snug hp-big:text-lg [@media(max-height:480px)]:max-w-3xl [@media(max-height:480px)]:gap-3 [@media(max-height:480px)]:p-4`}
      >
        <h2 id="hp-share-title" className={`${HEADING} text-4xl`}>
          Share your deck?
        </h2>
        <p>
          In a duel you fight a deck another player built, and the computer
          flies it. Share yours and other players can fight it too.
        </p>
        {/* Beside each other on a phone on its side, so both answers show. */}
        <div className="flex flex-col gap-4 [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:gap-8">
          <div className="flex-1">
            <p className="font-semibold">What they see</p>
            <p className={MUTED}>
              Your deck&apos;s cards, your faction, your rank, how your Walker
              looks, and a callsign we pick from a list.
            </p>
          </div>
          <div className="flex-1">
            <p className="font-semibold">What they never see</p>
            <p className={MUTED}>
              Your name, where you are, the names you gave your Walker and your
              decks, or anything else you type.
            </p>
          </div>
        </div>
        <p className={MUTED}>
          You can duel either way. Turn it off on the Duels screen any time and
          your deck is deleted. Not sure? Ask a grown-up.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="hp-share-no"
            onClick={() => onAnswer(false)}
            className={ANSWER}
          >
            Not now
          </button>
          <button
            type="button"
            data-testid="hp-share-yes"
            onClick={() => onAnswer(true)}
            className={ANSWER}
          >
            Share my deck
          </button>
        </div>
      </div>
    </div>
  );
}
