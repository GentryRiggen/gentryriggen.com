import { BABIES, type BabyId, type RaiseStep } from "@/lib/bug-safari/babies";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { IconId } from "./icons";
import { Caption, Push } from "./kit";

const BUTTONS: Partial<Record<RaiseStep, { label: string; icon: IconId }>> = {
  egg: { label: "Hatch", icon: "heart" },
  eat: { label: "Feed a leaf", icon: "leaf" },
  wait: { label: "Good night", icon: "star" },
  open: { label: "", icon: "free" },
};

interface RaiseHudProps {
  baby: BabyId;
  step: RaiseStep;
  /** Ready to go. */
  isDry: boolean;
  caption: string;
  onRepeat: () => void;
  onAct: () => void;
  onAgain: () => void;
  onBack: () => void;
}

export default function RaiseHud({
  baby,
  step,
  isDry,
  caption,
  onRepeat,
  onAct,
  onAgain,
  onBack,
}: RaiseHudProps) {
  const button = step === "open" && !isDry ? undefined : BUTTONS[step];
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
      <div className="flex min-h-20 flex-wrap justify-center gap-4 pb-2">
        {button && (
          <Push
            label={step === "open" ? BABIES[baby].goodbye : button.label}
            icon={button.icon}
            tone="sun"
            size="lg"
            onClick={onAct}
            testId="raise-act"
          />
        )}
        {step === "done" && (
          <>
            <Push label="Raise another" icon="leaf" onClick={onAgain} />
            <Push
              label="Back to the map"
              icon="next"
              tone="sun"
              onClick={onBack}
            />
          </>
        )}
      </div>
    </div>
  );
}
