import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { DISPLAY, Push, Stripes } from "./kit";

interface TitleProps {
  sea: string;
  heaves: number;
  isReady: boolean;
  onPull: () => void;
}

const SHOUTS = ["Pull the plug!", "Heave!", "HEAVE!"] as const;

/** The full sea, the buggy on its chain, and one thing to do. */
export default function Title({ sea, heaves, isReady, onPull }: TitleProps) {
  const isPulled = heaves >= 3;
  return (
    <div
      data-testid="title"
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className={isPulled ? "to-away" : ""}>
        <h1
          className={`${DISPLAY} mt-1 -rotate-3 text-[4.4rem] leading-[0.82] text-[#fff3dc] drop-shadow-[0_6px_0_#12343b] [-webkit-text-stroke:12px_#12343b] [paint-order:stroke_fill] sm:text-[8rem] short:text-[4.5rem]`}
        >
          <span className="block">Tide&apos;s</span>
          <span className="ml-10 block text-[#ff8a3d] sm:ml-20">Out!</span>
        </h1>
        <Stripes className="mt-3 ml-2 w-48 -rotate-3 sm:w-80" />
      </div>
      {!isPulled && (
        <div className="flex flex-col items-center gap-3 pb-3 sm:pb-8 short:items-end short:gap-2 short:pb-2">
          <p
            className={`${DISPLAY} rounded-full bg-[#12343b] px-5 py-1 text-xl text-[#fff3dc] sm:text-2xl`}
          >
            {sea}
          </p>
          <Push
            tone="sun"
            size="lg"
            testId="pull"
            onClick={onPull}
            isOff={!isReady}
            className="min-w-[17rem] !text-4xl sm:!min-h-24 sm:min-w-[24rem] sm:!text-5xl short:!min-h-16 short:min-w-0 short:!text-3xl"
          >
            {SHOUTS[Math.min(2, heaves)]}
          </Push>
        </div>
      )}
    </div>
  );
}
