"use client";

import { useState } from "react";
import { Magnet, Rocket, Settings2, Wind, type LucideIcon } from "lucide-react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { DRIVERS, PAINTS, PARTS, SECRETS } from "@/lib/tides-out/garage";
import {
  DRIVER_IDS,
  PAINT_IDS,
  PART_IDS,
  PART_TOP,
  type PartId,
  type TopperId,
} from "@/lib/tides-out/ids";
import {
  costOf,
  partLevel,
  purse,
  type Look,
  type Progress,
} from "@/lib/tides-out/progress";
import { secretPicture } from "../pictures";
import { Close, DISPLAY, FOCUS, PAPER, Pearl } from "./kit";

const TABS = ["Parts", "Paint", "Driver", "Roof"] as const;
type Tab = (typeof TABS)[number];

/** Drawn here where Lucide has nothing like it. */
const Tyre = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="12" cy="12" r="3.5" />
  </svg>
);
const Spring = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 3h12M6 21h12M17 5L7 8.5l10 3.5-10 3.5L17 19" />
  </svg>
);
const ICONS: Readonly<
  Record<PartId, LucideIcon | ((p: { className?: string }) => React.ReactNode)>
> = {
  engine: Settings2,
  tyres: Tyre,
  springs: Spring,
  turbo: Wind,
  magnet: Magnet,
};

const PAINT_BG: Readonly<Record<(typeof PAINT_IDS)[number], string>> = {
  sunset: "bg-[#f2571a]",
  teal: "bg-[#0e9c97]",
  cream: "bg-[#f6e7c4]",
  cherry: "bg-[#c5162e]",
  lime: "bg-[#86b81d]",
  midnight: "bg-[#16264d]",
  violet: "bg-[#6b3fa0]",
  hotpink: "bg-[#ef4c8b]",
};

interface GarageProps {
  progress: Progress;
  onBuy: (part: PartId) => void;
  onLook: (look: Partial<Look>) => void;
  onClose: () => void;
}

