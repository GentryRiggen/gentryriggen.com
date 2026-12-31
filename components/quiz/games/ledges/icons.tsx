const line = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** Up the wall: from one ledge to the next. */
export function LedgeIcon({ className }: { className?: string }) {
  return (
    <svg {...line} className={className}>
      <path d="M2.5 20.5h7M8.500 14.5h7M14.500 8.5h7" strokeWidth="3" />
      <circle cx="18" cy="3.5" r="2.2" fill="currentColor" stroke="none" />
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
