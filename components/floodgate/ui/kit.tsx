import type { ReactNode } from "react";

/** The narrow capitals of an old enamel sign. */
export const DISPLAY =
  "font-[family-name:var(--font-flood-display),Impact,sans-serif] uppercase tracking-[0.04em]";
export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd36b]";

/** Fired glass on iron: the light lies along the top, the edge is dark. */
const TONES = {
  blue: "bg-[radial-gradient(130%_90%_at_28%_-12%,#3a78cf_0%,#1a4fa3_34%,#12397f_70%,#0d2c66_100%)] text-[#f8f4e7]",
  red: "bg-[radial-gradient(130%_90%_at_28%_-12%,#e8583d_0%,#c4301c_38%,#9d2012_100%)] text-[#f8f4e7]",
  white:
    "bg-[radial-gradient(130%_90%_at_28%_-12%,#ffffff_0%,#f6f1e2_45%,#ddd6c2_100%)] text-[#12397f]",
  brass:
    "bg-[linear-gradient(172deg,#ffe6a1_0%,#efb94a_34%,#d8992b_62%,#eebf5c_100%)] text-[#10254d]",
} as const;
export type Tone = keyof typeof TONES;

const RAISED =
  "shadow-[inset_0_1px_1px_rgba(255,255,255,.55),inset_0_-2px_3px_rgba(3,12,34,.4),0_3px_9px_rgba(4,12,28,.45)]";
export const enamel = (tone: Tone) => `${TONES[tone]} ${RAISED}`;

/** The painted line just inside the edge. */
export function Rim({ className = "inset-[3px]" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      // safe-area-ok: a painted line on a plate
      className={`pointer-events-none absolute rounded-[inherit] border-2 border-current opacity-85 ${className}`}
    />
  );
}

export function Screw({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute grid size-2.5 rotate-[35deg] place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f3efe2,#9c968a_60%,#5d584f)] shadow-[0_1px_1px_rgba(3,12,34,.6)] after:h-px after:w-full after:bg-[#37342e] after:content-[''] ${className}`}
    />
  );
}

/** Where a stone hit it, years ago: glass gone, iron showing, a little rust. */
export function Chip({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 30 24"
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      <path
        d="M0 0h27c2 4-3 6-7 7-1 5-5 5-8 8-3 4-8 3-12 7z"
        fill="#f8f4e7"
        opacity=".8"
      />
      <path d="M0 0h23c1 3-3 4-6 5-1 4-5 5-8 7-3 4-6 3-9 6z" fill="#8a4a26" />
      <path d="M0 0h18c0 3-3 3-5 4-1 3-4 4-6 5-3 3-5 3-7 4z" fill="#2b211d" />
    </svg>
  );
}

interface PlateProps {
  children: ReactNode;
  tone?: Tone;
  /** Screwed on: for the bigger ones. */
  hasScrews?: boolean;
  className?: string;
}

export function Plate({
  children,
  tone = "blue",
  hasScrews = false,
  className = "",
}: PlateProps) {
  return (
    <div className={`relative rounded-[10px] ${enamel(tone)} ${className}`}>
      <Rim />
      {hasScrews && (
        <>
          <Screw className="top-2.5 left-2.5" />
          <Screw className="top-2.5 right-2.5" />
          <Screw className="bottom-2.5 left-2.5" />
          <Screw className="right-2.5 bottom-2.5" />
        </>
      )}
      {children}
    </div>
  );
}

const SIZES = {
  md: "min-h-14 px-5 text-2xl",
  lg: "min-h-16 px-7 text-3xl",
  xl: "min-h-20 px-10 text-5xl short:min-h-16 short:text-4xl",
} as const;

interface PushProps {
  children: ReactNode;
  onClick: () => void;
  tone?: Tone;
  size?: keyof typeof SIZES;
  label?: string;
  testId?: string;
  className?: string;
  isFirst?: boolean;
}

/** Every plate that can be pressed: it goes in a little. */
export function Push({
  children,
  onClick,
  tone = "blue",
  size = "md",
  label,
  testId,
  className = "",
  isFirst = false,
}: PushProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      autoFocus={isFirst}
      onClick={onClick}
      className={`pointer-events-auto relative inline-flex shrink-0 touch-manipulation items-center justify-center gap-3 rounded-[10px] leading-none transition-transform duration-75 active:translate-y-0.5 active:brightness-90 ${enamel(tone)} ${SIZES[size]} ${DISPLAY} ${FOCUS} ${className}`}
    >
      <Rim />
      {children}
    </button>
  );
}

interface RoundProps {
  children: ReactNode;
  label: string;
  onClick: () => void;
  testId?: string;
  className?: string;
}

/** A small round sign with one picture on it. */
export function Round({
  children,
  label,
  onClick,
  testId,
  className = "size-14",
}: RoundProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className={`pointer-events-auto relative grid shrink-0 touch-manipulation place-items-center rounded-full transition-transform duration-75 active:scale-95 ${enamel("blue")} ${FOCUS} ${className}`}
    >
      <Rim />
      {children}
    </button>
  );
}

const STROKES = {
  back: "M29 9L14 24l15 15",
  again: "M36 14A16 16 0 1 0 40 25M37 5v10H27",
  close: "M12 12l24 24M36 12L12 36",
  next: "M19 9l15 15-15 15",
  tick: "M9 25l10 10L39 13",
} as const;

/** The few plain marks, all painted with the same brush. */
export function Mark({
  is,
  className = "size-7",
}: {
  is: keyof typeof STROKES;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d={STROKES[is]}
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
