import type { ReactNode } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { DISPLAY, Mark, Plate, Push } from "./kit";
import { PAINT } from "./toolIcons";

const { white: W, amber: A, water: B, earth: E, ink: K } = PAINT;

const House = ({ x }: { x: number }) => (
  <path
    d={`M${x} 70V56l10-9 10 9v14z`}
    fill={W}
    stroke={K}
    strokeWidth="2.500"
    strokeLinejoin="round"
  />
);
const Ground = () => <path d="M0 70h120v20H0z" fill={E} />;
const Dam = () => (
  <path
    d="M46 70c3-20 8-30 14-30s11 10 14 30z"
    fill="#8d5a2c"
    stroke={W}
    strokeWidth="3"
  />
);

const STEPS: readonly { words: string; art: ReactNode }[] = [
  {
    words: "Build a wall",
    art: (
      <>
        <Ground />
        <Dam />
        <House x={84} />
        <path d="M60 6v18M52 17l8 9 8-9" stroke={A} strokeWidth="5" />
      </>
    ),
  },
  {
    words: "Let it come!",
    art: (
      <>
        <path d="M0 40c8-7 14-7 22 0s14 6 22-1l8 10-6 21H0z" fill={B} />
        <path d="M4 27h24M20 18l10 9-10 9" stroke={W} strokeWidth="4.500" />
        <Ground />
        <Dam />
        <House x={84} />
      </>
    ),
  },
  {
    words: "Keep the town dry",
    art: (
      <>
        <path d="M0 48h50l-4 22H0z" fill={B} />
        <Ground />
        <Dam />
        <House x={82} />
        <path d="M78 26l9 9 18-20" stroke={A} strokeWidth="7" />
      </>
    ),
  },
];

/** Shown once: how Hold it! goes. */
export function HoldHow({ onStart }: { onStart: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hold it!"
      data-testid="hold-how"
      className={`fg-fade fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-[#061226]/85 text-[#f8f4e7] short:gap-3 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <ol className="flex w-full max-w-5xl flex-col justify-center gap-3 sm:flex-row sm:gap-5 short:!flex-row short:gap-3">
        {STEPS.map(({ words, art }, i) => (
          <li key={words} className="flex-1">
            <Plate className="flex items-center gap-4 p-4 sm:flex-col sm:gap-3 sm:p-5 short:!flex-col short:gap-2 short:p-3">
              <svg
                viewBox="0 0 120 90"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="w-32 shrink-0 rounded-lg bg-[#071a3d]/70 sm:w-full short:!w-full"
              >
                {art}
              </svg>
              <span
                className={`${DISPLAY} text-3xl leading-none sm:text-center sm:text-4xl short:text-center short:text-2xl`}
              >
                <span className="mr-2 text-[#ffd36b]">{i + 1}</span>
                {words}
              </span>
            </Plate>
          </li>
        ))}
      </ol>
      <Push
        tone="brass"
        size="xl"
        testId="hold-start"
        isFirst
        onClick={onStart}
      >
        Build
      </Push>
    </div>
  );
}

export interface HoldEnd {
  readonly held: number;
  readonly best: number;
  readonly isBest: boolean;
}

interface HoldOverProps {
  end: HoldEnd;
  onAgain: () => void;
  onValleys: () => void;
  onBack: () => void;
}

/** The town got wet. At the side, so the flood is still there to see. */
export function HoldOver({ end, onAgain, onValleys, onBack }: HoldOverProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 flex items-end justify-center landscape:items-center landscape:justify-end ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <Plate
        hasScrews
        className="fg-rise pointer-events-auto w-full max-w-[25rem] px-7 py-7 text-center short:max-w-[21rem] short:py-4"
      >
        <p
          data-testid="hold-over"
          className={`${DISPLAY} text-5xl leading-none text-balance sm:text-6xl short:text-4xl`}
        >
          You held {end.held}
        </p>
        <p className="mt-2 mb-5 text-2xl leading-tight text-[#ffd36b] short:mb-3 short:text-lg">
          {end.isBest && end.held > 0
            ? "Your best yet!"
            : end.best > 0
              ? `Your best is ${end.best}.`
              : "The town got wet."}
        </p>
        <Push
          tone="brass"
          size="xl"
          testId="hold-again"
          isFirst
          onClick={onAgain}
          className="w-full"
        >
          <Mark is="again" className="size-10" />
          Again
        </Push>
        <div className="mt-3 flex gap-3">
          <Push
            onClick={onValleys}
            testId="hold-valleys"
            className="flex-1 !px-2 short:!text-xl"
          >
            Another valley
          </Push>
          <Push
            onClick={onBack}
            label="Back to the start"
            testId="hold-back"
            className="!px-4"
          >
            <Mark is="back" />
          </Push>
        </div>
      </Plate>
    </div>
  );
}
