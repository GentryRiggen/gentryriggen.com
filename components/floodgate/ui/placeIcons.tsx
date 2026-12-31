import type { ReactNode } from "react";
import type { FindId, Goal } from "@/lib/floodgate/types";
import { Drawing, PAINT } from "./toolIcons";

const { white: W, amber: A, ink: K } = PAINT;

/** What is thirsty, in one colour so the water behind it can rise. */
const GOALS: Record<Goal["drawn"], ReactNode> = {
  wheel: (
    <>
      <circle cx="24" cy="24" r="13" stroke={W} strokeWidth="3.6" />
      <path
        d="M24 6v36M6 24h36M11.300 11.300l25.400 25.400M36.700 11.300L11.300 36.700"
        stroke={W}
        strokeWidth="3"
      />
      <circle cx="24" cy="24" r="4" fill={W} />
    </>
  ),
  fountain: (
    <>
      <path d="M8 32h32c-1 5-6 7-10 7H18c-4 0-9-2-10-7z" fill={W} />
      <path
        d="M24 32V12M24 14c-3-7-12-4-12 5M24 14c3-7 12-4 12 5"
        stroke={W}
        strokeWidth="3.4"
      />
      <path d="M17 43h14" stroke={W} strokeWidth="3.600" />
    </>
  ),
  pond: (
    <>
      <ellipse
        cx="25"
        cy="33"
        rx="17"
        ry="7.500"
        stroke={W}
        strokeWidth="3.400"
      />
      <path d="M13 30V9M19 28V15" stroke={W} strokeWidth="2.800" />
      <path d="M13 9v8M19 15v6" stroke={W} strokeWidth="5.600" />
      <path d="M22 34h9" stroke={W} strokeWidth="2.800" />
    </>
  ),
  field: (
    <>
      <path d="M24 42V14M12 42V22M36 42V22" stroke={W} strokeWidth="3" />
      <path
        d="M24 15c-4-3-4-7 0-10 4 3 4 7 0 10zM24 25c-5 0-7-3-7-7 5 0 7 3 7 7zM24 25c5 0 7-3 7-7-5 0-7 3-7 7zM12 23c-3-3-3-6 0-9 3 3 3 6 0 9zM36 23c-3-3-3-6 0-9 3 3 3 6 0 9z"
        fill={W}
      />
      <path d="M6 42h36" stroke={W} strokeWidth="3.400" />
    </>
  ),
  oasis: (
    <>
      <path d="M22 41c0-10 1-17 5-23" stroke={W} strokeWidth="4" />
      <path
        d="M27 18c-6-7-14-5-18 1 6-2 12-2 18-1zM27 18C24 9 17 6 11 8c6 2 12 5 16 10zM27 18c1-9 8-12 14-9-6 1-10 4-14 9zM27 18c7-4 14-1 16 5-5-4-10-5-16-5z"
        fill={W}
        stroke={W}
        strokeWidth="1.400"
      />
      <path d="M10 42h28" stroke={W} strokeWidth="3.400" />
    </>
  ),
  moat: (
    <>
      <path d="M9 34V15h5v4h4v-4h4v-6h5v6h4v4h4v-4h4v19z" fill={W} />
      <path d="M20 34v-5c0-5 8-5 8 0v5z" fill={K} />
      <path
        d="M5 40c4-3 7-3 10 0s6 3 9 0 6-3 9 0 6 3 10 0"
        stroke={W}
        strokeWidth="3"
      />
    </>
  ),
  lamp: (
    <>
      <path d="M19 19h11l4 23H15z" fill={W} />
      <path
        d="M17 18h15M19 10h11v7H19zM18 10l6.500-6 6.500 6z"
        fill={W}
        stroke={W}
        strokeWidth="1.600"
      />
      <path
        d="M12 12L3 9M12 16l-8 3M37 12l8-3M37 16l8 3"
        stroke={W}
        strokeWidth="2.800"
      />
      <path
        d="M18.500 26h12M17.500 34h14"
        stroke={K}
        strokeWidth="2.800"
        strokeLinecap="butt"
      />
    </>
  ),
  steps: <path d="M5 41V32h10v-8h10v-8h10V8h8v33z" fill={W} />,
  rockpool: (
    <>
      <path
        d="M24 12l3.800 8 8.700 1.100-6.400 6 1.600 8.700L24 31.500l-7.700 4.300 1.600-8.700-6.400-6 8.700-1.100z"
        fill={W}
        stroke={W}
        strokeWidth="4"
      />
      <circle cx="24" cy="25" r="2" fill={K} />
      <path d="M6 43h36" stroke={W} strokeWidth="3" />
    </>
  ),
};

export function GoalIcon({
  drawn,
  className,
}: {
  drawn: Goal["drawn"];
  className?: string;
}) {
  return <Drawing className={className}>{GOALS[drawn]}</Drawing>;
}

/**
 * The buried things as cut-out shapes: `currentColor` is the shape, and the
 * holes show what is behind, so one drawing does for hidden and for found.
 */
