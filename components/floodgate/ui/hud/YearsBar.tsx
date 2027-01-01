import type { YearsView } from "../views";
import Bar from "./Bar";
import { DropIcon, LineIcon, PersonIcon, Press } from "./kit";
import type { MarkId } from "./kit/icons";
import { askIcon, askWords } from "./yearWords";

interface YearsBarProps {
  name: string;
  years: YearsView;
  isFast: boolean;
  onFast: () => void;
  onRewind: () => void;
  onNext: () => void;
  onSame: () => void;
  onNew: () => void;
}

/** One drop, and under it what it is for. */
function Sign({
  isGot,
  icon,
  label,
}: {
  isGot: boolean;
  icon: MarkId;
  label: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${label}: ${isGot ? "yes" : "no"}`}
      data-testid="year-drop"
      data-got={isGot}
      className="flex items-center gap-1 fg-phone:gap-0.5"
    >
      <DropIcon
        isFull={isGot}
        className={`size-7 fg-phone:size-6 ${isGot ? "fg-drip" : ""}`}
      />
      <LineIcon
        is={icon}
        className={`size-6 fg-phone:size-5 ${isGot ? "" : "opacity-55"}`}
      />
    </span>
  );
}

/**
 * While the flood runs: wind it back, or hurry it on. Once it has gone by: what
 * it came to, and again from just before the lever, or on.
 */
export default function YearsBar({
  name,
  years,
  isFast,
  onFast,
  onRewind,
  onNext,
  onSame,
  onNew,
}: YearsBarProps) {
  const { stage, got, homes, ask, canGoOn, folk, past, isLast } = years;
  const rewind = (isLoud: boolean) => (
    <Press
      tone={isLoud ? "loud" : "quiet"}
      testId="rewind"
      isFirst={isLoud}
      onClick={onRewind}
    >
      <LineIcon is="rewind" className="size-5" />
      Rewind
    </Press>
  );
  if (stage === "flood")
    return (
      <Bar
        testId="year-flood"
        isShort
        isBare
        actions={
          <>
            {rewind(false)}
            <Press testId="faster" onClick={onFast}>
              <LineIcon is={isFast ? "slower" : "faster"} className="size-5" />
              {isFast ? "Slower" : "Faster"}
            </Press>
          </>
        }
      />
    );
  if (stage === "end") {
    const drops = past.reduce<number>((sum, n) => sum + n, 0);
    return (
      <Bar
        testId="years-over"
        actions={
          <>
            <Press testId="same-town" onClick={onSame}>
              <LineIcon is="again" className="size-5" />
              Same valley
            </Press>
            <Press tone="loud" testId="new-town" isFirst onClick={onNew}>
              New valley
            </Press>
          </>
        }
      >
        <span className="flex items-center gap-1.5">
          <PersonIcon className="size-4" />
          {folk} live in {name}
        </span>
        <span className="flex items-center gap-1">
          <DropIcon isFull className="size-5" />
          {drops} of 18
        </span>
      </Bar>
    );
  }
  if (stage !== "seen" || !got) return null;
  const wet = homes.filter((home) => home.isWet).length;
  return (
    <Bar
      testId="year-seen"
      actions={
        <>
          {rewind(!got.isDry)}
          {canGoOn && (
            <Press
              tone={got.isDry ? "loud" : "quiet"}
              testId="next-year"
              isFirst={got.isDry}
              onClick={onNext}
            >
              {got.isDry ? (isLast ? "Done" : "Next year") : "Mop up, go on"}
              {got.isDry && <LineIcon is="next" className="size-5" />}
            </Press>
          )}
        </>
      }
    >
      {got.isDry ? (
        <span className="flex items-center gap-5 fg-phone:gap-4">
          <Sign isGot icon="house" label="Every home dry" />
          <Sign isGot={got.isAsked} icon={askIcon(ask)} label={askWords(ask)} />
          <Sign isGot={got.isSpare} icon="earth" label="Earth to spare" />
        </span>
      ) : (
        <span data-testid="year-wet">
          {wet === 1 ? "One home got wet" : `${wet} homes got wet`}
        </span>
      )}
    </Bar>
  );
}
