import type { BugId } from "@/lib/bug-safari/bugs";
import type { Progress } from "@/lib/bug-safari/progress";
import { TRICKS, type TrickId } from "@/lib/bug-safari/tricks";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { BugPicture, Caption, Push } from "./kit";

interface TrickHudProps {
  trick: TrickId;
  progress: Progress;
  caption: string;
  onRepeat: () => void;
  /** "Do people really do this?" */
  onReal: () => void;
  onAsk: (id: BugId) => void;
  onBack: () => void;
}

/** Over a trick: the way back, what was said, and who may turn up. */
export default function TrickHud({
  trick,
  progress,
  caption,
  onRepeat,
  onReal,
  onAsk,
  onBack,
}: TrickHudProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 short:flex-nowrap">
        <Push
          label="Back to the tricks"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <div className="order-3 flex w-full justify-center md:order-none md:w-auto md:flex-1 short:order-none short:w-auto short:flex-1">
          <Caption key={caption} text={caption} onRepeat={onRepeat} />
        </div>
        <Push label="For real?" onClick={onReal} testId="for-real" />
      </div>
      <ul className="bs-sheet mr-auto flex max-w-full flex-wrap gap-1 rounded-[12px_18px_10px_20px] border-[3px] border-[#26331f] p-1 shadow-[3px_5px_0_rgba(38,51,31,0.55)]">
        {TRICKS[trick].bugs.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onAsk(id)}
              aria-label={
                progress.met[id]
                  ? "A bug you have met"
                  : "A bug you haven't met. Hear a clue"
              }
              className="pointer-events-auto flex size-11 cursor-pointer items-center justify-center rounded-lg p-0.5 active:scale-95 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:size-14"
            >
              <BugPicture
                id={id}
                isShadow={!progress.met[id]}
                className="h-full w-full"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
