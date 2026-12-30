interface IconProps {
  className?: string;
}

const line = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function EyeIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M2.5 13C7 6.6 17 6.6 21.5 13C17 19 7 19 2.5 13z" />
      <circle cx="12" cy="12.8" r="3" fill="currentColor" />
      <path d="M12 5.2V2.8M5.6 7L4.2 4.8M18.4 7l1.4-2.2" />
    </svg>
  );
}

export function MouthIcon({ className }: IconProps) {
  return (
    <svg {...line} strokeWidth={2.1} className={className}>
      <path d="M2.4 11.4C6 6 9.6 6 12 8.4C14.4 6 18 6 21.6 11.4C18.8 17.8 15 20 12 20C9 20 5.2 17.8 2.4 11.4z" />
      <path d="M2.4 11.4C8.6 10.4 15.4 10.4 21.6 11.4M6.2 13.8C9.8 16.4 14.2 16.4 17.8 13.8" />
    </svg>
  );
}

/** A finger on something. */
export function TapIcon({ className }: IconProps) {
  return (
    <svg {...line} strokeWidth={2.1} className={className}>
      <path d="M9 13.4V5.8a1.8 1.8 0 0 1 3.6 0v5l4.7 1.1c1.4.4 2.1 1.4 1.9 2.8l-.7 4c-.3 1.6-1.3 2.4-2.9 2.4h-3.4c-1.2 0-2-.4-2.7-1.3l-4-5.3c-1-1.5 1-3 2.2-1.9z" />
      <path d="M5.4 7.6a5.6 5.6 0 0 1 10.7-2.6" />
    </svg>
  );
}

/** The way on. */
export function GoIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 12.4C9 11.6 14 12.4 19.4 12M13.4 5.8L19.6 12L13.6 18.4" />
    </svg>
  );
}

export function EarIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M6.5 9a5.5 5.5 0 0 1 11 0c0 4-3.6 4.4-3.6 8a3.4 3.4 0 0 1-6.2 1.9" />
      <path d="M9.6 9.4a2.4 2.4 0 0 1 4.8 0c0 1.7-2 1.9-2 3.7" />
    </svg>
  );
}

export function SpeakerIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z" fill="currentColor" />
      <path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  );
}

export function MicIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <rect
        x="8.8"
        y="2.8"
        width="6.4"
        height="11.4"
        rx="3.2"
        fill="currentColor"
      />
      <path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3.2" />
    </svg>
  );
}

export function KeyboardIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <rect x="2.5" y="6" width="19" height="12.5" rx="2.5" />
      <path d="M6.5 10h.01M10.2 10h.01M13.8 10h.01M17.5 10h.01M8 14.5h8" />
    </svg>
  );
}

export function SwapIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 9h13l-3.6-3.8M20 15H7l3.6 3.8" />
    </svg>
  );
}

export function AgainIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.6 3.4v4.2h-4.2" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function NextIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M9.5 5.5L16 12l-6.5 6.5" />
    </svg>
  );
}

export function TickIcon({ className }: IconProps) {
  return (
    <svg {...line} strokeWidth={3.4} className={className}>
      <path d="M5 12.8l4.6 4.6L19.4 7" />
    </svg>
  );
}

export function BackIcon({ className }: IconProps) {
  return (
    <svg {...line} className={className}>
      <path d="M9 6H20v12H9L3.6 12zM12 9.8l4.4 4.4M16.4 9.8L12 14.2" />
    </svg>
  );
}
