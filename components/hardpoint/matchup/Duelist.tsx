import { type DuelistWho, duelistArt } from "../art/art";
import Picture from "../art/Picture";
import type { PilotWay } from "./pilots";

interface DuelistProps {
  who: DuelistWho;
  /** Theirs comes from the right and faces left; yours the other way. */
  side: "theirs" | "yours";
  /** How they come: matchup/pilots.ts. */
  way: PilotWay;
  className?: string;
}

/**
 * A pilot at the showdown (0.80.0): painted full-body off a green screen,
 * standing on a soft shadow in front of their Walker. The motion is the
 * `hp-duo` block in globals.css and starts with `hp-boarding`; standing in
 * place is the default, so a cut (or no animation) shows them there.
 * Sized by its width.
 */
export default function Duelist({
  who,
  side,
  way,
  className = "",
}: DuelistProps) {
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
        <div className="hp-duo-step absolute inset-0">
          <Picture
            src={duelistArt(who)}
            width={720}
            height={1280}
            isPriority
            className="absolute inset-0 h-full w-full"
          />
          {way === "dark" && (
            <Picture
              src={duelistArt(who)}
              width={720}
              height={1280}
              isPriority
              className="hp-duo-dark absolute inset-0 h-full w-full [filter:brightness(0)]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
