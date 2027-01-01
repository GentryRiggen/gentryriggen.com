import type { End } from "../../useNotices";
import Bar from "./Bar";
import { DropIcon, LineIcon, Press } from "./kit";

interface EndBarProps {
  end: End;
  onAgain: () => void;
  onNext: () => void;
}

/** A dare won or spoiled, a town got wet: what came of it, and Again. */
export function EndBar({ end, onAgain, onNext }: EndBarProps) {
  const again = (isLoud: boolean) => (
    <Press
      tone={isLoud ? "loud" : "quiet"}
      testId={end.kind === "hold" ? "hold-again" : "dare-again"}
      isFirst={isLoud}
      onClick={onAgain}
    >
      <LineIcon is="again" className="size-5" />
      Again
    </Press>
  );
  if (end.kind === "won")
    return (
      <Bar
        testId="dare-won"
        isShort
        actions={
          <>
            {again(false)}
            <Press tone="loud" testId="dare-next" isFirst onClick={onNext}>
              Next
              <LineIcon is="next" className="size-5" />
            </Press>
          </>
        }
      >
        <span
          role="img"
          aria-label={`${end.drops} of 3 drops`}
          className="flex gap-1 fg-phone:gap-0.5"
        >
          {[1, 2, 3].map((n) => (
            <DropIcon
              key={n}
              isFull={n <= end.drops}
              className={`size-7 fg-phone:size-5 ${n <= end.drops ? "fg-drip" : ""}`}
            />
          ))}
        </span>
        {/* The ticks on top say it too, and a phone has no room for both. */}
        {end.swipes > 0 && (
          <span className="fg-phone:hidden">
            {end.swipes === 1 ? "One swipe" : `${end.swipes} swipes`}
          </span>
        )}
      </Bar>
    );
  if (end.kind === "lost")
    return (
      <Bar
        testId="dare-lost"
        actions={
          <>
            {again(true)}
            <Press testId="dare-next" onClick={onNext}>
              Next
            </Press>
          </>
        }
      >
        <span className="max-w-80 whitespace-normal">{end.why}</span>
      </Bar>
    );
  return (
    <Bar
      testId="hold-over"
      actions={
        <>
          {again(true)}
          <Press testId="hold-valleys" onClick={onNext}>
            Another valley
          </Press>
        </>
      }
    >
      <span>
        {end.held === 0
          ? "The town got wet"
          : end.held === 1
            ? "Held one flood"
            : `Held ${end.held} floods`}
      </span>
      {end.held > 0 && (
        <span className="opacity-70">
          {end.isBest ? "Your best" : `Best ${end.best}`}
        </span>
      )}
    </Bar>
  );
}

interface AwakeBarProps {
  name: string;
  onNext: () => void;
  onHold: () => void;
  onStay: () => void;
}

/** The whole valley is awake: where to now? It goes by itself. */
export function AwakeBar({ name, onNext, onHold, onStay }: AwakeBarProps) {
  return (
    <Bar
      testId="awake"
      actions={
        <>
          <Press
            testId="awake-stay"
            onClick={onStay}
            className="!px-4 fg-phone:!px-3"
          >
            Stay
          </Press>
          <Press
            testId="awake-hold"
            onClick={onHold}
            className="!px-4 fg-phone:!px-3"
          >
            Hold it!
          </Press>
          <Press tone="loud" testId="awake-next" onClick={onNext}>
            Next valley
          </Press>
        </>
      }
    >
      {name} is awake
    </Bar>
  );
}
