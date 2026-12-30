import type { ReactNode } from "react";
import Dunno from "../Dunno";
import Peg from "./Peg";

const PEN = {
  className: "fill-none stroke-dunno-line",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** The ink line everything stands on. It fills what it is put in. */
export function Ground({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 ${className}`}
    >
      <span className="pointer-events-none absolute inset-x-0 top-1 bottom-0 bg-dunno-shade" />
      <svg
        viewBox="0 0 1000 16"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -top-1.5 h-4 w-full"
      >
        <path
          d="M-10 8 C60 12 120 12 190 8 C260 4 320 4 390 8 C460 12 520 12 590 8 C660 4 720 4 790 8 C860 12 940 12 1010 8 L1010 20 L-10 20 Z"
          className="fill-dunno-shade stroke-dunno-line"
          strokeWidth="5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}

/**
 * What stays under their thumbs, however long the reading is: a piece of the
 * ground, down to the very edge of the screen. `--floor` keeps it clear of the
 * home bar.
 */
export function Floor({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`sticky bottom-0 isolate z-10 mt-auto shrink-0 pb-(--floor) ${className}`}
    >
      <Ground />
      {children}
    </div>
  );
}

export function Grass({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 34 26"
      aria-hidden="true"
      className={`w-8 overflow-visible ${className}`}
    >
      <path
        {...PEN}
        strokeWidth="3.6"
        d="M12 25 C10 17 5 12 1 10 M15 25 C15 15 16 7 19 2 M19 25 C22 18 27 15 31 14"
      />
    </svg>
  );
}

/** Where he does his own work. */
export function Desk({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 104"
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      <path {...PEN} strokeWidth="9" d="M34 30 L44 102 M226 30 L216 102" />
      <g
        className="stroke-dunno-ink"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M42 34 L218 34 L215 58 L45 58 Z" className="fill-dunno-page" />
        <path
          d="M10 8 C86 4 176 10 250 7 L252 30 C176 34 84 28 8 31 Z"
          className="fill-dunno-story"
        />
      </g>
    </svg>
  );
}

/** Where he lives: an ink bottle. */
export function Bottle({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 270"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <g
        className="stroke-dunno-ink"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M20 122 C20 96 44 92 82 88 L82 62 L178 62 L178 88 C216 92 240 96 240 122 L240 252 C240 262 232 266 222 266 L38 266 C28 266 20 262 20 252 Z"
          className="fill-dunno-page"
        />
        <path
          d="M31 158 C62 148 92 166 126 157 C160 148 196 166 229 155 L229 248 C229 254 226 256 220 256 L40 256 C34 256 31 254 31 248 Z"
          className="fill-dunno-body stroke-none"
        />
        <path
          d="M31 158 C62 148 92 166 126 157 C160 148 196 166 229 155"
          className="fill-none"
        />
        <path d="M72 62 L188 62 L188 44 L72 44 Z" className="fill-dunno-page" />
        <path
          d="M82 44 C80 26 86 18 92 16 L168 16 C176 18 180 28 178 44 Z"
          className="fill-dunno-ink"
        />
        <path
          d="M158 266 L158 206 C158 176 214 176 214 206 L214 266 Z"
          className="fill-dunno-sun"
        />
        <circle cx="170" cy="230" r="3.5" className="fill-dunno-ink" />
        <path
          d="M46 186 C46 178 106 178 106 186 L106 226 C106 232 46 232 46 226 Z"
          className="fill-dunno-page"
        />
        <path d="M76 181 L76 230 M46 206 L106 206" className="fill-none" />
        <path
          d="M42 118 C52 110 64 108 74 107"
          className="fill-none stroke-dunno-shade"
          strokeWidth="7"
        />
      </g>
    </svg>
  );
}

/** A pencil stood in the ground, to tie a line to. As tall as what it is in. */
export function Post({
  fill,
  className = "",
}: {
  fill: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-0 bottom-0 flex w-6 flex-col ${className}`}
    >
      <span className="h-6 shrink-0 rounded-t-xl border-4 border-b-0 border-dunno-ink bg-dunno-ear" />
      <span className="h-4 shrink-0 border-4 border-b-0 border-dunno-ink bg-dunno-page" />
      <span
        className={`flex flex-1 justify-center border-4 border-b-0 border-dunno-ink pt-3 pb-3 ${fill}`}
      >
        <span className="w-1 rounded-full bg-dunno-ink" />
      </span>
    </span>
  );
}

/** Three small steps, drawn as three small steps, with him on this one. */
const STANDS = {
  1: "bottom-[33%] left-[7%]",
  2: "bottom-[52%] left-[38%]",
  3: "bottom-[71%] left-[69%]",
};
export function Stairs({
  step,
  isOnPage = false,
  className = "",
}: {
  step: 1 | 2 | 3;
  /** Drawn on the page, which stays light at night. */
  isOnPage?: boolean;
  className?: string;
}) {
  const paint = (n: number) =>
    n < step
      ? "fill-dunno-number"
      : n === step
        ? "fill-dunno-sun"
        : "fill-dunno-page";
  return (
    <span
      role="img"
      aria-label={`Small step ${step} of 3`}
      className={`relative block ${className}`}
    >
      <svg viewBox="0 0 320 172" className="block w-full overflow-visible">
        <g className="stroke-none" transform="translate(4 4)">
          <path d="M10 114 L110 114 L110 164 L10 164 Z" className={paint(1)} />
          <path d="M110 82 L210 82 L210 164 L110 164 Z" className={paint(2)} />
          <path d="M210 50 L310 50 L310 164 L210 164 Z" className={paint(3)} />
        </g>
        <path
          {...PEN}
          className={isOnPage ? "fill-none stroke-dunno-ink" : PEN.className}
          strokeWidth="6"
          d="M8 164 C10 150 9 130 10 114 C40 116 80 112 110 114 C112 102 109 94 110 82 C140 84 180 80 210 82 C212 70 209 62 210 50 C240 52 280 48 310 50 C312 84 309 130 311 164 C200 167 100 162 8 164 M110 114 L110 163 M210 82 L210 163"
        />
      </svg>
      <Dunno pose="idle" className={`absolute w-[24%] ${STANDS[step]}`} />
    </span>
  );
}

/** A peg by itself, for a sheet that isn't on the round's own line. */
export function LoosePeg({
  fill = "fill-dunno-sun",
  className = "",
}: {
  fill?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="-8 -20 16 38"
      aria-hidden="true"
      className={`absolute left-1/2 z-10 w-4 -translate-x-1/2 overflow-visible ${className}`}
    >
      <Peg fill={fill} />
    </svg>
  );
}
