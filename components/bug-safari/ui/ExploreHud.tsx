import type { Ref } from "react";
import { bugsIn, type BugId, type PlaceId } from "@/lib/bug-safari/bugs";
import type { Progress } from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { BugPicture, Caption, Push } from "./kit";

interface ExploreHudProps {
  /** Null in the garden, which has nothing to look for. */
  place: PlaceId | null;
  progress: Progress;
  caption: string;
  onRepeat: () => void;
  onBack: () => void;
  onBook: () => void;
  onSettings: () => void;
  onAsk: (id: BugId) => void;
}

/** Over the world: the way back, what was said, and who to look for. */
export default function ExploreHud({
  place,
  progress,
  caption,
  onRepeat,
  onBack,
  onBook,
  onSettings,
  onAsk,
}: ExploreHudProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Push
          label="Back to the map"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <div className="order-3 flex w-full justify-center md:order-none md:w-auto md:flex-1">
          <Caption key={caption} text={caption} onRepeat={onRepeat} />
        </div>
        <div className="flex gap-3">
          <Push label="Bug Book" icon="book" isIconOnly onClick={onBook} />
          <Push
            label="Sound and settings"
            icon="gear"
            isIconOnly
            onClick={onSettings}
          />
        </div>
      </div>
      {place && (
        <ul className="mx-auto flex gap-1.5 rounded-[2rem] bg-[#fffaec]/90 p-2 shadow-[0_6px_24px_rgba(30,40,10,0.3)] sm:gap-3 sm:p-3">
          {bugsIn(place).map((bug) => {
            const isMet = Boolean(progress.met[bug.id]);
            return (
              <li key={bug.id}>
                <button
                  type="button"
                  onClick={() => onAsk(bug.id)}
                  aria-label={
                    isMet ? bug.name : "A bug you haven't met. Hear a clue"
                  }
                  data-testid={`ask-${bug.id}`}
                  data-met={isMet}
                  className={`pointer-events-auto flex size-16 cursor-pointer items-center justify-center rounded-3xl p-1.5 active:scale-95 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:size-20 ${isMet ? "bg-[#d3ecb4]" : "bg-[#eadfbd]"}`}
                >
                  <BugPicture
                    id={bug.id}
                    isShadow={!isMet}
                    className="h-full w-full"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export interface RingRefs {
  ring: Ref<HTMLDivElement>;
  arc: Ref<SVGCircleElement>;
}

export const RING_LENGTH = 2 * Math.PI * 52;

/** The circle that fills while a finger holds a bug; moved by the engine. */
export function HoldRing({ ring, arc }: RingRefs) {
  return (
    <div
      ref={ring}
      aria-hidden="true"
      className="pointer-events-none invisible absolute top-0 left-0 size-36"
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="#fffaec"
          strokeOpacity="0.55"
          strokeWidth="11"
        />
        <circle
          ref={arc}
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="#ffc83a"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH}
        />
      </svg>
    </div>
  );
}
