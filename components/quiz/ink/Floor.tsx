import type { ReactNode } from "react";

/** The bar the buttons are on. It fills what it is put in. */
export function Ground({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 border-t border-dunno-shade bg-dunno-paper ${className}`}
    />
  );
}

/**
 * What stays under their thumbs, however long the reading is, down to the very
 * edge of the screen. `--floor` keeps it clear of the home bar.
 */
export default function Floor({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`sticky bottom-0 isolate z-10 mt-auto shrink-0 pb-(--floor) ${className}`}
    >
      <Ground />
      {children}
    </div>
  );
}
