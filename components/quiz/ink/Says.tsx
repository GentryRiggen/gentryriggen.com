import type { ReactNode } from "react";
import Drawn from "./Drawn";
import type { Tail } from "./inkPath";

/** Where he is, seen from what he says. */
const TAILS: Record<"left" | "below" | "right", Tail> = {
  left: { side: "left", at: 0.62, width: 32, reach: 26, lean: 20 },
  right: { side: "right", at: 0.66, width: 32, reach: 26, lean: 20 },
  below: { side: "bottom", at: 0.3, width: 38, reach: 34, lean: 18, bend: 1 },
};

const INK = { fill: "fill-dunno-body", corner: 30 };

type Side = keyof typeof TAILS;

interface SaysProps {
  dunnoIs: Side;
  /** Where he is when there are two sides beside each other, if not there. */
  wide?: Side;
  className?: string;
  children: ReactNode;
}

/** What Dunno says is made of ink too, as he is. */
export default function Says({
  dunnoIs,
  wide = dunnoIs,
  className = "",
  children,
}: SaysProps) {
  return (
    <div
      className={`dunno-grow relative isolate text-dunno-on ${
        dunnoIs === "below" ? "origin-bottom-left" : "origin-left"
      } ${className}`}
    >
      {wide === dunnoIs ? (
        <Drawn {...INK} tail={TAILS[dunnoIs]} />
      ) : (
        <>
          <Drawn {...INK} tail={TAILS[dunnoIs]} className="dunno-wide:hidden" />
          <Drawn
            {...INK}
            tail={TAILS[wide]}
            className="hidden dunno-wide:block"
          />
        </>
      )}
      {children}
    </div>
  );
}
