const line = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** Up the wall: a blot on his way from one ledge to the next. */
export function LedgeIcon({ className }: { className?: string }) {
  return (
    <svg {...line} className={className}>
      <path d="M2 21.4h10.4M14.6 13.6h7.6" strokeWidth="3" />
      <circle cx="7.2" cy="15.4" r="4.1" fill="currentColor" stroke="none" />
      <path d="M7.4 9.4c-.1-1.7 1.9-1.9 1.9-3.8a2.1 2.1 0 0 0-4.1-.7" />
      <path d="M14.4 8.4L18.4 4.4L22.2 8.4M18.4 4.8V9.6" strokeWidth="2.2" />
    </svg>
  );
}

const SPEAKER = "M4 9.5v5h3.6L12.5 19V5L7.6 9.5z";

export function SoundIcon({ className }: { className?: string }) {
  return (
    <svg {...line} className={className}>
      <path d={SPEAKER} fill="currentColor" />
      <path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  );
}

export function NoSoundIcon({ className }: { className?: string }) {
  return (
    <svg {...line} className={className}>
      <path d={SPEAKER} />
      <path d="M16.4 9.4l5 5.2M21.4 9.4l-5 5.2" />
    </svg>
  );
}
