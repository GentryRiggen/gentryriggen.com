"use client";

import Icon from "./look/icons";
import { GLASS } from "./look/palette";

interface SaveNoticeProps {
  /** Nothing reaches the device (a failed write, storage off, an unreadable save). */
  show: boolean;
}

/**
 * A small pill at the top: the plane isn't being saved (storage full or
 * switched off). The icon says it; no popup, nothing to read or answer. It
 * goes by itself when a save works again.
 */
export default function SaveNotice({ show }: SaveNoticeProps) {
  if (!show) return null;
  return (
    <div
      data-testid="save-notice"
      role="status"
      className="pointer-events-none absolute inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+10.75rem)] z-40 flex justify-center pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)]"
    >
      <span
        className={`${GLASS} flex h-9 items-center gap-2 rounded-full pr-4 pl-3 text-[13px] font-semibold text-amber-700`}
      >
        <Icon name="save-off" className="size-[18px]" weight={2} />
        Not saved
      </span>
    </div>
  );
}
