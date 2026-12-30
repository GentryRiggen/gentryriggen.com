import type { ReactNode } from "react";
import { TickIcon } from "../icons";
import { DISPLAY } from "../look";
import Drawn from "./Drawn";

interface StepTagProps {
  /** Which of the steps of this question. Left out, there is only the one. */
  step?: number;
  icon: ReactNode;
  children: ReactNode;
  /** It is what to do now, or it has been done. */
  is: "now" | "done";
  /** Left out when it isn't one of the steps. */
  hasTick?: boolean;
  className?: string;
}

/**
 * Read, listen, talk: a number, a picture and a word. It sits on the top edge of
 * what it is about.
 */
export default function StepTag({
  step,
  icon,
  children,
  is,
  hasTick = true,
  className = "",
}: StepTagProps) {
  return (
    <span
      className={`${DISPLAY} relative isolate flex h-9 w-fit items-center gap-2 pr-4 pl-3 text-base font-extrabold whitespace-nowrap text-dunno-ink sm:h-11 sm:gap-2.5 sm:text-[1.35rem] ${className}`}
    >
      <Drawn
        fill={is === "now" ? "fill-dunno-sun" : "fill-dunno-page"}
        corner={15}
        wobble={1.4}
      />
      {step && <span>{step}</span>}
      {icon}
      {children}
      {is === "done" && hasTick && <TickIcon className="size-5 sm:size-6" />}
    </span>
  );
}
