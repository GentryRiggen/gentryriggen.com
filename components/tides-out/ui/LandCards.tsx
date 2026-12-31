import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { landAt, landOf, levelAt, numberOf } from "@/lib/tides-out/lands";
import type { LevelId } from "@/lib/tides-out/lands";
import { DISPLAY, PAPER, Push, Roundel } from "./kit";

/** A chequered flag on a pole. */
export function Flag({
  isOn,
  className = "size-8",
}: {
  isOn: boolean;
  className?: string;
}) {
  const dark = isOn ? "#12343b" : "#cfc2a2";
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 2v20.5" stroke={dark} strokeWidth="2.6" />
      <path
        d="M5 3h16v11H5z"
        fill={isOn ? "#fffdf6" : "#efe4c8"}
        stroke={dark}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M5 3h4v3.7H5zM13 3h4v3.7h-4zM9 6.7h4v3.6H9zM17 6.7h4v3.6h-4zM5 10.3h4V14H5zM13 10.3h4V14h-4z"
        fill={dark}
      />
    </svg>
  );
}

/** The little golden one. */
export function GoldGnome({
  isOn,
  className = "size-8",
}: {
  isOn: boolean;
  className?: string;
}) {
  const line = isOn ? "#12343b" : "#cfc2a2";
  const [hat, face, beard] = isOn
    ? ["#ffb52e", "#ffe2a0", "#fff6dd"]
    : ["#efe4c8", "#efe4c8", "#f6eeda"];
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g stroke={line} strokeWidth="1.7" strokeLinejoin="round">
        <path d="M5 22.4c0-5 3-7.4 7-7.4s7 2.4 7 7.4z" fill={hat} />
        <path d="M7.4 10h9.2v3.6H7.4z" fill={face} />
        <path
          d="M6.6 12.4c0 5 2.6 7.6 5.4 7.6s5.4-2.6 5.4-7.6l-5.4 1.4z"
          fill={beard}
        />
        <path d="M4.6 10.8L13 1.2l6.4 9.6z" fill={hat} />
        <circle cx="12" cy="12.6" r="1.7" fill={face} />
      </g>
    </svg>
  );
}

export function Stopwatch({
  isOn,
  className = "size-8",
}: {
  isOn: boolean;
  className?: string;
}) {
  const line = isOn ? "#12343b" : "#cfc2a2";
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g
        stroke={line}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M9.6 1.8h4.8v3H9.6zM18.6 5.6l1.6 1.6"
          fill={isOn ? "#f2571a" : "#efe4c8"}
        />
        <circle cx="12" cy="13.8" r="8.4" fill={isOn ? "#8fe3dc" : "#efe4c8"} />
        <path d="M12 9v5l3.4 2" fill="none" />
      </g>
    </svg>
  );
}

/** What a level is called, big, over the picture: nothing to tap. */
export function TitleCard({ id }: { id: LevelId }) {
  return (
    <div
      aria-hidden="true"
      data-testid="title-card"
      className="to-card pointer-events-none absolute inset-0 z-[45] flex flex-col items-center justify-center gap-3 px-6 text-center"
    >
      <Roundel n={numberOf(id)} className="size-24 text-6xl" />
      <span
        className={`${DISPLAY} max-w-4xl text-6xl leading-[0.95] text-balance text-[#fff3dc] [-webkit-text-stroke:12px_#12343b] [paint-order:stroke_fill] sm:text-8xl short:text-6xl`}
      >
        {levelAt(id)?.name}
      </span>
    </div>
  );
}

export interface LandWon {
  id: LevelId;
  line: string;
  isQuick: boolean;
  hasGnome: boolean;
  /** What "Next!" goes to; null: that was the last one. */
  next: LevelId | null;
}

/** The punchline, what she got, and one big way on. */
export function WinCard({
  won,
  onNext,
  onAgain,
  onLand,
  children,
}: {
  won: LandWon;
  onNext: () => void;
  onAgain: () => void;
  onLand: () => void;
  children?: React.ReactNode;
}) {
  const { id, line, isQuick, hasGnome, next } = won;
  const stickers = [
    { name: "Flag", is: true, Icon: Flag },
    { name: "Quick!", is: isQuick, Icon: Stopwatch },
    { name: "Gold gnome", is: hasGnome, Icon: GoldGnome },
  ];
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-end gap-4 sm:items-end sm:justify-center sm:pr-[max(1.5rem,env(safe-area-inset-right))] ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <section
        role="dialog"
        aria-label={levelAt(id)?.name}
        data-testid="win-card"
        className={`to-rise pointer-events-auto w-full max-w-md rounded-3xl border-[5px] border-[#12343b] p-4 text-center shadow-[0_9px_0_#12343b] sm:p-6 short:max-w-lg short:p-3 ${PAPER}`}
      >
        <h2
          className={`${DISPLAY} text-3xl leading-[1.05] text-balance text-[#d8430c] sm:text-4xl short:text-2xl`}
        >
          {line}
        </h2>
        <ul className="my-4 flex justify-center gap-3 short:my-2">
          {stickers.map(({ name, is, Icon }, i) => (
            <li
              key={name}
              data-testid={`sticker-${i}`}
              data-got={is}
              aria-label={is ? name : `${name}: not yet`}
              className={`flex w-28 flex-col items-center rounded-2xl border-[3px] border-[#12343b] py-2 text-base leading-tight font-bold short:w-24 short:py-1 ${is ? "bg-[#fffaf0]" : "border-dashed bg-transparent text-[#7c8a86]"} ${is ? ["to-star1", "to-star2", "to-star3"][i] : ""}`}
            >
              <Icon isOn={is} className="size-12 short:size-8" />
              {name}
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-4 short:gap-3">
          <Push
            tone="sun"
            size="lg"
            isFirst
            testId="next-level"
            onClick={next ? onNext : onLand}
            className="w-full"
          >
            {next ? "Next!" : `See ${landAt(landOf(id))?.name}`}
          </Push>
          <div className="flex gap-3">
            <Push onClick={onAgain} testId="level-again" className="flex-1">
              Again
            </Push>
            <Push onClick={onLand} testId="to-land" className="flex-1">
              Drive about
            </Push>
          </div>
        </div>
      </section>
      {children}
    </div>
  );
}
