import { DISPLAY } from "../styles";

interface CardBackProps {
  cost: number;
  className?: string;
}

/** A cloaked enemy mech: hazard stripes, a question mark and its cost. */
export default function CardBack({ cost, className = "" }: CardBackProps) {
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-[#b91c1c] bg-[repeating-linear-gradient(45deg,#2a3440_0_9px,#1f2731_9px_18px)] ${className}`}
    >
      <span
        className={`${DISPLAY} text-3xl leading-none font-bold text-[#7dd3fc]/80`}
      >
        ?
      </span>
      <span
        className={`${DISPLAY} mt-1 rounded-md bg-[#1a2028] px-1.5 text-sm font-bold text-[#ffc145]`}
      >
        ⚡{cost}
      </span>
    </div>
  );
}
