import type { ReactNode } from "react";
import { DEEP_GLASS, TYPE } from "./kit";

interface BarProps {
  /** What has come of it, in a few words. */
  children?: ReactNode;
  actions: ReactNode;
  testId: string;
  /** So little that it is one line on an upright phone too. */
  isShort?: boolean;
  /** Nothing but what to press. */
  isBare?: boolean;
}

/**
 * What ends a thing: one slim bar low in the middle, never over the valley. On
 * an upright phone longer words stand free over it, like all that is said.
 */
export default function Bar({
  children,
  actions,
  testId,
  isShort = false,
  isBare = false,
}: BarProps) {
  const isTwo = !isShort;
  return (
    <div
      data-testid={testId}
      role="group"
      className={`fg-rise pointer-events-auto flex items-center gap-1 rounded-full p-1.5 fg-phone:p-0.5 ${isBare ? "" : "pl-6 fg-phone:pl-4"} ${DEEP_GLASS} ${isTwo ? "fg-phone:portrait:flex-col fg-phone:portrait:gap-2 fg-phone:portrait:bg-none fg-phone:portrait:p-0 fg-phone:portrait:shadow-none" : ""}`}
    >
      {!isBare && (
        <div
          className={`mr-3 flex items-center gap-3 whitespace-nowrap fg-phone:mr-1 ${TYPE.line} ${isTwo ? "fg-phone:portrait:mr-0 fg-phone:portrait:[text-shadow:0_0_3px_rgba(8,10,12,.85),0_1px_14px_rgba(8,10,12,.85)]" : ""}`}
        >
          {children}
        </div>
      )}
      <div
        className={`flex items-center gap-1 ${isTwo ? "fg-phone:portrait:rounded-full fg-phone:portrait:bg-[rgba(12,14,16,.8)] fg-phone:portrait:p-0.5" : ""}`}
      >
        {actions}
      </div>
    </div>
  );
}
