import type { ReactNode } from "react";
import { TickIcon } from "../icons";
import { DISPLAY } from "../look";
import Panel from "./Panel";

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
      className={`${DISPLAY} relative isolate flex h-9 w-fit items-center gap-2 px-3.5 text-base font-medium whitespace-nowrap text-dunno-ink sm:h-11 sm:gap-2.5 sm:px-4.5 sm:text-xl ${className}`}
    >
      <Panel
        fill={is === "now" ? "bg-dunno-sun" : "bg-dunno-page"}
        line={is === "now" ? "none" : "soft"}
        round="full"
      />
      {step && <span className="font-semibold">{step}</span>}
      {icon}
      {children}
      {is === "done" && hasTick && <TickIcon className="size-5 sm:size-6" />}
    </span>
  );
}
