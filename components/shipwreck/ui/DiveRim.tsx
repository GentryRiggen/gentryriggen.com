/**
 * The little sub's window (spec R9): a thin round rim at the screen's
 * edge and the dark hull around it, so the view reads as "inside a sub".
 * Nothing to touch: it lets every pointer through.
 */
export default function DiveRim() {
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
