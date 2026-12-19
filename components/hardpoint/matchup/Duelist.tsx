import { type DuelistWho, duelistArt } from "../art/art";
import Picture from "../art/Picture";
import type { PilotWay } from "./pilots";

interface DuelistProps {
  who: DuelistWho;
  /** Theirs stands on the right and faces left; yours the other way. */
  side: "theirs" | "yours";
  /** How they are shown: matchup/pilots.ts. */
  way: PilotWay;
  className?: string;
}

/**
 * A pilot at the showdown (0.80.0): painted full-body off a green screen,
 * standing on a soft shadow in front of their Walker. The figure never
 * moves (0.80.4): the light on it does. Behind it, their Walker's
 * floodlight; over it, the same painting as a black silhouette with a thin
 * bright edge, which the `hp-duo` block in globals.css lifts away as they
 * are lit. Lit and standing is the default, so a cut (or no
 * animation) shows them there. Sized by its width.
 */
export default function Duelist({
  who,
  side,
  way,
  className = "",
}: DuelistProps) {
  const src = duelistArt(who);
  const isSilhouetted = way === "dark" || way === "storm" || way === "smoke";
  const isBacklit = way === "dark" || way === "storm";
  return (
    <div
      aria-hidden="true"
      data-pilot={side}
      data-way={way}
      data-testid={`hp-duelist-${side}`}
      className={`pointer-events-none aspect-[9/16] ${className}`}
    >
      <div className="hp-duo absolute inset-0">
        <div className="absolute bottom-[1%] left-1/2 h-[5%] w-[70%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(0,0,0,.6),transparent)]" />
        {isBacklit && (
          <div className="hp-duo-bloom absolute inset-x-[-48%] top-[-8%] bottom-[14%] bg-[radial-gradient(closest-side,#fff,rgba(236,241,252,.7)_40%,rgba(220,228,245,.25)_62%,transparent_82%)]" />
        )}
        <Picture
          src={src}
          width={720}
          height={1280}
          isPriority
          className="absolute inset-0 h-full w-full"
        />
        {isSilhouetted && (
          <Picture
            src={src}
            width={720}
            height={1280}
            isPriority
            className="hp-duo-dark absolute inset-0 h-full w-full [filter:brightness(0)_drop-shadow(0_0_1px_rgba(255,255,255,.6))]"
          />
        )}
      </div>
    </div>
  );
}
