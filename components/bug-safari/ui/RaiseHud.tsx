import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { RaiseStep } from "../engine/raise";
import type { IconId } from "./icons";
import { Caption, Push } from "./kit";

/** What is said when each step begins. */
export const RAISE_WORDS: Record<RaiseStep, string> = {
  egg: "Look! A butterfly egg, as small as a pinhead. Tap it to help it hatch.",
  eat: "Hello, little caterpillar! It's very hungry. Feed it five leaves.",
  hang: "It's full! Now it hangs upside down, in the shape of a letter J.",
  wait: "It's a chrysalis! It looks still, but inside it's turning into something new. Say good night!",
  open: "Look, it's coming out! Its wings are wet and crumpled. Let's wait while they dry.",
  fly: "Goodbye, butterfly! Have a good trip!",
  done: "You raised a monarch butterfly! A real one takes about a month. It's now flying to look for flowers.",
};

export const EATING = [
  "Munch munch! First it ate its own eggshell. Now it wants leaves.",
  "It only eats one plant: milkweed!",
  "It's growing so fast that its skin gets too tight. So it takes it off!",
  "Its stripes tell birds: don't eat me, I taste yucky!",
  "One more bite. It's two thousand times heavier than when it hatched!",
];
export const WAITING = [
  "Night one. Shhh.",
  "Night two. Its caterpillar body has turned to soup inside. Really!",
  "Night three. It's growing wings.",
  "Night four. Can you see orange through the shell?",
  "Night five. Something's moving!",
];

const BUTTONS: Partial<Record<RaiseStep, { label: string; icon: IconId }>> = {
  egg: { label: "Hatch", icon: "heart" },
  eat: { label: "Feed a leaf", icon: "leaf" },
  wait: { label: "Good night", icon: "star" },
  open: { label: "Let it fly", icon: "free" },
};

interface RaiseHudProps {
  step: RaiseStep;
  isDry: boolean;
  caption: string;
  onRepeat: () => void;
  onAct: () => void;
  onAgain: () => void;
  onBack: () => void;
}

export default function RaiseHud({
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
            label={button.label}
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