/** Beside the buggy on a wide screen, under her on a tall one. */
export default function Garage({
  progress,
  onBuy,
  onLook,
  onClose,
}: GarageProps) {
  const [tab, setTab] = useState<Tab>("Parts");
  const pearls = purse(progress);
  const { look } = progress;
  const tile = (isOn: boolean) =>
    `flex min-h-14 touch-manipulation items-center gap-3 rounded-2xl border-4 px-3 py-2 text-left text-lg leading-tight font-bold ${isOn ? "border-[#d8430c] bg-[#ffe3a6]" : "border-[#12343b] bg-[#fffaf0]"} ${FOCUS}`;
  return (
    <section
      role="dialog"
      aria-label="Garage"
      data-testid="garage"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className={`to-rise pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex h-[58%] flex-col border-t-[6px] border-[#12343b] landscape:inset-x-auto landscape:inset-y-0 landscape:right-0 landscape:h-auto landscape:w-[min(52%,30rem)] landscape:border-t-0 landscape:border-l-[6px] landscape:pt-[env(safe-area-inset-top)] ${PAPER} ${SAFE_BOTTOM}`}
    >
      <header className={`flex items-center gap-3 pt-3 pb-2 ${SAFE_SIDES}`}>
        <h2
          className={`${DISPLAY} min-w-0 flex-1 text-4xl leading-none text-[#d8430c] short:text-3xl`}
        >
          Garage
        </h2>
        <span
          data-testid="purse"
          className="flex items-center gap-1.5 text-2xl font-extrabold tabular-nums"
        >
          <Pearl className="size-8" />
          {pearls}
        </span>
        <Close onClick={onClose} testId="garage-close" />
      </header>
      <div role="tablist" className={`flex gap-1.5 ${SAFE_SIDES}`}>
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            data-testid={`tab-${t.toLowerCase()}`}
            onClick={() => setTab(t)}
            className={`min-h-12 flex-1 touch-manipulation rounded-t-xl border-4 border-b-0 border-[#12343b] text-lg font-bold ${t === tab ? "bg-[#12343b] text-[#fff3dc]" : "bg-[#fffaf0]"} ${FOCUS}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div
        className={`min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain border-t-4 border-[#12343b] py-3 ${SAFE_SIDES}`}
      >
        {tab === "Parts" && (
          <ul className="flex flex-col gap-3">
            {PART_IDS.map((id) => {
              const level = partLevel(progress, id);
              const cost = costOf(progress, id);
              const canBuy = cost !== null && pearls >= cost;
              const Icon = level === 4 && id === "engine" ? Rocket : ICONS[id];
              return (
                <li
                  key={id}
                  className="flex items-center gap-3 rounded-2xl border-4 border-[#12343b] bg-[#fffaf0] p-2.5"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#12343b] text-[#ffb52e]">
                    <Icon className="size-7" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl leading-tight font-extrabold">
                      {PARTS[id].name}
                    </span>
                    <span className="block text-base leading-tight text-[#3d575c]">
                      {level > 0 ? PARTS[id].levels[level] : PARTS[id].what}
                    </span>
                    <span
                      className="mt-1 flex gap-1"
                      role="img"
                      aria-label={`Level ${level} of ${PART_TOP}`}
                    >
                      {[1, 2, 3, 4].map((i) => (
                        <i
                          key={i}
                          className={`block h-2.5 w-7 rounded-full border-2 border-[#12343b] ${i <= level ? "bg-[#f2571a]" : "bg-[#e4d7b8]"}`}
                        />
                      ))}
                    </span>
                  </span>
                  {cost === null ? (
                    <span className={`${DISPLAY} px-2 text-2xl text-[#0b7f7b]`}>
                      Max!
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`buy-${id}`}
                      aria-label={`${PARTS[id].name}: ${PARTS[id].levels[level + 1]} for ${cost} pearls`}
                      aria-disabled={!canBuy || undefined}
                      onClick={() => onBuy(id)}
                      className={`flex min-h-14 min-w-[5.5rem] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-2xl border-4 border-[#12343b] px-3 text-xl font-extrabold tabular-nums ${canBuy ? "bg-[#ffb52e] shadow-[0_4px_0_#12343b] active:translate-y-1 active:shadow-none" : "bg-[#e4d7b8] text-[#4a6469]"} ${FOCUS}`}
                    >
                      <Pearl />
                      {cost}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {tab === "Paint" && (
          <ul className="grid grid-cols-2 gap-3">
            {PAINT_IDS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={look.paint === id}
                  data-testid={`paint-${id}`}
                  onClick={() => onLook({ paint: id })}
                  className={`${tile(look.paint === id)} w-full`}
                >
                  <span
                    className={`size-10 shrink-0 rounded-full border-4 border-[#12343b] ${PAINT_BG[id]}`}
                  />
                  {PAINTS[id].name}
                </button>
              </li>
            ))}
          </ul>
        )}
        {tab === "Driver" && (
          <ul className="grid grid-cols-2 gap-3">
            {DRIVER_IDS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={look.driver === id}
                  data-testid={`driver-${id}`}
                  onClick={() => onLook({ driver: id })}
                  className={`${tile(look.driver === id)} w-full`}
                >
                  {DRIVERS[id]}
                </button>
              </li>
            ))}
          </ul>
        )}
        {tab === "Roof" && (
          <>
            <p className="mb-3 text-lg leading-snug font-medium">
              Every lost thing you find can ride on the roof.
            </p>
            <ul className="grid grid-cols-2 gap-3">
              {(["surfboard", "none", ...progress.secrets] as TopperId[]).map(
                (id) => (
                  <li key={id}>
                    <button
                      type="button"
                      aria-pressed={look.topper === id}
                      data-testid={`roof-${id}`}
                      onClick={() => onLook({ topper: id })}
                      className={`${tile(look.topper === id)} w-full`}
                    >
                      {id !== "surfboard" && id !== "none" && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={secretPicture(id)}
                          alt=""
                          width={56}
                          height={56}
                          className="size-12 shrink-0"
                        />
                      )}
                      {id === "surfboard"
                        ? "Surfboard"
                        : id === "none"
                          ? "Nothing"
                          : SECRETS[id].name}
                    </button>
                  </li>
                )
              )}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
