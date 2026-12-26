import { ALL_BUGS, BUGS, type BugId } from "@/lib/bug-safari/bugs";
import { RIBBONS } from "@/lib/bug-safari/race";
import type { Progress } from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { BugPicture, Caption, PAPER, Push } from "./kit";

interface RacePickProps {
  progress: Progress;
  onPick: (id: BugId) => void;
  onBack: () => void;
}

/** Who will you cheer for? */
export function RacePick({ progress, onPick, onBack }: RacePickProps) {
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
        <h2 className="bs-display text-2xl leading-tight text-[#f8efd6] sm:text-4xl">
          Who will you cheer for?
        </h2>
      </header>
      <ul className="grid grid-cols-3 gap-3 pb-3 sm:grid-cols-5 lg:landscape:grid-cols-7">
        {ALL_BUGS.filter(({ id }) => progress.met[id]).map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              data-testid={`racer-${id}`}
              onClick={() => onPick(id)}
              className="flex h-full w-full cursor-pointer flex-col items-center gap-1 bg-[#fffdf3] p-2 shadow-[2px_4px_8px_rgba(0,0,0,0.35)] transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
            >
              <BugPicture id={id} className="aspect-square w-full max-w-28" />
              <span className="flex min-h-10 items-center text-center text-lg leading-none sm:text-xl">
                {name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface RaceHudProps {
  mine: BugId;
  /** Everybody in the order they came in, once they all have. */
  order: readonly BugId[] | null;
  caption: string;
  onRepeat: () => void;
  onCheer: () => void;
  onAgain: () => void;
  onBack: () => void;
}

export default function RaceHud({
  mine,
  order,
  caption,
  onRepeat,
  onCheer,
  onAgain,
  onBack,
}: RaceHudProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <Push
          label="Back"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        {!order && (
          <div className="flex w-full justify-center md:w-auto md:flex-1 md:pr-16">
            <Caption key={caption} text={caption} onRepeat={onRepeat} />
          </div>
        )}
      </div>
      {order ? (
        <section
          aria-label="The ribbons"
          data-testid="ribbons"
          className={`bs-pop pointer-events-auto mx-auto flex max-h-full min-h-0 w-full max-w-3xl flex-col gap-4 overflow-y-auto rounded-[14px_24px_12px_26px] border-[3px] border-[#26331f] p-4 sm:p-6 short:gap-2 short:p-3 ${PAPER}`}
        >
          <h2 className="bs-display text-center text-3xl leading-none sm:text-5xl short:text-2xl">
            {order[0] === mine
              ? `Hooray for ${BUGS[mine].name}!`
              : "A ribbon for everybody!"}
          </h2>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {order.map((id, i) => (
              <li
                key={id}
                className={`flex flex-col items-center gap-1 rounded-xl p-2 text-center ${id === mine ? "bg-[#ffe7a8]" : "bg-[#fffdf3]"}`}
              >
                <BugPicture
                  id={id}
                  className="aspect-square w-full max-w-28 short:max-w-14"
                />
                <span className="text-xl leading-none short:text-base">
                  {BUGS[id].name}
                </span>
                <span className="bs-display rounded-full bg-[#cf4257] px-3 py-1 text-base leading-tight text-[#fff8e4] short:text-sm">
                  {RIBBONS[i]}
                </span>
              </li>
            ))}
          </ol>
          <Push
            label="Race again!"
            icon="play"
            tone="sun"
            onClick={onAgain}
            testId="race-again"
            className="self-center"
          />
        </section>
      ) : (
        <Push
          label={`Go, ${BUGS[mine].name}!`}
          icon="heart"
          tone="sun"
          size="lg"
          onClick={onCheer}
          testId="cheer-on"
          className="mx-auto max-w-full"
        />
      )}
    </div>
  );
}
