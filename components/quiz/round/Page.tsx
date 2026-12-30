import type { ReactNode } from "react";
import { Floor } from "../ink/Scenery";
import { EDGES, SCROLLS } from "../look";

interface PageProps {
  /** What stands on the ground, under their thumbs. */
  buttons: ReactNode;
  children: ReactNode;
}

/** One thing to look at, and the way on from it. */
export default function Page({ buttons, children }: PageProps) {
  return (
    <div className={`flex flex-1 flex-col ${SCROLLS}`}>
      <div className={`flex flex-1 flex-col pt-7 ${EDGES}`}>{children}</div>
      <Floor className={`pt-4 ${EDGES}`}>
        <div className="mx-auto flex max-w-3xl items-stretch justify-center gap-3 sm:gap-5">
          {buttons}
        </div>
      </Floor>
    </div>
  );
}
