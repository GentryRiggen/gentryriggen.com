import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { Caption, Push } from "./kit";

interface RescueHudProps {
  saved: number;
  total: number;
  /** Everybody is out, and it has been said. */
  isDone: boolean;
  caption: string;
  onRepeat: () => void;
  onAgain: () => void;
  onBack: () => void;
}

/** Over the pond: a heart for each one saved. Nothing counts down. */
export default function RescueHud({
  saved,
  total,
  isDone,
  caption,
  onRepeat,
  onAgain,
  onBack,
}: RescueHudProps) {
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
      <div className="flex min-h-20 flex-wrap items-center justify-center gap-4 pb-2">
        {isDone ? (
          <>
            <Push
              label="Save more"
              icon="heart"
              onClick={onAgain}
              testId="rescue-again"
            />
            <Push
              label="Back to the map"
              icon="next"
              tone="sun"
              onClick={onBack}
            />
          </>
        ) : (
          <span
            role="img"
            aria-label={`${saved} of ${total} bugs saved`}
            data-testid="rescue-saved"
            className="flex gap-2 rounded-full bg-[#fbf3dc] px-5 py-3 border-[3px] border-[#26331f]"
          >
            {Array.from({ length: total }, (_, i) => (
              <Icon
                key={i}
                id="heart"
                className={`size-9 ${i < saved ? "text-[#cf4257]" : "text-[#d8c897]"}`}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
