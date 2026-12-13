import { DOCTRINE_NAMES } from "@/lib/hardpoint/battle/cards";
import type { Doctrine } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";

/** Each doctrine's colour: a dark chip with a bright word. */
export const DOCTRINE_TONE: Readonly<Record<Doctrine, string>> = {
  assault: "border-[#f97316]/70 bg-[#2a1608] text-[#fdba74]",
  shadow: "border-[#a78bfa]/70 bg-[#1b1430] text-[#c4b5fd]",
  siege: "border-[#4ade80]/70 bg-[#0d2416] text-[#86efac]",
  neutral: "border-[#94a3b8]/60 bg-[#1a232d] text-[#cbd5e1]",
};

interface DoctrineChipProps {
  doctrine: Doctrine;
  size?: "small" | "normal";
  className?: string;
}

/** A doctrine's name in its colour. */
export default function DoctrineChip({
  doctrine,
  size = "normal",
  className = "",
}: DoctrineChipProps) {
  return (
    <span
      data-testid={`hp-doctrine-${doctrine}`}
      className={`${DISPLAY} inline-flex items-center rounded-md border font-bold tracking-wide uppercase ${
        size === "small"
          ? "px-1 text-[10px] leading-tight"
          : "px-1.5 py-0.5 text-xs leading-tight"
      } ${DOCTRINE_TONE[doctrine]} ${className}`}
    >
      {DOCTRINE_NAMES[doctrine]}
    </span>
  );
}
