"use client";

import { inkPath, type Tail } from "./inkPath";
import { useSize, type Size } from "./useSize";

interface DrawnProps {
  /** A `fill-…` class. Left out, it is only an outline. */
  fill?: string;
  /** How thick the outline is. 0 is none. */
  pen?: number;
  corner?: number;
  wobble?: number;
  tail?: Tail | ((box: Size) => Tail);
  /** "dotted" isn't anybody's yet, "dashed" is still drying. */
  line?: "whole" | "dotted" | "dashed";
}

const DASHES = { whole: undefined, dotted: "2 13", dashed: "14 11" };

/**
 * The hand-drawn box behind something. Put it first in anything that is
 * `relative isolate`: it fills that, and never takes a touch.
 */
export default function Drawn({
  fill = "fill-none",
  pen = 4,
  corner = 26,
  wobble,
  tail,
  line = "whole",
}: DrawnProps) {
  const [watch, box] = useSize();
  const look = {
    className: `${fill} ${pen ? "stroke-dunno-ink" : "stroke-none"}`,
    strokeWidth: pen,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeDasharray: DASHES[line],
  };
  return (
    <span
      ref={watch}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      <svg className="absolute size-full overflow-visible">
        {box ? (
          <path
            {...look}
            d={inkPath({
              ...box,
              corner,
              pen,
              wobble,
              tail: typeof tail === "function" ? tail(box) : tail,
            })}
          />
        ) : (
          <rect {...look} width="100%" height="100%" rx={corner} />
        )}
      </svg>
    </span>
  );
}
