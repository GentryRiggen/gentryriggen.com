/** Simple round-lined icons, all on a 24 grid. */
import type { ReactNode } from "react";

const PATHS = {
  back: <path d="M14.5 5 8 12l6.5 7" />,
  /** Apple's Share: a box with an arrow going up. */
  share: <path d="M8.5 9.5H6v11h12v-11h-2.5M12 15V3.5M8.5 7 12 3.5 15.5 7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
      <path d="M12 6.5v13" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </>
  ),
  music: (
    <>
      <path d="M9 17.5V6l10-2v11.5" />
      <circle cx="6.5" cy="17.5" r="2.5" fill="currentColor" />
      <circle cx="16.5" cy="15.5" r="2.5" fill="currentColor" />
    </>
  ),
  legs: (
    <>
      <ellipse cx="12" cy="12" rx="3.2" ry="6" fill="currentColor" />
      <path d="M9 9 4.5 6.5 3 8M9 12H3.5M9 15l-4.5 2.5L3 16M15 9l4.5-2.5L21 8M15 12h5.5M15 15l4.5 2.5L21 16" />
    </>
  ),
  move: <path d="M3.5 8.5h9M2.5 12h7M3.5 15.5h9M14.5 6.5 20 12l-5.5 5.5" />,
  size: (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
      <path d="M6.5 8v3.5M10.2 8v5M13.8 8v3.5M17.5 8v5" />
    </>
  ),
  outside: (
    <>
      <path d="M12 21v-7" />
      <path
        d="M12 3a5.5 5.5 0 0 0-5 7.8A4 4 0 0 0 8.5 15h7a4 4 0 0 0 1.5-4.2A5.5 5.5 0 0 0 12 3Z"
        fill="currentColor"
      />
    </>
  ),
  look: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  free: (
    <>
      <path d="M12 9v11" />
      <path
        d="M12 11C10 5.5 5 4 3 5.5c0 4 2 6.5 5 7-2 .5-3 2.5-2 5 2.5.5 5-1.5 6-4.5 1 3 3.5 5 6 4.5 1-2.5 0-4.5-2-5 3-.5 5-3 5-7-2-1.5-7 0-9 5.5Z"
        fill="currentColor"
      />
    </>
  ),
  lock: (
    <>
      <rect
        x="5"
        y="10.5"
        width="14"
        height="10"
        rx="2.5"
        fill="currentColor"
      />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  star: (
    <path
      d="m12 2.8 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1L7.5 14 2.8 9.5l6.4-.8Z"
      fill="currentColor"
    />
  ),
  heart: (
    <path
      d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.2-8.5 11.2-8.5 11.2Z"
      fill="currentColor"
    />
  ),
  play: <path d="M8 5.2v13.6L19 12Z" fill="currentColor" />,
  next: <path d="M9.5 5 16 12l-6.5 7" />,
  song: <path d="M3 12h2l2-5 3 11 3-14 3 11 2-3h3" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 19C4 10 9 4.5 20 4c.5 10.5-5 16-13 14Z" fill="currentColor" />
      <path d="M4 21c1.5-4 4.5-8 9-11" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconId = keyof typeof PATHS;

interface IconProps {
  id: IconId;
  className?: string;
}

export default function Icon({ id, className = "size-7" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[id]}
    </svg>
  );
}
