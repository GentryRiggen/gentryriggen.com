"use client";

import { RAM_SEAS, type RamSea } from "@/lib/shipwreck/ram/ramSpec";
import { FOCUS } from "./styles";

/**
 * Ram mode 2.0's sea: two big picture buttons. "Sunny day" is the Hawke
 * crash's afternoon off Cowes (a sun over the waves); "Foggy night" is
 * the Empress's night on the St. Lawrence (a moon behind bands of fog).
 * A few big words under each picture; the spoken label says where and
 * when for a grown-up.
 */
interface RamSeaButtonsProps {
  sea: RamSea;
  onSea: (sea: RamSea) => void;
  /** A challenge's sea (1.56): the only one on, the other's button off. */
  locked?: RamSea;
}

const WORD: Record<RamSea, string> = {
  olympic: "Sunny day",
  empress: "Foggy night",
};

const SAY: Record<RamSea, string> = {
  olympic:
    "Sunny day: the sea off Cowes, in England, in the afternoon, where HMS Hawke bumped into the Olympic",
  empress:
    "Foggy night: thick fog on the St. Lawrence River, in Canada, in the middle of the night, where the Storstad bumped into the Empress of Ireland",
};

/** A sun over two waves. */
function SunnyPicture() {
  return (
    <svg
      viewBox="0 0 48 28"
      aria-hidden="true"
      className="h-6 w-10 shrink-0 sm:h-8 sm:w-14"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx={24} cy={10} r={5} fill="currentColor" fillOpacity={0.5} />
      <path d="M24 1.5v2M24 16.5v1M15.5 10h2M30.5 10h2M18 4l1.4 1.4M30 4l-1.4 1.4" />
      <path d="M4 22c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0 6 2.5 9 0" />
      <path d="M10 26.5c3-2 6-2 9 0s6 2 9 0 6-2 9 0" />
    </svg>
  );
}

/** A crescent moon behind bands of fog over the water. */
function FoggyPicture() {
  return (
    <svg
      viewBox="0 0 48 28"
      aria-hidden="true"
      className="h-6 w-10 shrink-0 sm:h-8 sm:w-14"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M31 3a6.5 6.5 0 1 0 5 10.5A5.5 5.5 0 0 1 31 3z"
        fill="currentColor"
        fillOpacity={0.5}
      />
      <path d="M6 12h16M10 16.5h28M4 21h22M30 21h12" strokeOpacity={0.75} />
      <path d="M8 26c3-2 6-2 9 0s6 2 9 0 6-2 9 0" />
    </svg>
  );
}

export default function RamSeaButtons({
  sea,
  onSea,
  locked,
}: RamSeaButtonsProps) {
  return (
    <div
      role="group"
      aria-label="Which sea they meet in"
      className="flex items-center gap-1 sm:gap-1.5"
    >
      {RAM_SEAS.map((s) => {
        const on = s === sea;
        const off = locked !== undefined && s !== locked;
        return (
          <button
            key={s}
            type="button"
            aria-pressed={on}
            disabled={off}
            aria-label={off ? `${SAY[s]}. Not in this challenge` : SAY[s]}
            data-testid={`shipwreck-ram-sea-${s}`}
            onClick={() => onSea(s)}
            className={`flex min-h-12 min-w-[4.5rem] touch-manipulation flex-col items-center justify-center rounded-2xl border px-1 py-1 text-sm font-semibold leading-tight active:scale-95 disabled:opacity-30 sm:min-h-16 sm:min-w-24 sm:px-2 ${
              on
                ? "border-sky-300 bg-sky-500 text-white dark:bg-sky-500"
                : "border-white/15 bg-slate-900/80 text-slate-200 dark:bg-slate-900/80"
            } ${FOCUS}`}
          >
            {s === "olympic" ? <SunnyPicture /> : <FoggyPicture />}
            {WORD[s]}
          </button>
        );
      })}
    </div>
  );
}
