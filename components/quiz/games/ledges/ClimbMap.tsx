"use client";

import type { Run } from "@/lib/quiz/games/ledges/run";
import Drawn from "../../ink/Drawn";
import { useSize } from "../../ink/useSize";
import { HAND } from "../../look";

/**
 * The whole wall, small: where he went this time, and the line. It is exactly
 * what happened, so whatever is near really was.
 */
export default function ClimbMap({
  run,
  className = "",
}: {
  run: Run;
  className?: string;
}) {
  const [watch, box] = useSize();
  const { width, height } = box ?? { width: 260, height: 520 };
  const { top, line, been } = run;
  // The one that counts now is the higher of the two.
  const best = Math.max(top, line);
  const rows = Math.max(8, best + 2);
  const rise = (height - 34) / rows;
  const y = (row: number) => height - 14 - row * rise;
  const pen = Math.max(4, Math.min(10, rise * 0.34));
  const label = Math.min(28, Math.max(17, width * 0.13));
  // Three columns, clear of the numbers.
  const from = 28 + label * 0.8;
  const column = (width - 13 - from) / 3;
  const x = (slot: number) => from + column * (slot + 0.5);
  const long = Math.min(column - 4, 46);
  return (
    <div
      ref={watch}
      role="img"
      aria-label={
        line > 0
          ? `${top} ledges up. Your line was at ${line}.`
          : `${top} ledges up.`
      }
      className={`relative isolate mt-1 mb-5 ${className}`}
    >
      <Drawn fill="fill-dunno-page" corner={12} />
      <svg className="absolute inset-0 size-full overflow-hidden rounded-xl">
        <g className="stroke-dunno-soft" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: rows }, (_, row) => (
            <path
              key={row}
              d={`M7 ${y(row)} h${row % 5 ? 7 : 15}`}
              opacity={row % 5 ? 0.35 : 0.8}
            />
          ))}
        </g>
        {Array.from({ length: Math.floor(rows / 5) + 1 }, (_, i) => i * 5)
          .slice(1)
          .map((row) => (
            <text
              key={row}
              x="27"
              y={y(row)}
              dominantBaseline="central"
              fontSize={label * 0.8}
              className={`${HAND} fill-dunno-soft`}
            >
              {row}
            </text>
          ))}
        {been.map((slot, row) =>
          row === 0 ? null : (
            <path
              key={row}
              d={`M${x(slot) - long / 2} ${y(row)} h${long}`}
              strokeWidth={pen}
              strokeLinecap="round"
              className="fill-none stroke-dunno-body"
            />
          )
        )}
        <g
          transform={`translate(${x(been[top] ?? 1)} ${y(top)}) scale(${Math.min(1, rise / 22)})`}
          className="fill-dunno-body stroke-dunno-ink"
          strokeWidth="2.5"
        >
          <path d="M-15 -4 C-17 -22 -8 -30 1 -30 C12 -30 17 -20 15 -4 C8 -1 -8 -1 -15 -4 Z" />
          <path
            d="M1 -34 C1 -41 9 -41 8 -48 C6 -55 -5 -53 -5 -46"
            strokeWidth="5.5"
            strokeLinecap="round"
            className="fill-none stroke-dunno-body"
          />
          <circle cx="-5" cy="-17" r="4.4" className="fill-white stroke-none" />
          <circle cx="6" cy="-17" r="4" className="fill-white stroke-none" />
          <circle
            cx="-4.4"
            cy="-18"
            r="2"
            className="fill-dunno-ink stroke-none"
          />
          <circle
            cx="6.4"
            cy="-18"
            r="2"
            className="fill-dunno-ink stroke-none"
          />
        </g>
        {line > 0 && (
          <Mark at={y(line)} width={width} label={label} isOld={top > line}>
            {top > line ? `was ${line}` : `my best ${line}`}
          </Mark>
        )}
      </svg>
    </div>
  );
}

function Mark({
  at,
  width,
  label,
  isOld,
  children,
}: {
  at: number;
  width: number;
  label: number;
  isOld: boolean;
  children: string;
}) {
  const wide = children.length * label * 0.43 + 14;
  const above = at > label * 1.8 ? -label * 1.25 : 5;
  return (
    <g>
      <path
        d={`M0 ${at} C${width * 0.3} ${at - 4} ${width * 0.6} ${at + 4} ${width} ${at - 1}`}
        strokeWidth="3.5"
        strokeDasharray="10 8"
        className="fill-none stroke-dunno-ink"
      />
      <g transform={`translate(${width - wide - 5} ${at + above})`}>
        <rect
          width={wide}
          height={label * 1.15}
          rx="5"
          strokeWidth="2.5"
          className={`stroke-dunno-ink ${isOld ? "fill-dunno-page" : "fill-dunno-sun"}`}
        />
        <text
          x={wide / 2}
          y={label * 0.6}
          fontSize={label}
          textAnchor="middle"
          dominantBaseline="central"
          className={`${HAND} fill-dunno-ink`}
        >
          {children}
        </text>
      </g>
    </g>
  );
}
