import type { ReactNode } from "react";
import type { YearsView } from "../views";
import Bar from "./Bar";
import { DropIcon, LineIcon, PersonIcon, Press } from "./kit";
import WantIcon from "./WantIcon";
import { WANTS } from "./yearWords";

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

const MARK = "size-6 fg-phone:size-5";
/** Six of them have to fit across the smallest phone. */
const SMALL = "size-6 fg-phone:size-4";

/** One drop, and beside it what it is for. */
function Sign({
  isGot,
  label,
  children,
}: {
  isGot: boolean;
  label: string;
  children: ReactNode;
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
      {children}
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
  const { stage, got, homes, wants, canGoOn, folk, past, isLast } = years;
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
        <span className="flex items-center gap-5 fg-phone:gap-3">
          <Sign isGot label="Every home dry">
            <LineIcon is="house" className={MARK} />
          </Sign>
          {/* All of them for the drop; each that is met brings somebody. */}
          <Sign
            isGot={got.isAsked}
            label={wants
              .map(
                ({ id, isMet }) => `${WANTS[id].ask}, ${isMet ? "done" : "no"}`
              )
              .join("; ")}
          >
            {wants.map(({ id, isMet }) => (
              <WantIcon
                key={id}
                id={id}
                className={`${wants.length > 4 ? SMALL : MARK} ${isMet ? "" : "opacity-40"}`}
              />
            ))}
          </Sign>
          <Sign isGot={got.isSpare} label="Earth to spare">
            <LineIcon
              is="earth"
              className={`${MARK} ${got.isSpare ? "" : "opacity-40"}`}
            />
          </Sign>
          {got.more > 0 && (
            <span data-testid="year-more" className="flex items-center gap-1">
              +{got.more}
              <PersonIcon className="size-4" />
              <span className="sr-only">move in</span>
            </span>
          )}
        </span>
      ) : (
        <span data-testid="year-wet">
          {wet === 1 ? "One home got wet" : `${wet} homes got wet`}
        </span>
      )}
    </Bar>
  );
}