const FINDS: Record<FindId, ReactNode> = {
  trex: (
    <path d="M5 13C9 6 19 4 28 8c8 1 14 5 16 11l-1 6h-3l-1.500 4-2-4h-3L32 29l-2-4h-3l-1.500 4-2-4h-3l-2 5h17l2-4 2 4 4 .500-2 6-21 3.500c-7 0-12-3-14-9C4 27 3 19 5 13zm13-1.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM36 14.500a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z" />
  ),
  minecart: (
    <path d="M3 14h5l1 3h30l1-3h5v4h-3l-4 16h-4.500a5 5 0 1 1-9 0h-3a5 5 0 1 1-9 0H10L6 18H3zM14 13l5-6 5 3 5-4 5 7zM2 41h44v3H2z" />
  ),
  mammoth: (
    <path d="M12 42V32C8 30 6 26 7 20 8 12 14 6 21 6c5 0 7 3 9 5 8 0 14 6 14 15v16h-7v-9c-4 2-9 2-13 0v9h-6v-9c-2 5-1 9-5 10-6 2-10-2-10-7h4c0 3 2 4 4 3 1 0 1 1 1 3zM15 15a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM8 24c-1 6 4 10 11 7-4 0-7-2-8-7z" />
  ),
  pharaoh: (
    <path d="M24 2c10 0 15 7 15 17l4 18H32l-3-5v-4c3-2 4-6 4-10 0-6-4-9-9-9s-9 3-9 9c0 4 1 8 4 10v4l-3 5H5l4-18C9 9 14 2 24 2zm-5 15h4v3h-4zm6 0h4v3h-4zm-4 7h6v2h-6zM21 33h6v10h-6z" />
  ),
  pot: (
    <path d="M17 4h14v4h-3v4c9 3 14 9 14 16 0 9-7 16-13 17H19C13 44 6 37 6 28c0-7 5-13 14-16V8h-3zM8 26l4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4v-3H8zm2 9h28v-2H10z" />
  ),
  rocket: (
    <path d="M24 1c7 6 10 13 10 21v6l8 7v8l-10-4H16L6 43v-8l8-7v-6c0-8 3-15 10-21zm0 13a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM20 41h8l-4 6z" />
  ),
  submarine: (
    <path d="M22 7h4V3h6v3h-3v7h4l1 5c7 1 11 5 11 11 0 7-6 11-14 11H17c-4 0-7-2-9-4l-5 5V19l5 5c2-3 5-5 9-6h3l1-5h1zm-4 18a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zm10 0a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zm9.500 1a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z" />
  ),
  stonehead: (
    <path d="M15 3h18c3 0 5 4 5 9l-1 14 1 10c0 6-5 10-14 10S10 42 10 36l1-10-1-14c0-5 2-9 5-9zm-2 11v4h8v-4zm14 0v4h8v-4zm-5 3l-3 12h10l-3-12zm-5 17v3h14v-3zM6 17h3v12H6zM39 17h3v12h-3z" />
  ),
  treasure: (
    <path d="M12 9h24c5 0 8 4 8 10v2H27v-2h-6v2H4v-2C4 13 7 9 12 9zM4 24h17v5h6v-5h17v17H4zM23 21.500h2v5h-2zM14 9.500V20h2.500V9.500zM31.500 9.500V20H34V9.500zM14 24.500V41h2.500V24.500zM31.500 24.500V41H34V24.500z" />
  ),
  anchor: (
    <path d="M24 2a6 6 0 0 1 3 11v3h8v5h-8v18c5-1 9-4 10-8l-4 1 7-11 6 11-4-1c-2 9-9 14-18 15C15 45 8 40 6 31l-4 1L8 21l7 11-4-1c1 4 5 7 10 8V21h-8v-5h8v-3a6 6 0 0 1 3-11zm0 4a2.200 2.200 0 1 0 0 4.400A2.200 2.200 0 0 0 24 6z" />
  ),
  whale: (
    <path d="M2 23c0-8 8-13 17-13 10 0 15 5 18 10 2 2 4 1 4-2-3-1-5-4-5-8 3 0 5 1 6 3 1-2 3-3 5-3 0 5-1 8-3 9 1 11-7 19-20 19C11 38 2 32 2 23zm9-4a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM4 27c6 3 13 3 19 1-3 4-13 6-19-1zM27 17l-1 9 2.500 0 1-8zm5 3l-1 7h2.500l.700-5.500z" />
  ),
  bottle: (
    <path d="M20 1h8v5h-1v8c5 2 8 6 8 11v18c0 2-2 4-4 4H17c-2 0-4-2-4-4V25c0-5 3-9 8-11V6h-1zm-4 26v14h16V27zm3 2h10v8a3 3 0 0 1-3 3h-7zm2 3v1.800h6V32zm0 3.500v1.800h4v-1.800z" />
  ),
};

export function FindIcon({
  id,
  className = "size-9",
}: {
  id: FindId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
    >
      {FINDS[id]}
    </svg>
  );
}

/** A row of ground with the water standing against a wall. */
export function DamIcon({ className }: { className?: string }) {
  return (
    <Drawing className={className}>
      <path d="M2 16c4-3 6-3 9 0s6 3 9 0v25H2z" fill={PAINT.water} />
      <path d="M20 11h8l6 30H17z" fill={W} />
      <path
        d="M21 19h9M20 27h12M19 35h14"
        stroke={K}
        strokeOpacity=".3"
        strokeWidth="2.400"
      />
      <path d="M36 41v-8l5-5 5 5v8z" fill={A} />
      <path d="M2 43h44" stroke={W} strokeWidth="3" />
    </Drawing>
  );
}
