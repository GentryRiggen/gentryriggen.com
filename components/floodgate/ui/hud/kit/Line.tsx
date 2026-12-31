import type { ReactNode } from "react";

export interface IconProps {
  className?: string;
}

/** Every picture over the valley: a 32 grid, one weight of line, no fill. */
export function Line({
  children,
  className = "size-7",
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}
