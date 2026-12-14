interface DiveRimProps {
  /**
   * The robot's camera (`DiveSite.rov`: the Lexington's 3,000 m, too deep
   * for any diver or crewed sub): a camera's corner marks and its cable
   * running up off the screen, in place of the little sub's round window.
   */
  rov?: boolean;
}

/** One corner of the robot camera's frame: an L in the corner it names. */
const ROV_CORNERS = [
  "left-[8%] top-[12%] border-l-4 border-t-4",
  "right-[8%] top-[12%] border-r-4 border-t-4",
  "left-[8%] bottom-[12%] border-b-4 border-l-4",
  "right-[8%] bottom-[12%] border-b-4 border-r-4",
] as const;

/**
 * The little sub's window (spec R9): a thin round rim at the screen's
 * edge and the dark hull around it, so the view reads as "inside a sub".
 * Deeper than any sub goes (`rov`): the robot's camera on its cable.
 * Nothing to touch: it lets every pointer through.
 */
export default function DiveRim({ rov = false }: DiveRimProps) {
  if (rov)
    return (
      // safe-area-ok: a full-bleed picture with no pointer events
      <div
        aria-hidden="true"
        data-testid="shipwreck-dive-rim"
        data-rov="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* The camera's dark edge, squarer than the sub's round window. */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_70%,rgba(2,6,23,0.5)_88%,rgba(2,6,23,0.8)_100%)]" />
        {ROV_CORNERS.map((c) => (
          <div
            key={c}
            className={`absolute size-10 border-amber-300/70 dark:border-amber-300/70 sm:size-14 ${c}`}
          />
        ))}
        {/* The cross in the middle of the camera's picture. */}
        <div className="absolute left-1/2 top-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-amber-300/50 dark:bg-amber-300/50" />
        <div className="absolute left-1/2 top-1/2 h-px w-6 -translate-x-1/2 -translate-y-1/2 bg-amber-300/50 dark:bg-amber-300/50" />
        {/* Its cable, up off the top of the screen to the ship far above:
            a thin yellow line down to the camera's frame, between the
            top bar's buttons. */}
        <div className="absolute left-1/4 top-0 h-[12%] w-1 -translate-x-1/2 bg-gradient-to-b from-amber-200/0 via-amber-300/70 to-amber-400/90 dark:from-amber-200/0 dark:via-amber-300/70 dark:to-amber-400/90" />
        <div className="absolute left-1/4 top-[12%] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/90 dark:bg-amber-400/90" />
      </div>
    );
  return (
    // safe-area-ok: a full-bleed picture with no pointer events
    <div
      aria-hidden="true"
      data-testid="shipwreck-dive-rim"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(2,6,23,0.55)_74%,rgba(2,6,23,0.92)_84%)]" />
      <div className="absolute left-1/2 top-1/2 aspect-square w-[110vmax] -translate-x-1/2 -translate-y-1/2 rounded-full border-[0.4rem] border-slate-400/25 dark:border-slate-400/25" />
    </div>
  );
}
