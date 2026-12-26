import {
  ALL_BUGS,
  bugsIn,
  PLACE_IDS,
  PLACES,
  type BugId,
} from "@/lib/bug-safari/bugs";
import {
  isOpen,
  kindsMet,
  starsOf,
  type Progress,
} from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { BugPicture, Caption, Push, Stars } from "./kit";

interface BugBookProps {
  progress: Progress;
  caption: string;
  onRepeat: () => void;
  onOpen: (id: BugId) => void;
  onBack: () => void;
}

/** Everyone met so far, and the shadows of everyone still out there. */
export default function BugBook({
  progress,
  caption,
  onRepeat,
  onOpen,
  onBack,
}: BugBookProps) {
  return (
    <div className="absolute inset-0 flex flex-col bg-[#f6edd3] text-[#2f3d1c] dark:bg-[#f6edd3]">
      <header
        className={`flex items-center gap-4 bg-[#5fae3a] pb-3 text-white ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <Push
          label="Back"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <h1 className="min-w-0 flex-1 truncate text-2xl font-bold sm:text-4xl">
          {progress.name ? `${progress.name}'s Bug Book` : "My Bug Book"}
        </h1>
        <span className="shrink-0 text-xl font-semibold sm:text-2xl">
          {kindsMet(progress)} of {ALL_BUGS.length}
        </span>
      </header>
      <div
        className={`min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain ${SAFE_SIDES} ${SAFE_BOTTOM}`}
      >
        {PLACE_IDS.map((id) => (
          <section key={id} aria-label={PLACES[id].name} className="pt-4">
            <h2 className="mb-2 text-xl font-semibold text-[#77734f] sm:text-2xl">
              {PLACES[id].name}
            </h2>
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-4">
              {bugsIn(id).map((bug) => {
                const stars = starsOf(progress, bug.id);
                return (
                  <li key={bug.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(bug.id)}
                      data-testid={`page-${bug.id}`}
                      aria-label={stars ? bug.name : "Not met yet. Hear a clue"}
                      className="flex h-full w-full cursor-pointer flex-col items-center gap-1 rounded-3xl bg-[#fffaec] p-2 shadow-[0_4px_0_#e0d3aa] active:translate-y-0.5 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:p-3"
                    >
                      <BugPicture
                        id={bug.id}
                        isShadow={!stars}
                        className="aspect-square w-full max-w-36"
                      />
                      <span className="flex min-h-10 items-center text-center text-sm leading-tight font-semibold sm:text-lg">
                        {stars ? bug.name : isOpen(progress, id) ? "?" : ""}
                      </span>
                      <Stars count={stars} className="size-5 sm:size-6" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <div className="h-28" />
      </div>
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <Caption key={caption} text={caption} onRepeat={onRepeat} />
      </div>
    </div>
  );
}
