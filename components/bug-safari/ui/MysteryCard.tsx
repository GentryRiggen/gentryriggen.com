import { placeUrl } from "@/lib/bug-safari/art";
import { PLACE_IDS, PLACES, type PlaceId } from "@/lib/bug-safari/bugs";
import type { Mystery } from "@/lib/bug-safari/mystery";
import { isOpen, type Progress } from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { PAPER, Push } from "./kit";

interface MysteryCardProps {
  progress: Progress;
  mystery: Mystery;
  /** How many clues have been asked for. */
  shown: number;
  onSay: (text: string) => void;
  onClue: () => void;
  onPlace: (id: PlaceId) => void;
  onOther: () => void;
  onBack: () => void;
}

/** Who is it? The clues so far, and everywhere there is to go and look. */
export default function MysteryCard({
  progress,
  mystery,
  shown,
  onSay,
  onClue,
  onPlace,
  onOther,
  onBack,
}: MysteryCardProps) {
  return (
    <div
      className={`bs-canvas absolute inset-0 flex flex-col gap-4 overflow-y-auto text-[#26331f] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-4">
        <Push
          label="Back to the map"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <h2 className="bs-display min-w-0 flex-1 text-2xl leading-tight text-[#f8efd6] sm:text-4xl">
          Who am I?
        </h2>
        <Push label="A different one" tone="sand" onClick={onOther} />
      </header>
      <ol
        className={`flex flex-col gap-1 rounded-[16px_28px_14px_30px] border-[3px] border-[#26331f] p-3 sm:px-5 ${PAPER}`}
      >
        {mystery.clues.slice(0, shown).map((clue) => (
          <li key={clue}>
            <button
              type="button"
              data-testid="clue"
              onClick={() => onSay(clue)}
              className="bs-pop flex min-h-12 w-full cursor-pointer items-center gap-3 text-left text-[1.4rem] leading-tight focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:text-[1.8rem]"
            >
              <Icon id="speaker" className="size-8 text-[#e8642c]" />
              <span aria-live="polite">{clue}</span>
            </button>
          </li>
        ))}
        {shown < mystery.clues.length && (
          <li className="pt-1">
            <Push
              label="Another clue"
              icon="look"
              tone="sun"
              onClick={onClue}
              testId="more-clue"
            />
          </li>
        )}
      </ol>
      <h3 className="bs-display text-2xl text-[#f8efd6] sm:text-3xl">
        Where shall we look?
      </h3>
      <ul className="grid grid-cols-2 gap-3 pb-3 landscape:grid-cols-4">
        {PLACE_IDS.filter((id) => isOpen(progress, id)).map((id) => (
          <li key={id}>
            <button
              type="button"
              data-testid={`look-${id}`}
              onClick={() => onPlace(id)}
              className="flex w-full cursor-pointer flex-col bg-[#fffdf3] p-2 text-left shadow-[0_5px_12px_rgba(20,12,0,0.45)] transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:outline-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={placeUrl(id)}
                alt=""
                draggable={false}
                className="h-20 w-full object-cover sm:h-28 landscape:h-16"
              />
              <span className="bs-display pt-1 text-lg leading-tight sm:text-xl">
                {PLACES[id].name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
