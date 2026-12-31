import type { ComponentProps, ReactNode } from "react";
import { SLAB } from "../look";
import Panel from "./Panel";

type ButtonProps = Omit<ComponentProps<"button">, "type">;

const ROW = "relative isolate flex items-center justify-center leading-tight";

/** The way on, in their color: one on a screen. Not yet, it is only grey. */
export function GoButton({ children, className = "", ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type="button"
      className={`${SLAB} ${ROW} min-h-18 gap-3 px-7 py-3 text-[1.6rem] font-semibold sm:min-h-22 sm:gap-4 sm:px-9 sm:text-[2.1rem] ${
        rest.disabled ? "text-dunno-ink" : "text-dunno-on"
      } ${className}`}
    >
      <Panel
        fill={rest.disabled ? "bg-dunno-shade" : "bg-dunno-body"}
        line="none"
      />
      {children}
    </button>
  );
}

/** Anything else there is to press. */
export function QuietButton({
  children,
  className = "",
  fill = "bg-dunno-page",
  ...rest
}: ButtonProps & { fill?: string; children: ReactNode }) {
  return (
    <button
      {...rest}
      type="button"
      className={`${SLAB} ${ROW} min-h-15 gap-2.5 px-4 text-lg font-medium text-dunno-ink disabled:opacity-40 sm:px-5 sm:text-[1.3rem] ${className}`}
    >
      <Panel
        fill={fill}
        line={fill === "bg-dunno-page" ? "soft" : "none"}
        round="l"
      />
      {children}
    </button>
  );
}
