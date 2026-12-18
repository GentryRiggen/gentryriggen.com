import type { ReactNode } from "react";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, stageArt } from "../art/art";
import Picture from "../art/Picture";
import Portrait from "../commander/Portrait";

type PictureCardProps = {
  children: ReactNode;
  className?: string;
} & (
  | {
      /** Their Walker from the waist up. */
      shows: "walker";
      who: WalkerWho;
      /** How far another player's is rebuilt (a duel, 0.48.0). */
      stage?: WalkerStageId;
    }
  | { shows: "face"; who: CommanderId }
);

/**
 * Words on the left, a commander or their Walker on the right, on one
 * black ground: the picture's own edges are black, so it needs no frame,
 * only a fade where the words cross it.
 */
export default function PictureCard({
  children,
  className = "",
  ...picture
}: PictureCardProps) {
  return (
    <div
      className={`relative isolate overflow-hidden bg-[#0b1118] ${className}`}
    >
      {picture.shows === "walker" ? (
        <>
          <Picture
            src={stageArt(picture.who, true, picture.stage)}
            width={1040}
            height={1120}
            className="absolute top-0 right-[-21%] -z-10 h-[140%] w-auto max-w-none md:h-[125%]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#000_22%,rgba(0,0,0,.5)_44%,transparent_64%)]"
          />
        </>
      ) : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 aspect-[4/5]"
        >
          <Portrait id={picture.who} className="h-full w-full" />
          <span className="absolute inset-0 bg-[linear-gradient(to_right,#000,rgba(0,0,0,.6)_25%,transparent_50%)]" />
        </span>
      )}
      {children}
    </div>
  );
}
