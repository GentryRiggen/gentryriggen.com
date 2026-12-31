import type { ReactNode } from "react";
import { DEEP_GLASS, TYPE } from "./kit";

interface BarProps {
  /** What has come of it, in a few words. */
  children: ReactNode;
  actions: ReactNode;
  testId: string;
}

/** What ends a thing: one bar low in the middle, never over the valley. */
export default function Bar({ children, actions, testId }: BarProps) {
  return (
    <div
      data-testid={testId}
      role="group"
      className={`fg-rise pointer-events-auto flex items-center gap-1 rounded-full p-1.5 pl-6 fg-phone:p-1 fg-phone:pl-4 fg-phone:portrait:flex-col fg-phone:portrait:gap-2 fg-phone:portrait:rounded-[2rem] fg-phone:portrait:px-3 fg-phone:portrait:pt-4 fg-phone:portrait:pb-3 ${DEEP_GLASS}`}
    >
      <div
        className={`mr-3 fg-phone:mr-1.5 flex items-center gap-3 whitespace-nowrap fg-phone:portrait:mr-0 ${TYPE.line}`}
      >
        {children}
      </div>
      <div className="flex items-center gap-1">{actions}</div>
    </div>
  );
}
