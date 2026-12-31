import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { landAt, landOf, levelAt, numberOf } from "@/lib/tides-out/lands";
import {
  crownFor,
  nextCrown,
  type Crown,
  type LandId,
  type LevelId,
} from "@/lib/tides-out/lands";
import type { PrizeId } from "@/lib/tides-out/lands/prizes";
import { CARS } from "@/lib/tides-out/looks";
import { bitPicture } from "../pictures";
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

const CROWN: Readonly<Record<Crown, readonly [string, string]>> = {
  bronze: ["#d98a4e", "#f6c79d"],
  silver: ["#c3d5e0", "#f5fbff"],
  gold: ["#ffb52e", "#ffe7a3"],
};
/** For how fast it was; null: none yet. */
export function CrownIcon({
  of,
  className = "size-8",
}: {
  of: Crown | null;
  className?: string;
}) {
  const line = of ? "#12343b" : "#cfc2a2";
  const [gold, gem] = of ? CROWN[of] : ["#efe4c8", "#f6eeda"];
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g stroke={line} strokeWidth="1.8" strokeLinejoin="round">
        <path
          d="M3 18L1.8 7l5.6 4.2L12 3.4l4.6 7.8L22.2 7 21 18z"
          fill={gold}
        />
        <path d="M3 18h18v3.4H3z" fill={gem} />
        <circle cx="12" cy="13.6" r="1.8" fill={gem} />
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
  /** Seconds; and whether that beats an older time of her own. */
  time: number;
  isBest: boolean;
  hasGnome: boolean;
  /** What "Next!" goes to; null: that was the last one. */
  next: LevelId | null;
  /** The land this very flag has woken up. */
  woke: LandId | null;
  /** The car this very flag has won her: it was the land's last. */
  prize: PrizeId | null;
}

/** The punchline, what she got, and one big way on. */
export function WinCard({
  won,
  onNext,
  onAgain,
  onLand,
  onWoke,
  onDrive,
  children,
}: {
  won: LandWon;
  onNext: () => void;
  onAgain: () => void;
  onLand: () => void;
  onWoke: () => void;
  /** Into the prize, and out into its land. */
  onDrive: () => void;
  children?: React.ReactNode;
}) {
  const { id, line, time, isBest, hasGnome, next, woke, prize } = won;
  const { quick } = levelAt(id)!;
  const crown = crownFor(quick, time);
  const more = nextCrown(quick, crown);
  const icon = "size-12 short:size-8";
  const stickers = [
    { name: "Flag", is: true, art: <Flag isOn className={icon} /> },
    {
      name: `${crown[0].toUpperCase()}${crown.slice(1)}`,
      is: true,
      art: <CrownIcon of={crown} className={icon} />,
    },
    {
      name: "Gold gnome",
      is: hasGnome,
      art: <GoldGnome isOn={hasGnome} className={icon} />,
    },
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
          {stickers.map(({ name, is, art }, i) => (
            <li
              key={i}
              data-testid={`sticker-${i}`}
              data-got={is}
              aria-label={is ? name : `${name}: not yet`}
              className={`flex w-28 flex-col items-center rounded-2xl border-[3px] border-[#12343b] py-2 text-base leading-tight font-bold short:w-24 short:py-1 ${is ? "bg-[#fffaf0]" : "border-dashed bg-transparent text-[#7c8a86]"} ${is ? ["to-star1", "to-star2", "to-star3"][i] : ""}`}
            >
              {art}
              {name}
            </li>
          ))}
        </ul>
        <p
          data-testid="level-time"
          className="-mt-1 mb-4 text-lg leading-tight font-bold short:mb-2 short:text-base"
        >
          {time.toFixed(1)} seconds{isBest ? ", your best yet!" : "."}
          {more &&
            ` ${more.crown === "gold" ? "Gold" : "Silver"} is ${more.time}.`}
        </p>
        {woke && (
          <div className="mb-4 short:mb-3">
            <Push
              tone="gold"
              onClick={onWoke}
              testId="go-woke"
              className="w-full"
            >
              New planet! {landAt(woke)?.name}
            </Push>
          </div>
        )}
        <div className="flex flex-col gap-4 short:gap-3">
          {prize ? (
            <Push
              tone="sun"
              size="lg"
              isFirst
              testId="drive-won"
              onClick={onDrive}
              className="w-full py-2 leading-[1.05] max-sm:px-2 max-sm:text-2xl"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bitPicture("car", prize)}
                alt=""
                width={200}
                height={200}
                draggable={false}
                className="size-24 shrink-0 max-sm:size-20 rounded-xl border-4 border-[#12343b] bg-[#f3dfb6] object-cover short:size-14"
              />
              Drive {CARS[prize].name.replace(/^The /, "the ")}!
            </Push>
          ) : (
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
          )}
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
