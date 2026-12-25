import type { ReactNode } from "react";
import { DISPLAY, GHOST_BUTTON } from "../styles";

const BUTTON = `${GHOST_BUTTON} flex size-11 shrink-0 items-center justify-center bg-[#0a1017]/60 disabled:border-white/10 disabled:text-[#a9b4c2]/50 hp-big:size-14`;

interface StepButtonProps {
  label: string;
  testId: string;
  /** Points back. */
  isBack?: boolean;
  /** A whole turn: two arrowheads. */
  isTurn?: boolean;
  isDisabled: boolean;
  onStep: () => void;
}

function StepButton({
  label,
  testId,
  isBack = false,
  isTurn = false,
  isDisabled,
  onStep,
}: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      disabled={isDisabled}
      onClick={onStep}
      className={BUTTON}
    >
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className={`size-5 hp-big:size-6 ${isBack ? "-scale-x-100" : ""}`}
      >
        <path
          d={
            isTurn
              ? "M4.5 4.5 10 10l-5.5 5.5M10.5 4.5 16 10l-5.5 5.5"
              : "M7 4.5 12.5 10 7 15.5"
          }
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

interface FootProps {
  children: ReactNode;
}

/** The row at the foot of the board; a tap on it is never one on the board. */
export function Foot({ children }: FootProps) {
  return (
    <div
      onClick={(event) => event.stopPropagation()}
      data-testid="hp-watch-bar"
      className="relative z-20 flex shrink-0 items-center gap-1.5 hp-big:gap-3"
    >
      {children}
    </div>
  );
}

interface WordsProps {
  top: string;
  under: string;
  isLeft?: boolean;
}

/** Where it stands, in two short lines. */
export function Words({ top, under, isLeft = false }: WordsProps) {
  return (
    <p
      aria-live="polite"
      data-testid="hp-watch-place"
      className={`min-w-0 flex-1 ${isLeft ? "" : "text-center"}`}
    >
      <span
        className={`${DISPLAY} block truncate text-lg leading-tight font-semibold text-[#eef2f7] hp-big:text-2xl`}
      >
        {top}
      </span>
      <span className="block truncate text-xs leading-tight text-[#a9b4c2] hp-big:text-base">
        {under}
      </span>
    </p>
  );
}

interface BarButtonProps {
  testId: string;
  isDisabled?: boolean;
  onTap: () => void;
  children: string;
}

/** A button with a word on it, in that row. */
export function BarButton({
  testId,
  isDisabled = false,
  onTap,
  children,
}: BarButtonProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={isDisabled}
      onClick={onTap}
      className={`${GHOST_BUTTON} ${DISPLAY} h-11 shrink-0 bg-[#0a1017]/60 px-2.5 text-lg leading-none disabled:border-white/10 disabled:text-[#a9b4c2]/50 hp-big:h-14 hp-big:px-5 hp-big:text-2xl`}
    >
      {children}
    </button>
  );
}

interface WatchBarProps {
  turn: string;
  move: string;
  isStart: boolean;
  isEnd: boolean;
  onPreviousTurn: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onNextTurn: () => void;
}

/** Back and forward, by turn and by move, with where you are between. */
export default function WatchBar({
  turn,
  move,
  isStart,
  isEnd,
  onPreviousTurn,
  onPrevious,
  onNext,
  onNextTurn,
}: WatchBarProps) {
  return (
    <Foot>
      <StepButton
        label="Back a turn"
        testId="hp-watch-previous-turn"
        isBack
        isTurn
        isDisabled={isStart}
        onStep={onPreviousTurn}
      />
      <StepButton
        label="Back a move"
        testId="hp-watch-previous"
        isBack
        isDisabled={isStart}
        onStep={onPrevious}
      />
      <Words top={turn} under={move} />
      <StepButton
        label="Next move"
        testId="hp-watch-next"
        isDisabled={isEnd}
        onStep={onNext}
      />
      <StepButton
        label="Next turn"
        testId="hp-watch-next-turn"
        isTurn
        isDisabled={isEnd}
        onStep={onNextTurn}
      />
    </Foot>
  );
}
