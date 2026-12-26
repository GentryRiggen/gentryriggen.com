/** The field-kit look: notebook paper, ink outlines, a ranger's green. */
import type { ReactNode } from "react";
import type { BugId } from "@/lib/bug-safari/bugs";
import { thumbUrl } from "@/lib/bug-safari/art";
import Icon, { type IconId } from "./icons";

export const PAPER = "bs-sheet text-[#26331f] dark:text-[#26331f]";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400";

const TONES = {
  sun: "bg-[#e8642c] text-[#fff8e4] [text-shadow:0_2px_0_rgba(90,30,5,0.45)]",
  leaf: "bg-[#4c7d3a] text-[#fff8e4]",
  paper: "bg-[#fbf3dc] text-[#26331f]",
  sand: "bg-[#e6d29a] text-[#26331f]",
  berry: "bg-[#cf4257] text-[#fff8e4]",
} as const;
export type Tone = keyof typeof TONES;

interface PushProps {
  label: string;
  onClick: () => void;
  icon?: IconId;
  tone?: Tone;
  /** Only the icon; the label is still read by screen readers. */
  isIconOnly?: boolean;
  size?: "md" | "lg";
  isOn?: boolean;
  className?: string;
  testId?: string;
}

export function Push({
  label,
  onClick,
  icon,
  tone = "paper",
  isIconOnly = false,
  size = "md",
  isOn,
  className = "",
  testId,
}: PushProps) {
  const shape = isIconOnly
    ? "size-16 justify-center rounded-[46%_54%_50%_50%/52%_48%_54%_46%]"
    : size === "lg"
      ? "min-h-[4.5rem] justify-center gap-3 rounded-[22px_16px_24px_14px] px-9 text-[2.1rem] tracking-wide"
      : "min-h-16 justify-center gap-2 rounded-[18px_13px_20px_12px] px-5 text-2xl";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isIconOnly ? label : undefined}
      aria-pressed={isOn}
      data-testid={testId}
      className={`pointer-events-auto flex shrink-0 cursor-pointer items-center border-[3px] border-[#26331f] shadow-[0_5px_0_#26331f] transition-[transform,box-shadow] duration-75 active:translate-y-[4px] active:shadow-[0_1px_0_#26331f] ${isIconOnly ? "" : "bs-display"} ${TONES[tone]} ${shape} ${FOCUS} ${
        isOn ? "ring-4 ring-[#f2b632]" : ""
      } ${className}`}
    >
      {icon && (
        <Icon id={icon} className={size === "lg" ? "size-9" : "size-8"} />
      )}
      {!isIconOnly && <span>{label}</span>}
    </button>
  );
}

interface BugPictureProps {
  id: BugId;
  /** Not met yet: only its shadow. */
  isShadow?: boolean;
  className?: string;
}

export function BugPicture({
  id,
  isShadow = false,
  className = "",
}: BugPictureProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={thumbUrl(id)}
      alt=""
      draggable={false}
      className={`pointer-events-none object-contain ${
        isShadow ? "opacity-35 brightness-0" : ""
      } ${className}`}
    />
  );
}

export function Stars({
  count,
  className = "size-6",
}: {
  count: number;
  className?: string;
}) {
  return (
    <span className="flex" role="img" aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Icon
          key={i}
          id="star"
          className={`${className} ${i < count ? "text-[#e8962a]" : "text-[#d8c897]"}`}
        />
      ))}
    </span>
  );
}

/** What the game is saying, written down; a tap says it again. */
export function Caption({
  text,
  onRepeat,
  className = "",
}: {
  text: string;
  onRepeat: () => void;
  className?: string;
}) {
  if (!text) return null;
  return (
    <button
      type="button"
      onClick={onRepeat}
      data-testid="caption"
      className={`bs-pop pointer-events-auto flex max-w-xl -rotate-[0.6deg] cursor-pointer items-center gap-3 rounded-[14px_20px_12px_22px] border-[3px] border-[#26331f] px-5 py-2.5 text-left text-[1.35rem] leading-tight shadow-[3px_5px_0_rgba(38,51,31,0.55)] sm:text-[1.6rem] short:py-1.5 short:text-xl ${PAPER} ${FOCUS} ${className}`}
    >
      <Icon id="speaker" className="size-7 text-[#e8642c]" />
      <span aria-live="polite">{text}</span>
    </button>
  );
}

export function Confetti() {
  const colors = [
    "bg-[#ffc83a]",
    "bg-[#ef5b74]",
    "bg-[#5fae3a]",
    "bg-[#4aa8e0]",
    "bg-white",
  ];
  const lefts = [
    "left-[4%]",
    "left-[12%]",
    "left-[20%]",
    "left-[29%]",
    "left-[37%]",
    "left-[45%]",
    "left-[54%]",
    "left-[62%]",
    "left-[70%]",
    "left-[79%]",
    "left-[87%]",
    "left-[95%]",
  ];
  const waits = [
    "[animation-delay:0ms]",
    "[animation-delay:900ms]",
    "[animation-delay:350ms]",
    "[animation-delay:1400ms]",
    "[animation-delay:120ms]",
    "[animation-delay:700ms]",
    "[animation-delay:1150ms]",
    "[animation-delay:240ms]",
    "[animation-delay:1650ms]",
    "[animation-delay:520ms]",
    "[animation-delay:1000ms]",
  ];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
    >
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className={`bs-fall absolute -top-6 h-5 w-3 rounded-sm ${lefts[(i * 5) % 12]} ${colors[i % 5]} ${waits[(i * 7) % 11]}`}
        />
      ))}
    </div>
  );
}

/** Text over the world, readable on any background. */
export function Plaque({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-full px-5 py-2 font-semibold shadow-[0_4px_14px_rgba(30,40,10,0.25)] ${PAPER} ${className}`}
    >
      {children}
    </div>
  );
}
