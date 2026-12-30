import type { ComponentProps, ReactNode } from "react";
import { SLAB } from "../look";
import Drawn from "./Drawn";

type ButtonProps = Omit<ComponentProps<"button">, "type">;

const ROW = "relative isolate flex items-center justify-center leading-tight";

/** The way on, in solid ink: one on a screen. Not yet, it is only dotted. */
export function GoButton({ children, className = "", ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type="button"
      className={`${SLAB} ${ROW} min-h-18 gap-4 px-7 py-3 text-[1.7rem] font-extrabold sm:min-h-22 sm:px-9 sm:text-4xl ${
        rest.disabled ? "text-dunno-ink" : "text-white"
      } ${className}`}
    >
      {rest.disabled ? (
        <Drawn line="dotted" corner={30} />
      ) : (
        <Drawn fill="fill-dunno-ink" pen={0} corner={30} />
      )}
      {children}
    </button>
  );
}

/** Anything else there is to press. */
export function QuietButton({
  children,
  className = "",
  fill = "fill-dunno-page",
  ...rest
}: ButtonProps & { fill?: string; children: ReactNode }) {
  return (
    <button
      {...rest}
      type="button"
      className={`${SLAB} ${ROW} min-h-15 gap-2.5 px-4 text-lg font-bold text-dunno-ink disabled:opacity-40 sm:px-5 sm:text-[1.35rem] ${className}`}
    >
      <Drawn fill={fill} pen={3.5} corner={22} />
      {children}
    </button>
  );
}
