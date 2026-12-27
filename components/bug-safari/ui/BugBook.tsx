import { useRef } from "react";
import {
  ALL_BUGS,
  bugsIn,
  PLACE_IDS,
  PLACES,
  trickBugs,
  type BugId,
} from "@/lib/bug-safari/bugs";
import { rareUrl } from "@/lib/bug-safari/art";
import { seekerMarks, SEEKER_NAMES } from "@/lib/bug-safari/hiding";
import { waitingRares } from "@/lib/bug-safari/rareTrail";
import { RARE_IDS, RARES, type RareId } from "@/lib/bug-safari/rare";
import {
  isOpen,
  kindsMet,
  starsOf,
  type Progress,
} from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { BugPicture, Caption, Push, Stars } from "./kit";

const TABS = [
  "bg-[#f2b632]",
  "bg-[#7fb8cc]",
  "bg-[#9cc06a]",
  "bg-[#d99a5e]",
  "bg-[#a9a3d6]",
  "bg-[#ef8a6a]",
  "bg-[#c9a06a]",
  "bg-[#e0b0c8]",
];

/** A page for every place, and one for whoever only a trick finds. */
const PAGES = [
  ...PLACE_IDS.map((id) => ({
    id: id as string,
    name: PLACES[id].name,
    bugs: bugsIn(id),
  })),
  { id: "tricks", name: "Found with Tricks", bugs: trickBugs() },
];

interface BugBookProps {
  progress: Progress;
  caption: string;
  onRepeat: () => void;
  onOpen: (id: BugId) => void;
  onRare: (id: RareId) => void;
  /** The rare colour just asked about, when it can be gone looking for. */
  trail: RareId | null;
  onTrail: (id: RareId) => void;
  onBack: () => void;
}

/** Everyone met so far, and the shadows of everyone still out there. */
export default function BugBook({
  progress,
  caption,
  onRepeat,
  onOpen,
  onRare,
  trail,
  onTrail,
  onBack,
}: BugBookProps) {
  const waiting = waitingRares(progress);
  const shelf = useRef<HTMLDivElement>(null);
  return (
    <div className="bs-canvas absolute inset-0 flex flex-col text-[#26331f] dark:text-[#26331f]">
      <header
        className={`flex items-center gap-4 pb-3 text-[#f8efd6] ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <Push
          label="Back"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <h1 className="bs-display min-w-0 flex-1 truncate text-3xl sm:text-5xl">
          {progress.name ? `${progress.name}'s Bug Book` : "My Bug Book"}
        </h1>
        <span className="bs-display shrink-0 text-2xl sm:text-3xl">
          {kindsMet(progress)} of {ALL_BUGS.length}
        </span>
      </header>
      {/* The tabs down the edge of a real field book, laid along the top. */}
      <nav
        aria-label="Places"
        className={`flex shrink-0 touch-pan-x gap-1.5 overflow-x-auto pt-1 ${SAFE_SIDES}`}
      >
        {[...PAGES, { id: "rare", name: "Rare Colours" }].map(
          ({ id, name }, i) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                shelf.current
                  ?.querySelector(`#book-${id}`)
                  ?.scrollIntoView({ block: "start" })
              }
              className={`bs-display min-h-12 shrink-0 cursor-pointer rounded-t-xl border-[3px] border-b-0 border-[#26331f] px-4 text-xl whitespace-nowrap focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none ${TABS[i % TABS.length]}`}
            >
              {name}
            </button>
          )
        )}
      </nav>
      <div
        ref={shelf}
        className={`bs-graph min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain border-t-[3px] border-[#26331f] ${SAFE_SIDES} ${SAFE_BOTTOM}`}
      >
        {PAGES.map(({ id, name, bugs }) => (
          <section
            key={id}
            id={`book-${id}`}
            aria-label={name}
            className="scroll-mt-1 pt-4"
          >
            <h2 className="bs-display mb-3 text-3xl text-[#c24a18]">{name}</h2>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-5">
              {bugs.map((bug) => {
                const stars = starsOf(progress, bug.id);
                const marks = seekerMarks(progress, bug.id);
                return (
                  <li key={bug.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(bug.id)}
                      data-testid={`page-${bug.id}`}
                      aria-label={stars ? bug.name : "Not met yet. Hear a clue"}
                      className={`relative flex h-full w-full cursor-pointer flex-col items-center gap-1 p-2 pt-3 transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:outline-none sm:p-3 sm:pt-4 ${stars ? "bg-[#fffdf3] shadow-[2px_4px_8px_rgba(60,40,10,0.35)]" : "border-[3px] border-dashed border-[#a99765]"}`}
                    >
                      {stars > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1.5 left-1/2 size-4 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff9aa8,#cf4257_55%,#8d2336)] shadow-[1px_3px_3px_rgba(40,20,5,0.4)]"
                        />
                      )}
                      <BugPicture
                        id={bug.id}
                        isShadow={!stars}
                        className="aspect-square w-full max-w-36"
                      />
                      <span className="flex min-h-10 items-center text-center text-lg leading-none sm:text-2xl">
                        {stars
                          ? bug.name
                          : isOpen(progress, bug.place)
                            ? "?"
                            : ""}
                      </span>
                      <Stars count={stars} className="size-5 sm:size-7" />
                      {marks > 0 && (
                        <span className="flex items-center gap-1 text-base leading-none text-[#3f6b30] sm:text-lg">
                          <Icon id="look" className="size-5" />
                          {SEEKER_NAMES[marks === 2 ? 4 : 3]}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <section
          id="book-rare"
          aria-label="Rare Colours"
          className="scroll-mt-1 pt-4"
        >
          <h2 className="bs-display mb-3 text-3xl text-[#c24a18]">
            Rare Colours
          </h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-5">
            {RARE_IDS.map((id) => {
              const isMet = Boolean(progress.rare[id]);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onRare(id)}
                    data-testid={`rare-${id}`}
                    aria-label={
                      isMet ? RARES[id].name : "A rare colour, not met yet"
                    }
                    className={`flex h-full w-full cursor-pointer flex-col items-center gap-1 p-2 pt-3 transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:outline-none sm:p-3 sm:pt-4 ${isMet ? "bg-[#fff3c4] shadow-[2px_4px_8px_rgba(60,40,10,0.35)] outline-[3px] -outline-offset-[6px] outline-[#e8962a]" : "border-[3px] border-dashed border-[#a99765]"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={rareUrl(id)}
                      alt=""
                      draggable={false}
                      className={`pointer-events-none aspect-square w-full max-w-36 object-contain ${isMet ? "" : "opacity-35 brightness-0"}`}
                    />
                    <span className="flex min-h-10 items-center text-center text-lg leading-none sm:text-2xl">
                      {isMet
                        ? RARES[id].name
                        : waiting.includes(id)
                          ? "Ready to find!"
                          : "?"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <div className="h-28" />
      </div>
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-3 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <Caption key={caption} text={caption} onRepeat={onRepeat} />
        {trail && (
          <Push
            label="Let's look!"
            icon="look"
            tone="sun"
            onClick={() => onTrail(trail)}
            testId="rare-trail"
          />
        )}
      </div>
    </div>
  );
}
