import { trickUrl } from "@/lib/bug-safari/art";
import {
  isTrickOpen,
  kindsMet,
  type Progress,
} from "@/lib/bug-safari/progress";
import { READY_TRICKS, TRICKS, type TrickId } from "@/lib/bug-safari/tricks";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { BugPicture, Push } from "./kit";

interface TricksProps {
  progress: Progress;
  onPick: (id: TrickId) => void;
  onLocked: (text: string) => void;
  onBack: () => void;
}

const TILTS = ["-rotate-1", "rotate-1", "rotate-0", "-rotate-[0.5deg]"];

/** The bug catcher's bag of tricks: a card for every one. */
export default function Tricks({
  progress,
  onPick,
  onLocked,
  onBack,
}: TricksProps) {
  const kinds = kindsMet(progress);
  return (
    <div
      className={`bs-canvas absolute inset-0 flex flex-col gap-5 overflow-y-auto text-[#26331f] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-4">
        <Push
          label="Back to the map"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <h2 className="bs-display text-3xl leading-none text-[#f8efd6] sm:text-5xl">
          Bug Tricks
        </h2>
      </header>
      <div className="grid auto-rows-[minmax(12rem,1fr)] grid-cols-2 gap-x-4 gap-y-6 px-1 pb-3 sm:auto-rows-[minmax(14rem,1fr)] landscape:grid-cols-3 lg:landscape:grid-cols-5">
        {READY_TRICKS.map((id, i) => {
          const { name, bugs, opensAt } = TRICKS[id];
          const isOpen = isTrickOpen(progress, id);
          const left = opensAt - kinds;
          const isNew = isOpen && !progress.tricked[id];
          return (
            <button
              key={id}
              type="button"
              data-testid={`trick-${id}`}
              onClick={() =>
                isOpen
                  ? onPick(id)
                  : onLocked(
                      `Find ${left === 1 ? "1 more bug" : `${left} more bugs`} to learn ${name}!`
                    )
              }
              className={`bs-sheet relative flex cursor-pointer flex-col border-[3px] border-[#26331f] p-2 text-left shadow-[0_6px_0_#14200f] transition-transform hover:scale-[1.02] active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none ${TILTS[i % TILTS.length]} rounded-[12px_20px_10px_18px]`}
            >
              <span className="relative min-h-0 w-full flex-1 overflow-hidden rounded-[8px_14px_6px_12px] bg-[#8da36a]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={trickUrl(id)}
                  alt=""
                  draggable={false}
                  className={`absolute inset-0 h-full w-full object-cover ${isOpen ? "" : "brightness-[0.35] sepia"}`}
                />
                {!isOpen && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center text-2xl leading-none text-[#f8efd6]">
                    <Icon id="lock" className="size-9" />
                    Find {left} more
                  </span>
                )}
              </span>
              <span className="bs-display pt-2 text-[1.35rem] leading-none sm:text-[1.7rem]">
                {name}
              </span>
              <span className="flex h-9 items-center gap-0.5 sm:h-11">
                {bugs.slice(0, 7).map((bug) => (
                  <BugPicture
                    key={bug}
                    id={bug}
                    isShadow={!progress.met[bug]}
                    className="h-full max-h-9 min-w-0 max-w-9 flex-1"
                  />
                ))}
              </span>
              {isNew && (
                // safe-area-ok: pinned to its card, not to the screen.
                <span className="bs-display bs-wiggle absolute -top-3 -right-2 rounded-full border-[3px] border-[#26331f] bg-[#cf4257] px-3 py-1 text-lg text-[#fff8e4]">
                  NEW!
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
