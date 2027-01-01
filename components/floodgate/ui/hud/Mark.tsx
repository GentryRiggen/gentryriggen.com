import type { ReactNode } from "react";
import { MARKS, PersonIcon } from "./kit/icons";
import { GLASS } from "./kit/look";

/**
 * wake: water (or lava) has to come here; the ring fills as it does. dry: it
 * mustn't. this: a thing to be carried off. here: where that has to get to.
 * wish: somebody from the town asks for it.
 */
export type MarkLook = "wake" | "dry" | "this" | "here" | "wish";
export type Wet = "water" | "lava";

interface MarkProps {
  look: MarkLook;
  of: Wet;
  icon: ReactNode;
  /** A drop or a flame at its rim: what has to come here. */
  hasBadge?: boolean;
  /** The drawing is that drop or flame. */
  isWater?: boolean;
  /** Small on a phone: heavier lines. */
  isSmall?: boolean;
  className?: string;
}

const RUN: Record<Wet, string> = { water: "#7cc4dc", lava: "#f2913d" };
const NO = "#ff7a5c";
const ALL = 2 * Math.PI * 17;

/**
 * One round sign for a place, the same on the board and on a picture of it. A
 * child who can't read tells them apart by shape: a sign that says no has the
 * bar across it that every such sign in the street has.
 */
export default function Mark({
  look,
  of,
  icon,
  hasBadge = false,
  isWater = false,
  isSmall = false,
  className = "",
}: MarkProps) {
  // The drawing is the water itself: it has its colour.
  const isWet = look === "dry" || isWater;
  const wide = isSmall ? 3.5 : 2.5;
  const ring = { cx: 20, cy: 20, r: 17, fill: "none", strokeWidth: wide };
  return (
    <span
      data-look={look}
      className={`relative grid place-items-center rounded-full ${look === "this" ? "bg-[#f4eee0] text-[#15181a] shadow-[0_1px_5px_rgba(8,10,12,.45)]" : GLASS} ${className}`}
    >
      <span
        className={`grid size-[62%] place-items-center [&>svg]:size-full ${isSmall ? "[&>svg]:stroke-[3]" : "[&>svg]:stroke-[2.3]"} ${look === "here" ? "opacity-80" : ""} ${isWet ? `[&>svg]:fill-current ${of === "lava" ? "text-[#f2913d]" : "text-[#7cc4dc]"}` : ""}`}
      >
        {icon}
      </span>
      <svg
        viewBox="0 0 40 40"
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90"
      >
        {look === "dry" && (
          // Turned with the ring, so this falls from the left to the right.
          <>
            <path
              d="M32 8L8 32"
              stroke="#15181a"
              strokeOpacity=".75"
              strokeWidth={wide + 3}
            />
            <path d="M32 8L8 32" stroke={NO} strokeWidth={wide + 0.5} />
          </>
        )}
        {look !== "this" && (
          <circle
            {...ring}
            stroke={look === "dry" ? NO : look === "wake" ? RUN[of] : "#f4eee0"}
            strokeOpacity={look === "wake" ? 0.5 : look === "wish" ? 0.75 : 1}
            strokeDasharray={look === "here" ? "5.1 3.8" : undefined}
          />
        )}
        {look !== "this" && (
          <circle
            data-ring
            {...ring}
            stroke={look === "dry" ? "#f4eee0" : RUN[of]}
            strokeDasharray={ALL}
            strokeDashoffset={ALL}
          />
        )}
      </svg>
      {look === "wish" && (
        <span className="absolute -right-[16%] -bottom-[10%] grid size-[50%] place-items-center rounded-full bg-[#f4eee0] text-[#15181a] shadow-[0_0_0_2px_rgba(12,14,16,.75)]">
          <PersonIcon className="size-[72%]" />
        </span>
      )}
      {hasBadge && look === "wake" && (
        <svg
          viewBox="0 0 32 32"
          aria-hidden="true"
          fill={RUN[of]}
          stroke="#15181a"
          strokeWidth="3"
          strokeLinejoin="round"
          className="absolute -right-[14%] -bottom-[8%] size-[52%]"
        >
          {MARKS[of === "lava" ? "flame" : "drop"]}
        </svg>
      )}
    </span>
  );
}
