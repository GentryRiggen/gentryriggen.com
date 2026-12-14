"use client";

interface PhotoFlashProps {
  /** Counts up on each snap (0: none yet). */
  flash: number;
}

/**
 * The camera's flash (1.59): the screen goes white and fades. Keyed on the
 * snap count so each snap flashes again. Reduced motion: no flash.
 */
export default function PhotoFlash({ flash }: PhotoFlashProps) {
  if (flash === 0) return null;
  return (
    // safe-area-ok: a full-bleed white flash with no pointer events
    <div
      key={flash}
      aria-hidden="true"
      data-testid="shipwreck-photo-flash"
      className="pointer-events-none fixed inset-0 z-[60] animate-[shipwreck-flash_450ms_ease-out_both] bg-white opacity-0 motion-reduce:hidden dark:bg-white"
    />
  );
}
