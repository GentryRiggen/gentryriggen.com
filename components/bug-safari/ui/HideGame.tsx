/** Hide one for somebody else: pick a bug, pick its spot, hand it over. */
import { ALL_BUGS, type BugId } from "@/lib/bug-safari/bugs";
import { isSneaky } from "@/lib/bug-safari/hiding";
import { isOpen, type Progress } from "@/lib/bug-safari/progress";
import {
  SAFE_BOTTOM,
  SAFE_INSETS,
  SAFE_SIDES,
  SAFE_TOP,
} from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { BugPicture, Caption, Push } from "./kit";

/** The sneaky ones this explorer has found, wherever they may go. */
export function hiders(progress: Progress): BugId[] {
  return ALL_BUGS.filter(
    (bug) =>
      isSneaky(bug.id) && progress.met[bug.id] && isOpen(progress, bug.place)
  ).map((bug) => bug.id);
}

interface HiderPickProps {
  progress: Progress;
  onPick: (id: BugId) => void;
  onBack: () => void;
}

export function HiderPick({ progress, onPick, onBack }: HiderPickProps) {
  const known = hiders(progress);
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
          Which one will you hide?
        </h2>
      </header>
      <ul className="grid grid-cols-2 gap-3 pb-3 sm:grid-cols-3 landscape:grid-cols-5">
        {ALL_BUGS.filter(({ id }) => known.includes(id)).map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              data-testid={`hide-${id}`}
              onClick={() => onPick(id)}
              className="flex h-full w-full cursor-pointer flex-col items-center gap-1 bg-[#fffdf3] p-3 shadow-[2px_4px_8px_rgba(0,0,0,0.35)] transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
            >
              <BugPicture id={id} className="aspect-square w-full max-w-36" />
              <span className="flex min-h-10 items-center text-center text-xl leading-none sm:text-2xl">
                {name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface HideHudProps {
  /** Picking its spot, or looking for it. */
  isPicking: boolean;
  caption: string;
  onRepeat: () => void;
  onHide: () => void;
  onHint: () => void;
  onBack: () => void;
}

export function HideHud({
  isPicking,
  caption,
  onRepeat,
  onHide,
  onHint,
  onBack,
}: HideHudProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <Push
          label="Back to the map"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <div className="flex w-full justify-center md:w-auto md:flex-1 md:pr-16">
          <Caption key={caption} text={caption} onRepeat={onRepeat} />
        </div>
      </div>
      <div className="flex justify-center pb-2">
        {isPicking ? (
          <Push
            label="Hide it here!"
            icon="leaf"
            tone="sun"
            size="lg"
            onClick={onHide}
            testId="hide-here"
          />
        ) : (
          <Push label="Hint" icon="look" onClick={onHint} testId="hide-hint" />
        )}
      </div>
    </div>
  );
}

/** Between the two of them: nothing here says who is hiding, or where. */
export function HandOver({ onReady }: { onReady: () => void }) {
  return (
    <div
      className={`bs-canvas absolute inset-0 flex overflow-y-auto text-[#f8efd6] ${SAFE_INSETS}`}
    >
      <div className="m-auto flex max-w-xl flex-col items-center gap-7 text-center short:gap-4">
        <span className="flex size-36 items-center justify-center rounded-full bg-[#4c7d3a] short:hidden">
          <Icon id="leaf" className="size-24" />
        </span>
        <h2 className="bs-display text-4xl leading-tight sm:text-5xl">
          All hidden! Now give it to somebody else.
        </h2>
        <p className="text-2xl sm:text-3xl">No peeking, and no telling!</p>
        <Push
          label="I'm ready to look!"
          icon="look"
          tone="sun"
          size="lg"
          onClick={onReady}
          testId="hide-ready"
        />
      </div>
    </div>
  );
}
