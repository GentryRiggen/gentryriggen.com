import { Wrench } from "lucide-react";
import type { JobId, SeaId } from "@/lib/tides-out/ids";
import { jobOf, kindOf } from "@/lib/tides-out/jobs";
import type { RunEnd } from "@/lib/tides-out/session";
import { SEAS } from "@/lib/tides-out/seas";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { goalWord, scoreWord } from "@/lib/tides-out/words";
import { DISPLAY, PAPER, Pearl, Push, Star } from "./kit";

export interface Ended {
  id: JobId;
  end: RunEnd;
  best: number | undefined;
  isBest: boolean;
  newStars: number;
  bonus: number;
  opened: SeaId | null;
  /** Stars held after it. */
  held: number;
  canBuy: boolean;
}

interface EndCardProps {
  /** Something quiet under the card. */
  children?: React.ReactNode;
  ended: Ended;
  onAgain: () => void;
  onOn: () => void;
  onGarage: () => void;
  onSea: (sea: SeaId) => void;
}

/** This go, the best, the next star, and one tap to go again. */
export default function EndCard({
  ended,
  onAgain,
  onOn,
  onGarage,
  onSea,
  children,
}: EndCardProps) {
  const { id, end, best, isBest, bonus, opened, held, canBuy, newStars } =
    ended;
  const next = held < 3 ? (held as 0 | 1 | 2) : null;
  const head =
    end.stars === 3
      ? "Perfect!"
      : end.stars > 0
        ? "Nice driving!"
        : end.isWin
          ? "You did it!"
          : kindOf(id) === "wave"
            ? "Splash!"
            : "So close!";
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-end gap-4 sm:items-end sm:justify-center sm:pr-[max(1.5rem,env(safe-area-inset-right))] ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <section
        role="dialog"
        aria-label={head}
        data-testid="end-card"
        data-stars={end.stars}
        className={`to-rise pointer-events-auto w-full max-w-md rounded-3xl border-[5px] border-[#12343b] p-4 text-center shadow-[0_9px_0_#12343b] sm:p-6 ${opened ? "short:max-w-2xl" : "short:max-w-lg"} short:p-3 ${PAPER}`}
      >
        <h2
          className={`${DISPLAY} text-4xl leading-none text-[#d8430c] sm:text-5xl short:text-3xl`}
        >
          {head}
        </h2>
        <div
          className="mt-2 flex justify-center gap-1"
          role="img"
          aria-label={`${end.stars} of 3 stars`}
        >
          {[1, 2, 3].map((i) => (
            <span
              key={i}
              className={
                i <= end.stars
                  ? ["to-star1", "to-star2", "to-star3"][i - 1]
                  : ""
              }
            >
              <Star
                isOn={i <= end.stars}
                className="size-16 sm:size-20 short:size-12"
              />
            </span>
          ))}
        </div>
        <p className="mt-1 text-lg leading-snug font-semibold sm:text-xl short:text-base">
          {end.how}
        </p>
        <dl className="my-3 grid grid-cols-3 gap-2 text-center short:my-2">
          <Fact name="This go">
            {end.score === null ? "—" : scoreWord(id, end.score)}
          </Fact>
          <Fact name={isBest ? "New best!" : "Best"} isGold={isBest}>
            {best === undefined ? "—" : scoreWord(id, best)}
          </Fact>
          <Fact name={next === null ? "Stars" : "Next star"}>
            {next === null ? "All three!" : goalWord(id, next)}
          </Fact>
        </dl>
        <p className="mb-3 flex items-center justify-center gap-2 text-xl font-bold short:mb-2">
          <Pearl className="size-7" />
          <span data-testid="end-pearls">+{end.pearls + bonus}</span>
          {newStars > 0 && (
            <span className="text-base font-semibold text-[#4a6469]">
              ({bonus} for new stars)
            </span>
          )}
        </p>
        {/* A new sea makes one button more: one row, on a phone on its side. */}
        <div className={opened ? "short:flex short:gap-2" : ""}>
          {opened && (
            <Push
              tone="sea"
              className="mb-4 w-full short:mb-0 short:!px-2 short:!text-base"
              testId="end-sea"
              onClick={() => onSea(opened)}
            >
              New sea: {SEAS[opened].name}!
            </Push>
          )}
          <Push
            tone="sun"
            size="lg"
            onClick={onAgain}
            testId="again"
            className={`w-full ${opened ? "short:!px-2 short:!text-2xl" : ""}`}
            label={`Again: ${jobOf(id).name}`}
            isFirst
          >
            Again!
          </Push>
          <div
            className={`mt-4 flex gap-3 ${opened ? "short:mt-0 short:w-full short:shrink-0 short:basis-[48%] short:gap-2" : "short:mt-3"}`}
          >
            <Push onClick={onOn} testId="drive-on" className="flex-1">
              Drive on
            </Push>
            {canBuy && (
              <Push
                tone="gold"
                onClick={onGarage}
                testId="end-garage"
                className="flex-1"
              >
                <Wrench className="size-6" strokeWidth={3} aria-hidden="true" />
                New part
              </Push>
            )}
          </div>
        </div>
      </section>
      {children}
    </div>
  );
}

function Fact({
  name,
  children,
  isGold = false,
}: {
  name: string;
  children: React.ReactNode;
  isGold?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border-[3px] border-[#12343b] px-1 py-1.5 ${isGold ? "bg-[#ffb52e]" : "bg-[#fffaf0]"}`}
    >
      <dt className="text-sm font-semibold text-[#3d575c]">{name}</dt>
      <dd className="text-lg leading-tight font-extrabold tabular-nums">
        {children}
      </dd>
    </div>
  );
}
