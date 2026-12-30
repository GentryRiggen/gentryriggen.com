"use client";

import type { Pinned } from "@/lib/quiz/api";
import { Strokes } from "./Drawing";
import Peg from "./Peg";
import { useSize } from "./useSize";

interface LineProps {
  total: number;
  /** The question being asked. */
  index: number;
  /** What became of each. Not there from an older function. */
  line?: Pinned[];
  /** The place of what he worked out himself. */
  hisOwn?: number;
}

/** Until it is measured: about an iPad. */
const USUAL = { width: 744, height: 104 };
/** For the close button, over the end of the line. */
const ROOM = 92;
const TILTS = [-3, 2, -2, 3, -2, 2, -3, 3];

/**
 * Where the round has got to: a sheet for each question, on a line to dry. The
 * one being asked has his question mark on it. After that it has what he drew;
 * or it is dotted, as it comes back another day; or it is kept for the grown-up.
 */
export default function Line({ total, index, line, hisOwn }: LineProps) {
  const [watch, box] = useSize();
  const { width, height } = box ?? USUAL;
  const gap = Math.min(88, (width - ROOM) / Math.max(1, total));
  // A phone on its side has little room for it: higher up, and smaller sheets.
  const top = Math.min(20, height / 5);
  const sag = Math.min(18, width / 60);
  const hangsAt = (x: number) => top + sag * (1 - (x / (width / 2) - 1) ** 2);
  // All of a sheet shows: what is under the line would cover the end of it.
  const room = height + (width < 640 ? 0 : 8) - top - sag - 5;
  const big = Math.min(70, gap, room);
  const small = Math.min(54, big * 0.77);
  return (
    <div
      ref={watch}
      role="img"
      aria-label={`Question ${Math.min(index + 1, total)} of ${total}`}
      className="pointer-events-none absolute inset-0"
    >
      <svg className="absolute size-full overflow-visible" aria-hidden="true">
        <path
          d={`M-6 ${top} Q${width / 2} ${top + sag * 2} ${width + 6} ${top}`}
          className="fill-none stroke-dunno-line"
          strokeWidth="4"
        />
        {Array.from({ length: total }, (_, i) => {
          const isNow = i === index;
          const x = 12 + gap * (i + 0.5);
          return (
            <g
              key={i}
              data-sheet={i}
              transform={`translate(${x} ${hangsAt(x) + 5}) rotate(${TILTS[i % TILTS.length]})`}
            >
              <Sheet
                size={isNow ? big : small}
                is={
                  isNow
                    ? i === hisOwn
                      ? "his"
                      : "now"
                    : i < index
                      ? (line?.[i] ?? "gone")
                      : "blank"
                }
              />
              <g transform={`scale(${Math.min(1, big / 62)})`}>
                <Peg fill="fill-dunno-body" />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Sheet({
  size: s,
  is,
}: {
  size: number;
  /** "his": now too, but it is his own. "gone": it was asked, and nobody said how it went. */
  is: "now" | "his" | "blank" | "gone" | NonNullable<Pinned>;
}) {
  const [what, doodle] =
    typeof is === "string"
      ? [is, null]
      : [is.is, is.is === "known" ? is.doodle : null];
  const isDrying = what === "later";
  return (
    <>
      <path
        d={`M${-s / 2} 0 L${s / 2} 1 L${s / 2 - 1} ${s} L${1 - s / 2} ${s - 1} Z`}
        className={
          what === "now"
            ? "fill-dunno-sun stroke-dunno-ink"
            : what === "blank" || isDrying
              ? "fill-dunno-paper stroke-dunno-line"
              : "fill-dunno-page stroke-dunno-ink"
        }
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray={isDrying ? "7 8" : undefined}
      />
      <g transform={`translate(${-s * 0.34} ${s * 0.27}) scale(${s * 0.0068})`}>
        {what === "his" && (
          <>
            <g transform="translate(18 -10) scale(0.64)">
              <Strokes of="ask" pen={15} />
            </g>
            <circle cx="50" cy="78" r="27" className="fill-dunno-ink" />
            <circle cx="40" cy="73" r="8.5" className="fill-white" />
            <circle cx="60" cy="73" r="8.5" className="fill-white" />
          </>
        )}
        {what === "now" && <Strokes of="ask" pen={9} />}
        {doodle && <Strokes of={doodle} pen={7} />}
        {isDrying && <Strokes of="ask" as="drying" pen={9} />}
        {what === "gone" && (
          <path
            d="M12 34 C26 24 34 44 48 34 C62 24 72 44 88 34 M12 64 C26 54 34 74 48 64 C56 58 62 66 70 66"
            className="fill-none stroke-dunno-ink"
            strokeWidth="8"
            strokeLinecap="round"
          />
        )}
        {what === "sent" && (
          // Their own voice, kept for the grown-up.
          <path
            d="M22 16 C40 8 66 8 80 18 C94 30 92 52 80 62 C78 72 82 80 90 88 C78 88 66 82 60 72 C44 74 28 72 18 62 C6 50 8 26 22 16 Z"
            className="fill-dunno-ear stroke-dunno-ink"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        )}
      </g>
    </>
  );
}
