import type { ReactNode } from "react";
import type { Tool, ToyId } from "@/lib/floodgate/types";

/** The few paints the sign-painter had. */
export const PAINT = {
  white: "#f8f4e7",
  amber: "#efb23c",
  water: "#79c4ee",
  ink: "#0a2450",
  red: "#c8341f",
  earth: "#b7793f",
} as const;
const { white: W, amber: A, water: B, ink: K, red: R, earth: E } = PAINT;

interface IconProps {
  className?: string;
}

export const Drawing = ({
  children,
  className = "size-10",
}: IconProps & { children: ReactNode }) => (
  <svg
    viewBox="0 0 48 48"
    className={className}
    aria-hidden="true"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

/** A bathtub, a piano...: what the toy tool drops. */
const TOYS: Record<ToyId, ReactNode> = {
  duck: (
    <>
      <path
        d="M8 27c0 9 6 14 16 14s17-5 17-14c0-3-3-5-6-3-3 2-7 2-9 0 4-2 6-6 6-9A9 9 0 0 0 14 13c-1 3 0 6 1 8-4 0-7 2-7 6z"
        fill={A}
      />
      <path d="M31 13l9 1c1 3-2 5-8 5z" fill={R} />
      <circle cx="25.5" cy="12.5" r="1.9" fill={K} />
      <path d="M15 30c3 5 9 6 14 2" stroke={K} strokeWidth="2.4" />
    </>
  ),
  bathtub: (
    <>
      <path d="M12 38l-3 5M36 38l3 5" stroke={A} strokeWidth="4" />
      <path d="M5 21h38c0 11-5 18-13 18H18C10 39 5 32 5 21z" fill={W} />
      <path d="M3 21h42" stroke={W} strokeWidth="5" />
      <path d="M38 19V9c0-5-8-5-8 1" stroke={A} strokeWidth="3.4" />
      <path d="M9 26.5h30" stroke={K} strokeOpacity=".22" strokeWidth="2" />
    </>
  ),
  rowboat: (
    <>
      <path
        d="M3 22c14 5 28 5 42 0-1 10-7 16-14 16H17C10 38 4 32 3 22z"
        fill={E}
      />
      <path d="M3 22c14 5 28 5 42 0" stroke={W} strokeWidth="3.6" />
      <path d="M30 8L15 40" stroke={W} strokeWidth="3" />
      <path d="M18 33l-6 11" stroke={W} strokeWidth="6.5" />
    </>
  ),
  beachball: (
    <>
      <circle cx="24" cy="24" r="18" fill={W} />
      <path d="M20 10C8 12 5 24 8 32c5-2 11-10 12-22z" fill={R} />
      <path d="M24 10c12 0 18 9 18 14-7 2-16-3-18-14z" fill={A} />
      <path
        d="M21 15c4 11 11 14 19 17-4 8-13 12-22 9 4-7 5-16 3-26z"
        fill={B}
      />
      <circle cx="21.5" cy="11" r="3" fill={W} />
    </>
  ),
  piano: (
    <>
      <path
        d="M6 27C6 14 14 8 22 8c9 0 8 9 14 10 5 1 6 4 6 9z"
        fill={K}
        stroke={W}
        strokeWidth="2.6"
      />
      <path d="M5 27h38v6H5z" fill={W} />
      <path
        d="M11 27v3.4M16 27v3.4M21 27v3.4M28 27v3.4M33 27v3.4M38 27v3.4"
        stroke={K}
        strokeWidth="2.6"
        strokeLinecap="butt"
      />
      <path d="M10 34v9M38 34v9M24 34v9" stroke={A} strokeWidth="3.4" />
    </>
  ),
  toilet: (
    <>
      <path d="M27 5h13v18H27z" fill={W} />
      <path d="M7 22h33c0 8-5 12-11 13l2 8H17l1-8C11 33 7 29 7 22z" fill={W} />
      <path d="M5 21.5h27" stroke={A} strokeWidth="4.4" />
      <path d="M31 10h4" stroke={K} strokeWidth="2.6" />
    </>
  ),
  barrel: (
    <>
      <path d="M13 6h22c6 11 6 25 0 36H13C7 31 7 17 13 6z" fill={E} />
      <path
        d="M10 15h28M10 33h28"
        stroke={W}
        strokeWidth="3.4"
        strokeLinecap="butt"
      />
      <path
        d="M20 7v34M28 7v34"
        stroke={K}
        strokeOpacity=".35"
        strokeWidth="2"
      />
      <circle cx="24" cy="24" r="3" fill={K} />
    </>
  ),
  log: (
    <>
      <path d="M13 15h24c5 0 8 4 8 9s-3 9-8 9H13z" fill={E} />
      <ellipse cx="12" cy="24" rx="8" ry="10" fill={W} />
      <ellipse cx="12" cy="24" rx="4" ry="5.4" stroke={E} strokeWidth="2.2" />
      <path
        d="M25 20h12M28 28h10"
        stroke={K}
        strokeOpacity=".4"
        strokeWidth="2.2"
      />
      <path d="M32 15l4-7" stroke={E} strokeWidth="5" />
    </>
  ),
  canoe: (
    <>
      <path d="M37 4L13 41" stroke={A} strokeWidth="3" />
      <path d="M39 2l-5 8" stroke={A} strokeWidth="7.500" />
      <path
        d="M2 15c3 5 7 8 11 9h22c4-1 8-4 11-9 2 13-4 23-14 23H16C6 38 0 28 2 15z"
        fill={R}
      />
      <path d="M10 25h28" stroke={W} strokeWidth="3" />
    </>
  ),
  gnome: (
    <>
      <path d="M24 2c5 6 9 13 10 19H14C15 15 19 8 24 2z" fill={R} />
      <path d="M16 21h16v5c0 3-3 5-8 5s-8-2-8-5z" fill="#e9b28c" />
      <path d="M12 45c0-9 4-15 12-15s12 6 12 15z" fill={B} />
      <path
        d="M14 24c0 9 5 14 10 17 5-3 10-8 10-17-3 3-6 3-10 3s-7 0-10-3z"
        fill={W}
      />
      <circle cx="24" cy="25" r="2.6" fill={R} />
    </>
  ),
};

export function ToyIcon({ id, className }: IconProps & { id: ToyId }) {
  return <Drawing className={className}>{TOYS[id]}</Drawing>;
}

const TOOLS: Record<Exclude<Tool, "toy">, ReactNode> = {
  dig: (
    <>
      <path d="M36 5l7 7" stroke={A} strokeWidth="4.6" />
      <path d="M38.5 9.5L22 26" stroke={A} strokeWidth="4.6" />
      <path
        d="M16 19l13 13c-2 6-8 10-20 11-2 0-4-2-4-4 1-12 5-18 11-20z"
        fill={W}
      />
      <path
        d="M13 35l8.5-8.5"
        stroke={K}
        strokeOpacity=".35"
        strokeWidth="2.6"
      />
    </>
  ),
  pile: (
    <>
      <path d="M3 42c5-3 8-17 18-19 9-2 15 12 24 19z" fill={E} />
      <path
        d="M12 42c4-3 6-10 12-11 6-1 9 7 15 11z"
        fill={W}
        fillOpacity=".28"
      />
      <path
        d="M21 4l6 2-1 6-6 0zM32 11l5 2-2 5-5-2zM13 12l5 0 0 5-5 0z"
        fill={A}
        stroke={A}
        strokeWidth="1.6"
      />
      <path d="M3 42h42" stroke={W} strokeWidth="3" />
    </>
  ),
  stone: (
    <>
      <path d="M4 30h18v13H4zM25 30h19v13H25z" fill={W} />
      <path d="M12 15h21v12H12z" fill="#cfd6dc" />
      <path d="M17 4h14v8H17z" fill={W} />
      <path
        d="M8 34h7M29 34h9M16 19h8M21 7.5h4"
        stroke={K}
        strokeOpacity=".25"
        strokeWidth="2.4"
      />
    </>
  ),
  boom: (
    <>
      <path
        d="M24 1l5 12 11-7-5 12 12 4-11 6 7 11-13-3-4 11-6-10-11 7 3-13-11-4 11-5-6-11 13 3z"
        fill={A}
      />
      <path
        d="M25 13l2.500 6.500 6.500-2-3 6 5 3.500-6.500 1 1.500 6.500-5.500-3.500-4 5-.500-7-6.500-1 5-4-2.500-5.500 6 2z"
        fill={W}
      />
    </>
  ),
};

export function ToolIcon({
  tool,
  toy,
  className,
}: IconProps & { tool: Tool; toy: ToyId }) {
  return tool === "toy" ? (
    <ToyIcon id={toy} className={className} />
  ) : (
    <Drawing className={className}>{TOOLS[tool]}</Drawing>
  );
}
