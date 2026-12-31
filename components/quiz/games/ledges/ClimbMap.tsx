"use client";

import type { Run } from "@/lib/quiz/games/ledges/run";
import Panel from "../../ink/Panel";
import { useSize } from "../../ink/useSize";
import { DISPLAY } from "../../look";

/**
 * The whole wall, small: where they went this time, and the line. It is exactly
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
      <Panel />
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
              className={`${DISPLAY} fill-dunno-soft`}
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
        >
          <circle
            cy="-18"
            r="14"
            className="fill-dunno-body stroke-dunno-page"
            strokeWidth="3"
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
  const wide = children.length * label * 0.47 + 18;
  const above = at > label * 1.8 ? -label * 1.25 : 5;
  return (
    <g>
      <path
        d={`M0 ${at} H${width}`}
        strokeWidth="2.5"
        strokeDasharray="7 6"
        className="fill-none stroke-dunno-ink"
      />
      <g transform={`translate(${width - wide - 5} ${at + above})`}>
        <rect
          width={wide}
          height={label * 1.15}
          rx={label * 0.575}
          className={isOld ? "fill-dunno-shade" : "fill-dunno-sun"}
        />
        <text
          x={wide / 2}
          y={label * 0.6}
          fontSize={label * 0.78}
          textAnchor="middle"
          dominantBaseline="central"
          className={`${DISPLAY} fill-dunno-ink`}
        >
          {children}
        </text>
      </g>
    </g>
  );
}
