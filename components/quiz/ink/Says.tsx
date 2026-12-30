import type { ReactNode } from "react";
import Drawn from "./Drawn";
import type { Tail } from "./inkPath";

/** Where he is, seen from what he says. */
const TAILS: Record<"left" | "below" | "right", Tail> = {
  left: { side: "left", at: 0.62, width: 32, reach: 26, lean: 20 },
  right: { side: "right", at: 0.66, width: 32, reach: 26, lean: 20 },
  below: { side: "bottom", at: 0.3, width: 38, reach: 34, lean: 18, bend: 1 },
};

interface SaysProps {
  dunnoIs: keyof typeof TAILS;
  className?: string;
  children: ReactNode;
}

/** What Dunno says is made of ink too, as he is. */
export default function Says({ dunnoIs, className = "", children }: SaysProps) {
  return (
    <div
      className={`dunno-grow relative isolate text-white ${
        dunnoIs === "below" ? "origin-bottom-left" : "origin-left"
      } ${className}`}
    >
      <Drawn fill="fill-dunno-ink" pen={0} corner={30} tail={TAILS[dunnoIs]} />
      {children}
    </div>
  );
}
