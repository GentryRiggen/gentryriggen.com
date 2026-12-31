import type { ReactNode } from "react";

export const DISPLAY =
  "font-[family-name:var(--font-tide-display),Georgia,serif]";
export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1a7fd0]";
/** What lies over the driving: smoked glass, so the sea bed shows round it. */
export const GLASS =
  "border-2 border-[#fff3dc]/40 bg-[#0c2b34]/85 text-[#fff3dc] shadow-[0_3px_14px_rgba(6,20,26,.35)]";
/** A sheet of the poster. */
export const PAPER = "bg-[#fff3dc] text-[#12343b]";

const TONES = {
  sun: "bg-[#f2571a] text-white",
  sea: "bg-[#0b8f8a] text-white",
  gold: "bg-[#ffb52e] text-[#12343b]",
  cream: "bg-[#fffaf0] text-[#12343b]",
} as const;
export type Tone = keyof typeof TONES;

interface PushProps {
  children: ReactNode;
  onClick: () => void;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  label?: string;
  testId?: string;
  className?: string;
  isOff?: boolean;
  isFirst?: boolean;
}

/** Every button: a thick edge that goes down when it is pressed. */
export function Push({
  children,
  onClick,
  tone = "cream",
  size = "md",
  label,
  testId,
  className = "",
  isOff = false,
  isFirst = false,
}: PushProps) {
  const sizes = {
    sm: "min-h-12 px-4 text-lg",
    md: "min-h-14 px-5 text-xl",
    lg: "min-h-[4.5rem] px-7 text-3xl short:min-h-14 short:text-2xl",
  };
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={isOff || undefined}
      data-testid={testId}
      autoFocus={isFirst}
      onClick={onClick}
      className={`pointer-events-auto inline-flex touch-manipulation items-center justify-center gap-2.5 rounded-2xl border-4 border-[#12343b] font-bold shadow-[0_5px_0_#12343b] transition-transform duration-75 active:translate-y-[5px] active:shadow-none ${sizes[size]} ${isOff ? "bg-[#d9ccb0] text-[#5b6f73]" : TONES[tone]} ${size === "lg" ? `${DISPLAY} font-normal` : ""} ${FOCUS} ${className}`}
    >
      {children}
    </button>
  );
}

export function Pearl({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="10"
        fill="#fdf4ea"
        stroke="#12343b"
        strokeWidth="2.4"
      />
      <path
        d="M5.5 14a7 7 0 0 0 12 2.5"
        fill="none"
        stroke="#e9b9b0"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="9" cy="8.6" r="2.3" fill="#fff" />
    </svg>
  );
}

const STAR =
  "M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7l-6.4 3.5L7 14.1l-5.3-5 7.2-.9z";
export function Star({
  isOn,
  className = "size-7",
}: {
  isOn: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d={STAR}
        fill={isOn ? "#ffb52e" : "#e4d7b8"}
        stroke="#12343b"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} isOn={i <= n} className={className} />
      ))}
    </span>
  );
}

/** A race number. */
export function Roundel({
  n,
  isDone = false,
  className = "size-14 text-3xl",
}: {
  n: number;
  isDone?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full border-[5px] ${isDone ? "border-[#0b8f8a]" : "border-[#f2571a]"} bg-[#fffaf0] text-[#12343b] outline outline-[3px] outline-[#12343b] ${DISPLAY} ${className}`}
    >
      {n}
    </span>
  );
}

/** Three stripes, the game's own mark. */
export function Stripes({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex flex-col gap-1 ${className}`}>
      <i className="block h-1.5 bg-[#f2571a]" />
      <i className="block h-1.5 bg-[#ffb52e]" />
      <i className="block h-1.5 bg-[#0b8f8a]" />
    </span>
  );
}

/** A big closing cross, the same place on every sheet. */
export function Close({
  onClick,
  testId,
}: {
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      aria-label="Close"
      data-testid={testId}
      onClick={onClick}
      className={`grid size-14 shrink-0 touch-manipulation place-items-center rounded-full border-4 border-[#12343b] bg-[#fffaf0] text-[#12343b] active:scale-95 ${FOCUS}`}
    >
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
        <path
          d="M5 5l14 14M19 5L5 19"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
