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
